import { useState, useEffect, useRef, useCallback } from 'react';
import { DEFAULT_GROUP_ID, DEFAULT_GROUP_NAME, LIMITS } from '../../config';

export function usePopupData() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(DEFAULT_GROUP_ID);
  const [isEnabled, setIsEnabled] = useState(false);
  const [currentHost, setCurrentHost] = useState('');
  const [activeGroups, setActiveGroups] = useState(null);
  const [canEnableMore, setCanEnableMore] = useState(true);
  const shouldScrollRef = useRef({ scroll: false, targetGroupId: null });

  // Load initial data
  useEffect(() => {
    // Check if can enable more sites
    chrome.storage.local.get(null, (allData) => {
      const enabledSitesCount = Object.keys(allData).filter((key) => {
        return key !== 'snippetGroups' && typeof allData[key] === 'object' && allData[key].enabled === true;
      }).length;
      setCanEnableMore(LIMITS.MAX_ENABLED_SITES === -1 || enabledSitesCount < LIMITS.MAX_ENABLED_SITES);
    });

    // Load and migrate data
    chrome.storage.local.get(['snippets', 'snippetGroups', 'lastSelectedGroupId'], (result) => {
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
    });

    // Host detection
    const loadStateForHost = (host) => {
      if (host) {
        setCurrentHost(host);
        chrome.storage.local.get([host], (result) => {
          const config = result[host];
          if (config === undefined) {
            setIsEnabled(false);
            setActiveGroups(null);
          } else {
            setIsEnabled(config.enabled);
            setActiveGroups(config.activeGroups || []);
          }
        });
      } else {
        setCurrentHost('');
        setIsEnabled(false);
        setActiveGroups(null);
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

    const tabActivationListener = (activeInfo) => {
      chrome.tabs.get(activeInfo.tabId, (tab) => {
        handleTab(tab);
      });
    };

    chrome.tabs.onActivated.addListener(tabActivationListener);

    return () => {
      chrome.tabs.onActivated.removeListener(tabActivationListener);
    };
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

  const toggleSite = useCallback(
    (newState) => {
      if (!currentHost) return;

      setIsEnabled(newState);

      chrome.storage.local.get([currentHost], (result) => {
        const currentConfig = result[currentHost];
        let newActiveGroups = [];

        if (typeof currentConfig === 'object' && currentConfig.activeGroups) {
          newActiveGroups = currentConfig.activeGroups;
        }

        // If enabling and no groups are active, try to select default
        if (newState && newActiveGroups.length === 0) {
          const defaultGroup = groups.find((g) => g.id === DEFAULT_GROUP_ID);
          if (defaultGroup) {
            newActiveGroups = [defaultGroup.id];
          } else if (groups.length > 0) {
            newActiveGroups = [groups[0].id];
          }
        }

        const newConfig = {
          enabled: newState,
          activeGroups: newActiveGroups,
        };

        chrome.storage.local.set({ [currentHost]: newConfig });
        setActiveGroups(newActiveGroups);
      });
    },
    [currentHost, groups]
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
    isEnabled,
    currentHost,
    activeGroups,
    canEnableMore,
    addSnippet,
    deleteSnippet,
    toggleSite,
    shouldScrollRef,
  };
}
