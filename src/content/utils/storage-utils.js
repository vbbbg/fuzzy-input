import { DEFAULT_GROUP_ID } from '../state/store';

const DEFAULT_GROUP_NAME = 'Default';

export const initializeStorage = () => {
  return new Promise((resolve) => {
    chrome.storage.local.get(['snippetGroups', 'lastSelectedGroupId', 'elementRules'], (result) => {
      let snippetGroups = [];
      if (result.snippetGroups) {
        snippetGroups = result.snippetGroups;
      } else {
        // Initialize for new user
        const defaultGroup = {
          id: DEFAULT_GROUP_ID,
          name: DEFAULT_GROUP_NAME,
          snippets: [],
        };
        snippetGroups = [defaultGroup];
        chrome.storage.local.set({ snippetGroups: snippetGroups });
      }

      const elementRules = result.elementRules || {};
      const lastSelectedGroupId = result.lastSelectedGroupId;

      resolve({
        snippetGroups,
        elementRules,
        lastSelectedGroupId,
      });
    });
  });
};
