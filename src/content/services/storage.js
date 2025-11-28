import { store } from '../state/store';

export class StorageService {
  constructor() {
    this.host = window.location.hostname;
  }

  init() {
    chrome.storage.local.get(['snippets', 'snippetGroups', this.host, 'elementRules'], (result) => {
      let allGroups = [];
      if (result.snippetGroups) {
        allGroups = result.snippetGroups;
      } else if (result.snippets) {
        // Fallback for legacy data
        allGroups = [{ id: 'default', name: 'Default', snippets: result.snippets }];
      }

      let elementRules = {};
      if (result.elementRules) {
        elementRules = result.elementRules[this.host] || {};
      }

      console.log('Debug: elementRules', elementRules, result[this.host]);
      const config = result[this.host];
      let isEnabled = false;

      if (config) {
        isEnabled = config.enabled;
      }

      store.update({
        allGroups,
        elementRules,
        isEnabled,
      });

      // Initial datalist update based on site config
      this.updateDatalist(config);
    });

    chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
  }

  handleStorageChange(changes) {
    const updates = {};
    let shouldUpdateDatalist = false;

    if (changes.snippetGroups) {
      updates.allGroups = changes.snippetGroups.newValue;
      shouldUpdateDatalist = true;
    } else if (changes.snippets) {
      updates.allGroups = [{ id: 'default', name: 'Default', snippets: changes.snippets.newValue }];
      shouldUpdateDatalist = true;
    }

    if (changes.elementRules) {
      updates.elementRules = changes.elementRules.newValue[this.host] || {};
    }

    if (changes[this.host]) {
      const newValue = changes[this.host].newValue;
      updates.isEnabled = newValue.enabled;
      shouldUpdateDatalist = true;
    }

    store.update(updates);

    if (shouldUpdateDatalist) {
      chrome.storage.local.get(this.host, (result) => {
        this.updateDatalist(result[this.host]);
      });
    }
  }

  updateDatalist(config) {
    const { allGroups } = store.state;

    // Update datalist based on effective groups
    // If effectiveGroups is null (inherited or legacy), use site-wide datalist (already updated)
    // If effectiveGroups is set, filter allGroups
    let effectiveGroups = config ? config.activeGroups : null; // Assuming effectiveGroups comes from config
    let currentDatalist = [];

    console.log('Debug: effectiveGroups', effectiveGroups);
    console.log('Debug: allGroups', allGroups);

    if (effectiveGroups && Array.isArray(effectiveGroups)) {
      console.log('Filtering groups:', effectiveGroups, allGroups);
      currentDatalist = allGroups.filter((group) => effectiveGroups.includes(group.id));
    } else {
      // Original logic if no effectiveGroups or not an array
      currentDatalist = allGroups.filter((group) => group.id === 'default');
    }
    console.log('Current datalist:', currentDatalist);

    store.set('datalist', currentDatalist);
  }
}

export const storageService = new StorageService();
