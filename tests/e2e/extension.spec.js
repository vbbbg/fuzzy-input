import { test, expect, chromium } from '@playwright/test';
import path from 'path';

const extensionPath = path.resolve(__dirname, '../../build');

test.describe('Fuzzy Input Extension', () => {
  let browserContext;
  let page;

  test.beforeEach(async () => {
    browserContext = await chromium.launchPersistentContext('', {
      headless: false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    page = await browserContext.newPage();

    // Wait for extension service worker
    let [background] = browserContext.serviceWorkers();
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
        'example.com': {
          enabled: true,
          activeGroups: ['default'],
        },
      });
    });
  });

  test.afterEach(async () => {
    await browserContext.close();
  });

  test('should inject content script and show dropdown on matching input', async () => {
    // 1. Navigate to a test page
    await page.goto('https://example.com');

    // 2. Add an input element to the page (since example.com doesn't have one)
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      input.type = 'text';
      document.body.prepend(input);
    });

    // 3. Focus the input
    await page.focus('#test-input');
    await page.keyboard.type('how'); // "how" should match default snippet "how old are you?"

    // 4. Check if dropdown appears
    // The dropdown is injected into body, id="fuzzy-input-dropdown"
    const dropdown = page.locator('#fuzzy-input-dropdown');
    await expect(dropdown).toBeVisible({ timeout: 5000 });

    // 5. Check content
    await expect(dropdown).toContainText('how old are you?');
  });

  test('should not show dropdown on non-matching input', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });

    await page.fill('#test-input', 'xyz_non_existent');
    const dropdown = page.locator('#fuzzy-input-dropdown');
    await expect(dropdown).toBeHidden();
  });

  test('should navigate dropdown with keyboard', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });

    await page.focus('#test-input');
    await page.keyboard.type('how');
    const dropdown = page.locator('#fuzzy-input-dropdown');
    await expect(dropdown).toBeVisible();

    // Arrow Down
    await page.keyboard.press('ArrowDown');
    // The first item is a group header, so the second item (index 1) should be selected
    const selectedItem = dropdown.locator('li').nth(1);
    await expect(selectedItem).toHaveClass(/selected/);

    // Arrow Right to select
    await page.keyboard.press('ArrowRight');
    await expect(dropdown).toBeHidden();
    await expect(page.locator('#test-input')).toHaveValue('how old are you?');
  });

  test('should close dropdown on Escape', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });

    await page.focus('#test-input');
    await page.keyboard.type('how');
    const dropdown = page.locator('#fuzzy-input-dropdown');
    await expect(dropdown).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dropdown).toBeHidden();
  });

  test('should select item on click', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });

    await page.focus('#test-input');
    await page.keyboard.type('how');
    const dropdown = page.locator('#fuzzy-input-dropdown');
    await expect(dropdown).toBeVisible();

    // Click the first selectable item (skip group header)
    await dropdown.locator('li').nth(1).click();
    await expect(dropdown).toBeHidden();
    await expect(page.locator('#test-input')).toHaveValue('how old are you?');
  });

  test('should respect site enabled/disabled settings', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });
    await page.focus('#test-input');
    await page.keyboard.type('how');
    await expect(page.locator('#fuzzy-input-dropdown')).toBeVisible();

    // Disable site
    let [background] = browserContext.serviceWorkers();
    if (!background) background = await browserContext.waitForEvent('serviceworker');

    await background.evaluate(async () => {
      await chrome.storage.local.set({
        'example.com': { enabled: false, activeGroups: ['default'] },
      });
    });

    await page.reload();
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'test-input';
      document.body.prepend(input);
    });
    await page.waitForTimeout(500);
    await page.fill('#test-input', '');
    await page.type('#test-input', 'how');
    await expect(page.locator('#fuzzy-input-dropdown')).toBeHidden();
  });

  test('should handle element specific rules via Context Menu', async () => {
    await page.goto('https://example.com');
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="wrapper"><input id="target"></div>';
    });

    // 1. Verify initially enabled
    await page.focus('#target');
    await page.keyboard.type('how');
    await expect(page.locator('#fuzzy-input-dropdown')).toBeVisible();

    // 2. Disable via Context Menu
    await page.locator('#target').click({ button: 'right' });

    // Playwright cannot easily interact with native Chrome context menus.
    // We have to simulate the message that the context menu would send,
    // OR we rely on the fact that we can't test native context menus easily in Playwright.
    // A workaround is to send the message directly to the background script,
    // simulating the context menu click.

    // But wait, the context menu item click triggers a command in background.js.
    // chrome.contextMenus.onClicked.addListener((info, tab) => { ... })

    // We can simulate the behavior by manually setting the rule with the CORRECT selector.
    // To get the correct selector, we can evaluate generateSelector in the page context if we expose it,
    // or we can just calculate it knowing the structure: html > body > div > input

    const fullSelector = 'html > body > div > input'; // Based on our injected HTML

    // Let's try setting storage with this full selector
    let [background] = browserContext.serviceWorkers();
    if (!background) background = await browserContext.waitForEvent('serviceworker');

    await background.evaluate(async (selector) => {
      await chrome.storage.local.set({
        elementRules: {
          'example.com': {
            [selector]: { enabled: false, activeGroups: ['default'] },
          },
        },
      });
    }, fullSelector);

    await page.reload();
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="wrapper"><input id="target"></div>';
    });
    await page.waitForTimeout(500);

    // Trigger update
    await page.fill('#target', '');
    await page.type('#target', 'how');
    await expect(page.locator('#fuzzy-input-dropdown')).toBeHidden();

    // 3. Enable via Storage (Simulating Context Menu "Enable")
    await background.evaluate(async (selector) => {
      await chrome.storage.local.set({
        elementRules: {
          'example.com': {
            [selector]: { enabled: true, activeGroups: ['default'] },
          },
        },
      });
    }, fullSelector);

    await page.reload();
    await page.evaluate(() => {
      document.body.innerHTML = '<div id="wrapper"><input id="target"></div>';
    });
    await page.waitForTimeout(500);
    await page.fill('#target', '');
    await page.type('#target', 'how');
    await expect(page.locator('#fuzzy-input-dropdown')).toBeVisible();
  });
});
