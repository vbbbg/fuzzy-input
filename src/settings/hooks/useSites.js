import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { LIMITS, DEFAULT_GROUP_ID } from '../../config';

export function useSites() {
  const [enabledSites, setEnabledSites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSites = useCallback(() => {
    setLoading(true);
    chrome.storage.local.get(null, (data) => {
      const sites = [];
      let loadedGroups = [];

      if (data.snippetGroups) {
        loadedGroups = data.snippetGroups;
      }

      for (const [key, value] of Object.entries(data)) {
        if (key !== 'snippets' && key !== 'snippetGroups') {
          // Handle new object format
          sites.push({
            hostname: key,
            enabled: value.enabled,
            activeGroups: value.activeGroups || (loadedGroups.length > 0 ? [loadedGroups[0].id] : []),
          });
        }
      }
      sites.sort((a, b) => a.hostname.localeCompare(b.hostname));
      setEnabledSites(sites);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadSites();
  }, [loadSites]);

  const toggleSite = useCallback((hostname, currentGroups) => {
    setEnabledSites((prevSites) => {
      const site = prevSites.find((s) => s.hostname === hostname);
      if (!site) return prevSites;

      const newState = !site.enabled;

      if (newState) {
        const enabledCount = prevSites.filter((s) => s.enabled).length;
        if (LIMITS.MAX_ENABLED_SITES !== -1 && enabledCount >= LIMITS.MAX_ENABLED_SITES) {
          toast.error(chrome.i18n.getMessage('errorMaxSites'));
          return prevSites;
        }
      }

      let newActiveGroups = site.activeGroups;
      if (newState && (!newActiveGroups || newActiveGroups.length === 0)) {
        const defaultGroup = currentGroups.find((g) => g.id === DEFAULT_GROUP_ID);
        if (defaultGroup) {
          newActiveGroups = [defaultGroup.id];
        } else if (currentGroups.length > 0) {
          // Fallback to first group if default doesn't exist
          newActiveGroups = [currentGroups[0].id];
        }
      }

      const newConfig = { enabled: newState, activeGroups: newActiveGroups };
      chrome.storage.local.set({ [hostname]: newConfig });

      return prevSites.map((s) => (s.hostname === hostname ? { ...s, ...newConfig } : s));
    });
  }, []);

  const toggleSiteGroup = useCallback((hostname, groupId) => {
    setEnabledSites((prevSites) => {
      const site = prevSites.find((s) => s.hostname === hostname);
      if (!site) return prevSites;

      let newActiveGroups;
      if (site.activeGroups.includes(groupId)) {
        if (site.activeGroups.length <= 1) {
          toast.error(chrome.i18n.getMessage('errorMinGroups'));
          return prevSites;
        }
        newActiveGroups = site.activeGroups.filter((id) => id !== groupId);
      } else {
        newActiveGroups = [...site.activeGroups, groupId];
      }

      const newConfig = { enabled: site.enabled, activeGroups: newActiveGroups };
      chrome.storage.local.set({ [hostname]: newConfig });

      return prevSites.map((s) => (s.hostname === hostname ? { ...s, ...newConfig } : s));
    });
  }, []);

  const removeSite = useCallback((hostname) => {
    chrome.storage.local.remove(hostname);
    setEnabledSites((prev) => prev.filter((s) => s.hostname !== hostname));
  }, []);

  return {
    enabledSites,
    loading,
    toggleSite,
    toggleSiteGroup,
    removeSite,
  };
}
