import { sendEvent } from './src/utils/analytics.js';

// Initialize context menu
chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.create({
    id: 'toggle-fuzzy-input',
    title: chrome.i18n.getMessage('contextMenuEnableElement'),
    contexts: ['editable'],
  });

  if (details.reason === 'install') {
    sendEvent('extension_install');
  } else if (details.reason === 'update') {
    sendEvent('extension_update', { version: chrome.runtime.getManifest().version });
  }
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'toggle-fuzzy-input') {
    sendEvent('context_menu_click', { item: 'toggle_element' });
    chrome.tabs.sendMessage(tab.id, { command: 'toggle_element' });
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === 'update_context_menu') {
    const title = request.enabled
      ? chrome.i18n.getMessage('contextMenuDisableElement')
      : chrome.i18n.getMessage('contextMenuEnableElement');
    chrome.contextMenus.update('toggle-fuzzy-input', { title });
  }
});
