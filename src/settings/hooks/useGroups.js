import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { LIMITS, DEFAULT_GROUP_ID } from '../../config';

export function useGroups() {
  const [groups, setGroups] = useState([]);

  const loadGroups = useCallback(() => {
    chrome.storage.local.get('snippetGroups', (data) => {
      if (data.snippetGroups) {
        setGroups(data.snippetGroups);
      }
    });
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const addGroup = useCallback(
    (name) => {
      const trimmedName = name.trim();
      if (!trimmedName) return;

      if (LIMITS.MAX_GROUPS !== -1 && groups.length >= LIMITS.MAX_GROUPS) {
        toast.error(chrome.i18n.getMessage('errorMaxGroups'));
        return;
      }

      const newGroup = {
        id: crypto.randomUUID(),
        name: trimmedName,
        snippets: [],
      };
      const updatedGroups = [...groups, newGroup];
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
      toast.success(chrome.i18n.getMessage('successGroupCreated'));
    },
    [groups]
  );

  const updateGroup = useCallback(
    (groupId, newName) => {
      const trimmedName = newName.trim();
      if (!trimmedName) return;

      const updatedGroups = groups.map((g) => (g.id === groupId ? { ...g, name: trimmedName } : g));
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
      toast.success(chrome.i18n.getMessage('successGroupNameUpdated'));
    },
    [groups]
  );

  const deleteGroup = useCallback(
    (groupId) => {
      if (groups.length <= 1) return; // Should be handled by UI, but safety check

      // Check if default group
      if (groupId === DEFAULT_GROUP_ID) {
        toast.error(chrome.i18n.getMessage('errorCannotDeleteDefault'));
        return;
      }

      const updatedGroups = groups.filter((g) => g.id !== groupId);
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
    },
    [groups]
  );

  const addSnippet = useCallback(
    (groupId, snippetContent) => {
      const newSnippet = snippetContent.trim();
      if (!newSnippet) return;

      const group = groups.find((g) => g.id === groupId);
      if (!group) return;

      if (LIMITS.MAX_SNIPPETS_PER_GROUP !== -1 && group.snippets.length >= LIMITS.MAX_SNIPPETS_PER_GROUP) {
        toast.error(chrome.i18n.getMessage('errorMaxSnippets'));
        return;
      }

      const updatedGroups = groups.map((g) => {
        if (g.id === groupId) {
          if (!g.snippets.includes(newSnippet)) {
            return { ...g, snippets: [...g.snippets, newSnippet] };
          }
        }
        return g;
      });

      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
      toast.success(chrome.i18n.getMessage('successSnippetAdded'));
    },
    [groups]
  );

  const deleteSnippet = useCallback(
    (groupId, snippetIndex) => {
      const updatedGroups = groups.map((g) => {
        if (g.id === groupId) {
          const newSnippets = g.snippets.filter((_, i) => i !== snippetIndex);
          return { ...g, snippets: newSnippets };
        }
        return g;
      });
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
    },
    [groups]
  );

  return {
    groups,
    addGroup,
    updateGroup,
    deleteGroup,
    addSnippet,
    deleteSnippet,
    setGroups, // Exposed for initial load if needed, or we rely on internal load
  };
}
