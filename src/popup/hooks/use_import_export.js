import { useCallback } from 'react';
import { toast } from 'sonner';

export function useImportExport(setGroups) {
  const handleExport = useCallback(() => {
    chrome.storage.local.get(['snippetGroups'], (data) => {
      const optimizedData = {
        groups: (data.snippetGroups || []).map((group) => ({
          name: group.name,
          snippets: group.snippets,
        })),
      };
      const blob = new Blob([JSON.stringify(optimizedData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'search-input-groups.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(chrome.i18n.getMessage('successExport'));
    });
  }, []);

  const handleImport = useCallback(
    (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (!confirm(chrome.i18n.getMessage('confirmImport'))) {
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const importedData = JSON.parse(event.target.result);
          if (!importedData.groups || !Array.isArray(importedData.groups)) {
            throw new Error('Invalid format: groups not found');
          }

          chrome.storage.local.get(['snippetGroups'], (result) => {
            const existingGroups = result.snippetGroups || [];
            const existingGroupsMap = new Map(existingGroups.map((g) => [g.name, g]));

            importedData.groups.forEach((importedGroup) => {
              if (existingGroupsMap.has(importedGroup.name)) {
                // Merge snippets if group exists
                const existingGroup = existingGroupsMap.get(importedGroup.name);
                const newSnippets = importedGroup.snippets || [];
                const mergedSnippets = [...new Set([...existingGroup.snippets, ...newSnippets])];
                existingGroup.snippets = mergedSnippets;
              } else {
                // Add new group if it doesn't exist
                const newGroup = {
                  id: crypto.randomUUID(),
                  name: importedGroup.name,
                  snippets: importedGroup.snippets || [],
                };
                existingGroups.push(newGroup);
                existingGroupsMap.set(newGroup.name, newGroup);
              }
            });

            chrome.storage.local.set({ snippetGroups: existingGroups }, () => {
              toast.success(chrome.i18n.getMessage('successImport'));
              // Update local state
              setGroups(existingGroups);
              // Reload to ensure everything is fresh, though updating state might be enough
              // setTimeout(() => window.location.reload(), 1000);
              // Let's try to avoid reload if we update state correctly
            });
          });
        } catch (error) {
          console.error('Import failed:', error);
          toast.error(chrome.i18n.getMessage('errorImport'));
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [setGroups]
  );

  return {
    handleExport,
    handleImport,
  };
}
