import React, { useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Tabs, TabsContent } from '@/components/ui/tabs';

import { useSites } from './hooks/use_sites';
import { useGroups } from './hooks/use_groups';
import { useElements } from './hooks/use_elements';

import { Sidebar } from './components/layout/sidebar';
import { SitesSettings } from './components/sites/sites_settings';
import { GroupsSettings } from './components/groups/groups_settings';
import { ElementsSettings } from './components/elements/elements_settings';
import { DeleteConfirmDialog } from './components/shared/delete_confirm_dialog';

function Settings() {
  // Hooks
  const { groups, addGroup, updateGroup, deleteGroup, addSnippet, deleteSnippet } = useGroups();
  const { enabledSites, toggleSite, toggleSiteGroup, removeSite } = useSites();
  const { elementRules, deleteRule, updateRule } = useElements();

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState({
    open: false,
    type: null, // 'site' | 'group' | 'element'
    id: null,
    name: '',
    extra: null, // For element selector
  });

  const handleDeleteClick = (type, id, name, extra = null) => {
    setDeleteConfirm({
      open: true,
      type: type,
      id: id,
      name: name,
      extra: extra,
    });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm.type === 'site') {
      removeSite(deleteConfirm.id);
      toast.success(chrome.i18n.getMessage('successSiteRemoved', [deleteConfirm.name]));
    } else if (deleteConfirm.type === 'group') {
      deleteGroup(deleteConfirm.id);
      toast.success(chrome.i18n.getMessage('successGroupDeleted', [deleteConfirm.name]));
    } else if (deleteConfirm.type === 'element') {
      deleteRule(deleteConfirm.id, deleteConfirm.extra);
      // toast handled in hook
    }
    setDeleteConfirm({ open: false, type: null, id: null, name: '', extra: null });
  };

  return (
    <Tabs defaultValue="elements" orientation="vertical" className="h-screen bg-background flex overflow-hidden">
      <Sidebar />

      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          <TabsContent value="sites" className="mt-0 space-y-6">
            <SitesSettings
              sites={enabledSites}
              groups={groups}
              onToggleSite={(hostname) => toggleSite(hostname, groups)}
              onToggleSiteGroup={toggleSiteGroup}
              onDeleteClick={(hostname) => handleDeleteClick('site', hostname, hostname)}
            />
          </TabsContent>

          <TabsContent value="groups" className="mt-0 space-y-6">
            <GroupsSettings
              groups={groups}
              onAddGroup={addGroup}
              onUpdateGroup={updateGroup}
              onDeleteGroup={(group) => handleDeleteClick('group', group.id, group.name)}
              onAddSnippet={addSnippet}
              onDeleteSnippet={deleteSnippet}
            />
          </TabsContent>

          <TabsContent value="elements" className="mt-0 space-y-6">
            <ElementsSettings
              elementRules={elementRules}
              groups={groups}
              onDeleteRule={(hostname, selector) => handleDeleteClick('element', hostname, hostname, selector)}
              onUpdateRule={updateRule}
            />
          </TabsContent>
        </div>
      </div>

      <DeleteConfirmDialog
        open={deleteConfirm.open}
        type={deleteConfirm.type}
        name={deleteConfirm.name}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirm((prev) => ({ ...prev, open: false }))}
      />

      <Toaster position="top-right" theme="dark" richColors />
    </Tabs>
  );
}

export default Settings;
