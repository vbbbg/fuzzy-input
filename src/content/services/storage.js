import { store, DEFAULT_GROUP_ID } from '../state/store';

export class StorageService {
  constructor() {
    this.host = window.location.hostname;
  }

  init() {
    chrome.storage.local.get(['snippets', 'snippetGroups', 'elementRules'], (result) => {
      let allGroups = [];
      if (result.snippetGroups) {
        allGroups = result.snippetGroups;
      } else if (result.snippets) {
        // Fallback for legacy data
        allGroups = [{ id: DEFAULT_GROUP_ID, name: 'Default', snippets: result.snippets }];
      }

      let elementRules = {};
      if (result.elementRules) {
        elementRules = result.elementRules[this.host] || {};
      }

      store.update({
        allGroups,
        elementRules,
      });
    });

    chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
  }

  handleStorageChange(changes, area) {
    if (area === 'local') {
      const updates = {};

      if (changes.snippetGroups) {
        updates.allGroups = changes.snippetGroups.newValue;
      } else if (changes.snippets) {
        updates.allGroups = [{ id: DEFAULT_GROUP_ID, name: 'Default', snippets: changes.snippets.newValue }];
      }

      if (changes.elementRules) {
        updates.elementRules = changes.elementRules.newValue[this.host] || {};
      }

      store.update(updates);
    }
  }
}

export const storageService = new StorageService();
