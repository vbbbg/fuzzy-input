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
});
