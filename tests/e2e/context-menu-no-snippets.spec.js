const { test, expect, chromium } = require('@playwright/test');
const path = require('path');

const extensionPath = path.resolve(__dirname, '../../build');

test.describe('Context Menu Interaction (No Snippets)', () => {
  let browserContext;
  let page;
  let background;

  test.beforeEach(async () => {
    browserContext = await chromium.launchPersistentContext('', {
      headless: false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    page = await browserContext.newPage();
    page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));

    // Wait for extension service worker
    [background] = browserContext.serviceWorkers();
    if (!background) {
      background = await browserContext.waitForEvent('serviceworker');
    }

    // Seed storage with NO snippets but WITH a group
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        snippetGroups: [
          {
            id: 'default',
            name: 'Default',
            snippets: [], // Empty snippets
          },
        ],
      });
    });
  });

  test.afterEach(async () => {
    await browserContext.close();
  });

  test('should show empty state guide when enabled but no snippets exist', async () => {
    await page.goto('https://example.com');

    // Inject an input element
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="wrapper"><input id="target" type="text"></div>';
    });

    const input = page.locator('#target');
    const dropdown = page.locator('#fuzzy-input-dropdown');

    // Helper to click context menu item (simulated)
    const clickContextMenu = async () => {
      await background.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          await chrome.tabs.sendMessage(tab.id, { command: 'toggle_element' });
        } else {
          const tabs = await chrome.tabs.query({ url: 'https://example.com/*' });
          if (tabs.length > 0) {
            await chrome.tabs.sendMessage(tabs[0].id, { command: 'toggle_element' });
          }
        }
      });
    };

    // 1. Verify initially disabled (dropdown hidden)
    await input.focus();
    await expect(dropdown).toBeHidden();

    // 2. Right click to open menu (triggers context menu update)
    await input.dispatchEvent('contextmenu', { bubbles: true });

    // 3. Click "Enable" (Simulated)
    await clickContextMenu();

    // 4. Verify enabled state AND empty state guide
    // It should show the empty state guide (.dropdown-empty-item), NOT just the group header
    await expect(dropdown).toBeVisible();
    await expect(dropdown.locator('.dropdown-empty-item')).toBeVisible();

    // Ensure group header is NOT shown (optional, but good for verification)
    // Actually, if we show empty state, we probably replace the whole list content.
    // The implementation of populateDropdownWithEmptyState creates a new ul with .dropdown-empty-item.
    // It does NOT create group headers.
    await expect(dropdown.locator('.group-header')).toBeHidden();
  });
});
