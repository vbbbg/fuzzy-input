const { test, expect, chromium } = require('@playwright/test');
const path = require('path');

const extensionPath = path.resolve(__dirname, '../../build');

test.describe('Context Menu Interaction', () => {
  let browserContext;
  let page;
  let background;

  test.beforeEach(async () => {
    browserContext = await chromium.launchPersistentContext('', {
      headless: false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    page = await browserContext.newPage();

    // Wait for extension service worker
    [background] = browserContext.serviceWorkers();
    if (!background) {
      background = await browserContext.waitForEvent('serviceworker');
    }

    // Seed storage with test data
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        snippetGroups: [
          {
            id: 'default',
            name: 'Default',
            snippets: ['how old are you?', '1215623'],
          },
        ],
        elementRules: {
          'example.com': {
            'html > body > div > input': {
              enabled: true,
              activeGroups: ['default'],
            },
          },
        },
      });

      // Spy on update_context_menu message to track the "text" state
      self.lastContextMenuState = null;
      chrome.runtime.onMessage.addListener((request) => {
        if (request.command === 'update_context_menu') {
          self.lastContextMenuState = request.enabled;
        }
      });
    });
  });

  test.afterEach(async () => {
    await browserContext.close();
  });

  test('should reproduce incorrect text state on toggle', async () => {
    await page.goto('https://example.com');

    // Inject an input element
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="wrapper"><input id="target" type="text"></div>';
    });

    const input = page.locator('#target');
    const dropdown = page.locator('#fuzzy-input-dropdown');

    // Helper to get last context menu state (true = enabled/show disable, false = disabled/show enable)
    const getContextMenuState = async () => {
      return await background.evaluate(() => self.lastContextMenuState);
    };

    // Helper to click context menu item (simulated)
    const clickContextMenu = async () => {
      await background.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          await chrome.tabs.sendMessage(tab.id, { command: 'toggle_element' });
        } else {
          // Fallback for test environment quirks
          const tabs = await chrome.tabs.query({ url: 'https://example.com/*' });
          if (tabs.length > 0) {
            await chrome.tabs.sendMessage(tabs[0].id, { command: 'toggle_element' });
          }
        }
      });
    };

    // --- Step 1: Initial State (Enabled) ---
    await input.focus();
    await expect(dropdown).toBeVisible();

    // --- Step 2: Disable via Context Menu ---
    // 2a. Right click to open menu (this sets the state)
    await input.dispatchEvent('contextmenu', { bubbles: true });

    // 2b. Click "Disable" (Simulated)
    await clickContextMenu();
    await expect(dropdown).toBeHidden();

    // --- Step 3: Verify Bug (Incorrect Text) ---
    // User Scenario: I just disabled it. I right click again.
    // At this exact moment (before the click is processed), the context menu should ideally be updated.
    // But since we removed the proactive update (and optimistic update), it is NOT updated.

    let state = await getContextMenuState();
    console.log('State BEFORE 2nd Right Click (Should be true/Enabled if bug exists):', state);

    // ASSERT THE FIX: The state should be FALSE (Disabled), meaning the menu will show "Enable..." (CORRECT)
    expect(state, 'Fix Verified: Context menu state is correct (Disabled) before right click').toBe(false);

    console.log('--- Simulating User Right Click after Disable ---');
    await input.dispatchEvent('contextmenu', { bubbles: true });

    // Now it updates (too late for the UI)
    state = await getContextMenuState();
    console.log('State AFTER 2nd Right Click (Updates to false/Disabled):', state);
    expect(state).toBe(false);

    // Wait for user to see
    await page.waitForTimeout(5000);
  });
});
