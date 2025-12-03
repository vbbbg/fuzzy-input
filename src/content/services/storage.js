import { store, DEFAULT_GROUP_ID } from '../state/store';
import { initializeStorage } from '../utils/storage-utils';

export class StorageService {
  constructor() {
    this.host = window.location.hostname;
  }

  init() {
    initializeStorage().then(({ snippetGroups, elementRules }) => {
      const hostRules = elementRules[this.host] || {};

      store.update({
        snippetGroups,
        elementRules: hostRules,
      });
    });

    chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
  }

  handleStorageChange(changes, area) {
    if (area === 'local') {
      const updates = {};

      if (changes.snippetGroups) {
        updates.snippetGroups = changes.snippetGroups.newValue;
      }

      if (changes.elementRules) {
        updates.elementRules = changes.elementRules.newValue[this.host] || {};
      }

      store.update(updates);
    }
  }
}

export const storageService = new StorageService();
