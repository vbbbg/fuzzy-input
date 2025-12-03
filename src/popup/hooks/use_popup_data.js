import { useState, useEffect, useRef, useCallback } from 'react';
import { DEFAULT_GROUP_ID, DEFAULT_GROUP_NAME } from '../../config';

export function usePopupData() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(DEFAULT_GROUP_ID);
  const shouldScrollRef = useRef({ scroll: false, targetGroupId: null });

  const [activeGroups, setActiveGroups] = useState([DEFAULT_GROUP_ID]);

  // Load initial data
  useEffect(() => {
    // Load and migrate data
    chrome.storage.local.get(['snippets', 'snippetGroups', 'lastSelectedGroupId', 'elementRules'], (result) => {
      let currentGroups = [];
      if (result.snippetGroups) {
        currentGroups = result.snippetGroups;
      } else if (result.snippets) {
        // Migrate existing snippets
        const defaultGroup = {
          id: DEFAULT_GROUP_ID,
          name: DEFAULT_GROUP_NAME,
          snippets: result.snippets,
        };
        currentGroups = [defaultGroup];
        chrome.storage.local.set({ snippetGroups: currentGroups });
        chrome.storage.local.remove('snippets');
      } else {
        // Initialize for new user
        const defaultGroup = {
          id: DEFAULT_GROUP_ID,
          name: DEFAULT_GROUP_NAME,
          snippets: [],
        };
        currentGroups = [defaultGroup];
        chrome.storage.local.set({ snippetGroups: currentGroups });
      }
      setGroups(currentGroups);

      // Initialize selectedGroupId
      if (result.lastSelectedGroupId && currentGroups.find((g) => g.id === result.lastSelectedGroupId)) {
        setSelectedGroupId(result.lastSelectedGroupId);
      } else if (currentGroups.length > 0) {
        setSelectedGroupId(currentGroups[0].id);
      }

      // Host detection and activeGroups calculation
      const loadStateForHost = (host) => {
        if (host) {
          const rules = result.elementRules || {};
          const hostRules = rules[host] || {};

          const allActiveGroups = new Set();
          let hasRules = false;

          Object.values(hostRules).forEach((rule) => {
            if (rule.enabled && rule.activeGroups && Array.isArray(rule.activeGroups)) {
              hasRules = true;
              rule.activeGroups.forEach((groupId) => allActiveGroups.add(groupId));
            }
          });

          if (hasRules && allActiveGroups.size > 0) {
            setActiveGroups(Array.from(allActiveGroups));
          } else {
            setActiveGroups([DEFAULT_GROUP_ID]);
          }
        } else {
          setActiveGroups([DEFAULT_GROUP_ID]);
        }
      };

      const handleTab = (tab) => {
        if (tab && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
          const url = new URL(tab.url);
          loadStateForHost(url.hostname);
        } else {
          loadStateForHost(null);
        }
      };

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        handleTab(tabs[0]);
      });
    });
  }, []);

  const addSnippet = useCallback(
    (snippetText, targetGroupId) => {
      const newSnippet = snippetText.trim();
      if (!newSnippet) return;

      const updatedGroups = groups.map((group) => {
        if (group.id === targetGroupId) {
          if (!group.snippets.includes(newSnippet)) {
            return { ...group, snippets: [...group.snippets, newSnippet] };
          }
        }
        return group;
      });

      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
      shouldScrollRef.current = { scroll: true, targetGroupId };
    },
    [groups]
  );

  const deleteSnippet = useCallback(
    (groupId, snippetIndex) => {
      const updatedGroups = groups.map((group) => {
        if (group.id === groupId) {
          const newSnippets = group.snippets.filter((_, i) => i !== snippetIndex);
          return { ...group, snippets: newSnippets };
        }
        return group;
      });
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
    },
    [groups]
  );

  const updateSelectedGroup = useCallback((groupId) => {
    if (!groupId) return;
    setSelectedGroupId(groupId);
    chrome.storage.local.set({ lastSelectedGroupId: groupId });
  }, []);

  return {
    groups,
    setGroups, // Exposed for import logic
    selectedGroupId,
    updateSelectedGroup,
    activeGroups,
    addSnippet,
    deleteSnippet,
    shouldScrollRef,
  };
}
