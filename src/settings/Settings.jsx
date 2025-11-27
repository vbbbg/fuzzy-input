import React, { useState } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

import { useSites } from './hooks/useSites';
import { useGroups } from './hooks/useGroups';

import { Sidebar } from './components/Layout/Sidebar';
import { SitesSettings } from './components/Sites/SitesSettings';
import { GroupsSettings } from './components/Groups/GroupsSettings';
import { DeleteConfirmDialog } from './components/Shared/DeleteConfirmDialog';

function Settings() {
  const [activeTab, setActiveTab] = useState('sites');
  
  // Hooks
  const { groups, addGroup, updateGroup, deleteGroup, addSnippet, deleteSnippet } = useGroups();
  const { enabledSites, toggleSite, toggleSiteGroup, removeSite } = useSites();

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState({
    open: false,
    type: null, // 'site' | 'group'
    id: null,
    name: '',
  });

  const handleDeleteClick = (type, id, name) => {
    setDeleteConfirm({
      open: true,
      type: type,
      id: id,
      name: name,
    });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm.type === 'site') {
      removeSite(deleteConfirm.id);
      toast.success(chrome.i18n.getMessage('successSiteRemoved', [deleteConfirm.name]));
    } else if (deleteConfirm.type === 'group') {
      deleteGroup(deleteConfirm.id);
      toast.success(chrome.i18n.getMessage('successGroupDeleted', [deleteConfirm.name]));
    }
    setDeleteConfirm({ open: false, type: null, id: null, name: '' });
  };

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {activeTab === 'sites' && (
            <SitesSettings
              sites={enabledSites}
              groups={groups}
              onToggleSite={(hostname) => toggleSite(hostname, groups)}
              onToggleSiteGroup={toggleSiteGroup}
              onDeleteClick={(hostname) => handleDeleteClick('site', hostname, hostname)}
            />
          )}

          {activeTab === 'groups' && (
            <GroupsSettings
              groups={groups}
              onAddGroup={addGroup}
              onUpdateGroup={updateGroup}
              onDeleteGroup={(group) => handleDeleteClick('group', group.id, group.name)}
              onAddSnippet={addSnippet}
              onDeleteSnippet={deleteSnippet}
            />
          )}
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
    </div>
  );
}

export default Settings;
