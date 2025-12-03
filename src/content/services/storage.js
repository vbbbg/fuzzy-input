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

      // Initial datalist update (default fallback)
      this.updateDatalist();
    });

    chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
  }

  handleStorageChange(changes, area) {
    if (area === 'local') {
      const updates = {};
      let shouldUpdateDatalist = false;

      if (changes.snippetGroups) {
        updates.allGroups = changes.snippetGroups.newValue;
        shouldUpdateDatalist = true;
      } else if (changes.snippets) {
        updates.allGroups = [{ id: DEFAULT_GROUP_ID, name: 'Default', snippets: changes.snippets.newValue }];
        shouldUpdateDatalist = true;
      }

      if (changes.elementRules) {
        updates.elementRules = changes.elementRules.newValue[this.host] || {};
      }

      store.update(updates);

      if (shouldUpdateDatalist) {
        this.updateDatalist();
      }
    }
  }

  updateDatalist() {
    const { allGroups, elementRules } = store.state;

    const activeGroupIds = new Set();
    let hasActiveRules = false;

    Object.values(elementRules).forEach((rule) => {
      if (rule.enabled && rule.activeGroups && Array.isArray(rule.activeGroups)) {
        hasActiveRules = true;
        rule.activeGroups.forEach((id) => activeGroupIds.add(id));
      }
    });

    let currentDatalist;
    if (hasActiveRules && activeGroupIds.size > 0) {
      currentDatalist = allGroups.filter((group) => activeGroupIds.has(group.id));
    } else {
      // Fallback to default group
      currentDatalist = allGroups.filter((group) => group.id === DEFAULT_GROUP_ID);
    }

    store.set('datalist', currentDatalist);
  }
}

export const storageService = new StorageService();
