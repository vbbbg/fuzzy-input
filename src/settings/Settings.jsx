import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { LIMITS, DEFAULT_GROUP_ID, DEFAULT_GROUP_NAME, BUY_PRO_URL } from '../config';
import { LicenseManager } from '../utils/license';

function Settings() {
  const [activeTab, setActiveTab] = useState('sites');
  const [enabledSites, setEnabledSites] = useState([]);
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Pro License State
  const [isPro, setIsPro] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [licenseData, setLicenseData] = useState(null);

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState({
    open: false,
    type: null, // 'site' | 'group'
    id: null,
    name: '',
  });

  useEffect(() => {
    // Load data
    chrome.storage.local.get(null, (data) => {
      const sites = [];
      let loadedGroups = [];

      if (data.snippetGroups) {
        loadedGroups = data.snippetGroups;
        setGroups(loadedGroups);
      }

      if (data.proStatus) {
        setIsPro(true);
      }
      
      if (data.proLicense) {
        setLicenseData(data.proLicense);
      }

      for (const [key, value] of Object.entries(data)) {
        if (key !== 'snippets' && key !== 'snippetGroups' && key !== 'proStatus' && key !== 'proLicense') {
          // Handle legacy boolean format
          if (typeof value === 'boolean') {
            sites.push({
              hostname: key,
              enabled: value,
              activeGroups: loadedGroups.length > 0 ? [loadedGroups[0].id] : [],
            });
          } else {
            // Handle new object format
            sites.push({
              hostname: key,
              enabled: value.enabled,
              activeGroups: value.activeGroups || (loadedGroups.length > 0 ? [loadedGroups[0].id] : []),
            });
          }
        }
      }
      sites.sort((a, b) => a.hostname.localeCompare(b.hostname));
      setEnabledSites(sites);
    });
  }, []);

  const handleSiteToggle = (hostname) => {
    const site = enabledSites.find((s) => s.hostname === hostname);
    const newState = !site.enabled;

    if (newState) {
      const enabledCount = enabledSites.filter((s) => s.enabled).length;
      if (LIMITS.MAX_ENABLED_SITES !== -1 && enabledCount >= LIMITS.MAX_ENABLED_SITES) {
        toast.error(chrome.i18n.getMessage('errorMaxSites'));
        return;
      }
    }

    let newActiveGroups = site.activeGroups;
    if (newState && (!newActiveGroups || newActiveGroups.length === 0)) {
      const defaultGroup = groups.find((g) => g.id === DEFAULT_GROUP_ID);
      if (defaultGroup) {
        newActiveGroups = [defaultGroup.id];
      } else if (groups.length > 0) {
        // Fallback to first group if default doesn't exist
        newActiveGroups = [groups[0].id];
      }
    }

    const newConfig = { enabled: newState, activeGroups: newActiveGroups };

    chrome.storage.local.set({ [hostname]: newConfig });
    setEnabledSites((prev) => prev.map((s) => (s.hostname === hostname ? { ...s, ...newConfig } : s)));
  };

  const handleSiteGroupToggle = (hostname, groupId) => {
    const site = enabledSites.find((s) => s.hostname === hostname);
    let newActiveGroups;
    if (site.activeGroups.includes(groupId)) {
      if (site.activeGroups.length <= 1) {
        toast.error(chrome.i18n.getMessage('errorMinGroups'));
        return;
      }
      newActiveGroups = site.activeGroups.filter((id) => id !== groupId);
    } else {
      newActiveGroups = [...site.activeGroups, groupId];
    }

    const newConfig = { enabled: site.enabled, activeGroups: newActiveGroups };
    chrome.storage.local.set({ [hostname]: newConfig });
    setEnabledSites((prev) => prev.map((s) => (s.hostname === hostname ? { ...s, ...newConfig } : s)));
  };

  const handleDeleteClick = (type, id, name) => {
    // 禁止删除默认分组
    if (type === 'group' && id === DEFAULT_GROUP_ID) {
      toast.error(chrome.i18n.getMessage('errorCannotDeleteDefault'));
      return;
    }

    setDeleteConfirm({
      open: true,
      type: type,
      id: id,
      name: name,
    });
  };

  const handleAddGroup = (e) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;

    if (LIMITS.MAX_GROUPS !== -1 && groups.length >= LIMITS.MAX_GROUPS) {
      toast.error(chrome.i18n.getMessage('errorMaxGroups'));
      return;
    }

    const newGroup = {
      id: crypto.randomUUID(),
      name: name,
      snippets: [],
    };
    const updatedGroups = [...groups, newGroup];
    setGroups(updatedGroups);
    chrome.storage.local.set({ snippetGroups: updatedGroups });
    setNewGroupName('');
    toast.success(chrome.i18n.getMessage('successGroupCreated'));
  };

  const handleDeleteGroup = (group) => {
    if (groups.length <= 1) return;
    handleDeleteClick('group', group.id, group.name);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm.type === 'site') {
      chrome.storage.local.remove(deleteConfirm.id);
      setEnabledSites((prev) => prev.filter((s) => s.hostname !== deleteConfirm.id));
      toast.success(chrome.i18n.getMessage('successSiteRemoved', [deleteConfirm.name]));
    } else if (deleteConfirm.type === 'group') {
      const updatedGroups = groups.filter((g) => g.id !== deleteConfirm.id);
      setGroups(updatedGroups);
      chrome.storage.local.set({ snippetGroups: updatedGroups });
      toast.success(chrome.i18n.getMessage('successGroupDeleted', [deleteConfirm.name]));
    }
    setDeleteConfirm({ open: false, type: null, id: null, name: '' });
  };

  const startEditing = (group) => {
    setEditingGroupId(group.id);
    setEditingName(group.name);
  };

  const saveEditing = () => {
    if (!editingName.trim()) return;
    const updatedGroups = groups.map((g) => (g.id === editingGroupId ? { ...g, name: editingName.trim() } : g));
    setGroups(updatedGroups);
    chrome.storage.local.set({ snippetGroups: updatedGroups });
    setEditingGroupId(null);
    setEditingName('');
    toast.success(chrome.i18n.getMessage('successGroupNameUpdated'));
  };

  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [snippetInputValue, setSnippetInputValue] = useState('');

  const toggleGroupExpansion = (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
    } else {
      setExpandedGroupId(groupId);
      setSnippetInputValue('');
    }
  };

  const handleAddSnippet = (e, groupId) => {
    e.preventDefault();
    const newSnippet = snippetInputValue.trim();
    if (!newSnippet) return;

    const group = groups.find((g) => g.id === groupId);
    if (LIMITS.MAX_SNIPPETS_PER_GROUP !== -1 && group.snippets.length >= LIMITS.MAX_SNIPPETS_PER_GROUP) {
      toast.error(chrome.i18n.getMessage('errorMaxSnippets'));
      return;
    }

    const updatedGroups = groups.map((group) => {
      if (group.id === groupId) {
        if (!group.snippets.includes(newSnippet)) {
          return { ...group, snippets: [...group.snippets, newSnippet] };
        }
      }
      return group;
    });

    setGroups(updatedGroups);
    chrome.storage.local.set({ snippetGroups: updatedGroups });
    setSnippetInputValue('');
    toast.success(chrome.i18n.getMessage('successSnippetAdded'));
  };

  const handleDeleteSnippet = (groupId, snippetIndex) => {
    const updatedGroups = groups.map((group) => {
      if (group.id === groupId) {
        const newSnippets = group.snippets.filter((_, i) => i !== snippetIndex);
        return { ...group, snippets: newSnippets };
      }
      return group;
    });
    setGroups(updatedGroups);
    chrome.storage.local.set({ snippetGroups: updatedGroups });
  };

  const handleActivateLicense = async (e) => {
    e.preventDefault();
    if (!licenseKey.trim()) return;
    
    setIsActivating(true);
    try {
      const result = await LicenseManager.activate(licenseKey.trim());
      if (result.success) {
        setIsPro(true);
        setLicenseData(result.data);
        toast.success('Pro version activated successfully!');
      } else {
        toast.error(result.error || 'Activation failed');
      }
    } catch (error) {
      toast.error('An error occurred during activation');
    } finally {
      setIsActivating(false);
    }
  };
  
  const handleDeactivateLicense = async () => {
    if (!confirm('Are you sure you want to deactivate your license?')) return;
    
    setIsActivating(true);
    try {
      await LicenseManager.deactivate();
      setIsPro(false);
      setLicenseData(null);
      setLicenseKey('');
      toast.success('License deactivated');
    } catch (error) {
      toast.error('Deactivation failed');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      {/* Left Sidebar */}
      <div className="w-64 border-r border-border bg-card p-6 flex flex-col overflow-y-auto">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-1">Fuzzy Input</h2>
          <p className="text-xs text-muted-foreground">{chrome.i18n.getMessage('settingsTitle')}</p>
        </div>
        <nav className="space-y-1">
          <button
            onClick={() => setActiveTab('sites')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'sites' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.29 7 12 12 20.71 7" />
              <line x1="12" x2="12" y1="22" y2="12" />
            </svg>
            {chrome.i18n.getMessage('navEnabledSites')}
          </button>
          <button
            onClick={() => setActiveTab('groups')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'groups' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 7h-9" />
              <path d="M14 17H5" />
              <circle cx="17" cy="17" r="3" />
              <circle cx="7" cy="7" r="3" />
            </svg>
            {chrome.i18n.getMessage('navSnippetGroups')}
          </button>
          <button
            onClick={() => setActiveTab('pro')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'pro' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            Pro Version
          </button>
        </nav>
      </div>

      {/* Right Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {activeTab === 'sites' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-2">{chrome.i18n.getMessage('sitesTitle')}</h1>
                <p className="text-sm text-muted-foreground">{chrome.i18n.getMessage('sitesDescription')}</p>
              </div>

              {enabledSites.length === 0 ? (
                <Card className="border border-border">
                  <CardContent className="p-12">
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-muted-foreground"
                        >
                          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                          <polyline points="3.29 7 12 12 20.71 7" />
                          <line x1="12" x2="12" y1="22" y2="12" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">
                        {chrome.i18n.getMessage('noSitesTitle')}
                      </h3>
                      <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                        {chrome.i18n.getMessage('noSitesDescription')}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {enabledSites.map((site) => (
                    <Card key={site.hostname} className="border border-border hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              <Switch
                                id={`switch-${site.hostname}`}
                                checked={site.enabled}
                                onCheckedChange={() => handleSiteToggle(site.hostname)}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{site.hostname}</p>
                                <p className="text-xs text-muted-foreground">
                                  {site.enabled
                                    ? chrome.i18n.getMessage('extensionEnabled')
                                    : chrome.i18n.getMessage('extensionDisabled')}
                                </p>
                              </div>
                            </div>
                            <Button
                              onClick={() => handleRemoveSite(site.hostname)}
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="mr-1"
                              >
                                <path d="M3 6h18" />
                                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                              </svg>
                              {chrome.i18n.getMessage('remove')}
                            </Button>
                          </div>
                          {site.enabled && (
                            <div className="pl-14">
                              <Label className="text-xs font-semibold text-muted-foreground mb-2 block">
                                {chrome.i18n.getMessage('activeGroups')}
                              </Label>
                              <div className="grid grid-cols-2 gap-2">
                                {groups.map((group) => (
                                  <div key={group.id} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`group-${site.hostname}-${group.id}`}
                                      checked={site.activeGroups.includes(group.id)}
                                      onCheckedChange={() => handleSiteGroupToggle(site.hostname, group.id)}
                                    />
                                    <label
                                      htmlFor={`group-${site.hostname}-${group.id}`}
                                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                      {group.name}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'groups' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-2">{chrome.i18n.getMessage('groupsTitle')}</h1>
                <p className="text-sm text-muted-foreground">{chrome.i18n.getMessage('groupsDescription')}</p>
              </div>

              <Card className="border border-border mb-6">
                <CardHeader className="pb-3">
                  <h3 className="text-lg font-medium">{chrome.i18n.getMessage('createGroupTitle')}</h3>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddGroup} className="flex gap-2">
                    <Input
                      type="text"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder={chrome.i18n.getMessage('groupNamePlaceholder')}
                      className="max-w-sm"
                    />
                    <Button type="submit">{chrome.i18n.getMessage('createGroupBtn')}</Button>
                  </form>
                </CardContent>
              </Card>

              <div className="space-y-3">
                {groups.map((group) => (
                  <Card key={group.id} className="border border-border">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        {editingGroupId === group.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <Input
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="max-w-sm h-8"
                              autoFocus
                            />
                            <Button onClick={saveEditing} size="sm">
                              {chrome.i18n.getMessage('save')}
                            </Button>
                            <Button onClick={() => setEditingGroupId(null)} variant="ghost" size="sm">
                              {chrome.i18n.getMessage('cancel')}
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-4">
                            <span className="font-medium">{group.name}</span>
                            <span className="text-xs text-muted-foreground">({group.snippets.length} snippets)</span>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Button
                            onClick={() => toggleGroupExpansion(group.id)}
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                          >
                            {expandedGroupId === group.id
                              ? chrome.i18n.getMessage('collapse')
                              : chrome.i18n.getMessage('manageSnippets')}
                          </Button>
                          <Button onClick={() => startEditing(group)} variant="ghost" size="icon-sm" title="Rename">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                              <path d="m15 5 4 4" />
                            </svg>
                          </Button>
                          {groups.length > 1 && (
                            <Button
                              onClick={() => handleDeleteGroup(group)}
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              title="Delete"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M3 6h18" />
                                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                              </svg>
                            </Button>
                          )}
                        </div>
                      </div>

                      {expandedGroupId === group.id && (
                        <div className="mt-4 pl-4 border-l-2 border-muted">
                          <form onSubmit={(e) => handleAddSnippet(e, group.id)} className="flex gap-2 mb-4">
                            <Input
                              type="text"
                              value={snippetInputValue}
                              onChange={(e) => setSnippetInputValue(e.target.value)}
                              placeholder={chrome.i18n.getMessage('addSnippetPlaceholder')}
                              className="max-w-sm h-8 text-sm"
                              autoFocus
                            />
                            <Button type="submit" size="sm">
                              {chrome.i18n.getMessage('add')}
                            </Button>
                          </form>
                          <div className="space-y-2">
                            {group.snippets.length === 0 ? (
                              <div className="text-sm text-muted-foreground italic">
                                {chrome.i18n.getMessage('noSnippets')}
                              </div>
                            ) : (
                              group.snippets.map((snippet, index) => (
                                <div
                                  key={index}
                                  className="flex justify-between items-center gap-2 p-2 bg-muted/50 rounded-md hover:bg-muted transition-colors"
                                >
                                  <span className="text-sm text-foreground truncate flex-1">{snippet}</span>
                                  <Button
                                    onClick={() => handleDeleteSnippet(group.id, index)}
                                    variant="ghost"
                                    size="icon-sm"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10 h-6 w-6 shrink-0"
                                  >
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      width="12"
                                      height="12"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <path d="M18 6 6 18" />
                                      <path d="m6 6 12 12" />
                                    </svg>
                                  </Button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
          
          {activeTab === 'pro' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-2">Pro Version</h1>
                <p className="text-sm text-muted-foreground">Unlock unlimited sites, groups, and snippets.</p>
              </div>
              
              <Card className="border border-border">
                 <CardContent className="p-8">
                   {isPro ? (
                     <div className="flex flex-col items-center text-center space-y-4">
                       <div className="w-16 h-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center">
                         <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                           <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                           <polyline points="22 4 12 14.01 9 11.01"></polyline>
                         </svg>
                       </div>
                       <div>
                         <h3 className="text-xl font-bold text-foreground">Pro Activated</h3>
                         <p className="text-muted-foreground">Thank you for supporting Fuzzy Input!</p>
                       </div>
                       
                       {licenseData && (
                         <div className="w-full max-w-md bg-muted p-4 rounded-md text-left mt-4">
                           <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">License Key</div>
                           <div className="font-mono text-sm break-all">
                             {licenseData.key ? `${licenseData.key.substring(0, 8)}...${licenseData.key.substring(licenseData.key.length - 8)}` : 'Unknown'}
                           </div>
                         </div>
                       )}
                       
                       <Button 
                         variant="outline" 
                         className="mt-4 text-destructive hover:text-destructive"
                         onClick={handleDeactivateLicense}
                         disabled={isActivating}
                       >
                         {isActivating ? 'Deactivating...' : 'Deactivate License'}
                       </Button>
                     </div>
                   ) : (
                     <div className="flex flex-col items-center text-center space-y-6">
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-2xl">
                         <div className="p-4 bg-muted/30 rounded-lg border border-border">
                           <div className="font-semibold mb-1">Unlimited Sites</div>
                           <div className="text-sm text-muted-foreground">Remove the 3 site limit</div>
                         </div>
                         <div className="p-4 bg-muted/30 rounded-lg border border-border">
                           <div className="font-semibold mb-1">Unlimited Groups</div>
                           <div className="text-sm text-muted-foreground">Create as many groups as you need</div>
                         </div>
                         <div className="p-4 bg-muted/30 rounded-lg border border-border">
                           <div className="font-semibold mb-1">Unlimited Snippets</div>
                           <div className="text-sm text-muted-foreground">Store unlimited snippets per group</div>
                         </div>
                       </div>
                       
                       <div className="w-full max-w-md space-y-4 pt-4 border-t border-border">
                         <div className="space-y-2">
                           <Label htmlFor="license-key">Have a license key?</Label>
                           <form onSubmit={handleActivateLicense} className="flex gap-2">
                             <Input 
                               id="license-key" 
                               placeholder="Enter your license key..." 
                               value={licenseKey}
                               onChange={(e) => setLicenseKey(e.target.value)}
                               className="flex-1"
                             />
                             <Button type="submit" disabled={isActivating || !licenseKey.trim()}>
                               {isActivating ? 'Activating...' : 'Activate'}
                             </Button>
                           </form>
                         </div>
                         
                         <div className="relative">
                           <div className="absolute inset-0 flex items-center">
                             <span className="w-full border-t border-border" />
                           </div>
                           <div className="relative flex justify-center text-xs uppercase">
                             <span className="bg-card px-2 text-muted-foreground">Or</span>
                           </div>
                         </div>
                         
                         <Button 
                           className="w-full" 
                           size="lg" 
                           onClick={() => window.open(BUY_PRO_URL, '_blank')}
                         >
                           Buy Pro License
                         </Button>
                       </div>
                     </div>
                   )}
                 </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      <AlertDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => !open && setDeleteConfirm((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{chrome.i18n.getMessage('confirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteConfirm.type === 'site'
                ? chrome.i18n.getMessage('confirmDeleteSite', [deleteConfirm.name])
                : chrome.i18n.getMessage('confirmDeleteGroup', [deleteConfirm.name])}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{chrome.i18n.getMessage('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {chrome.i18n.getMessage('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster position="top-right" theme="dark" richColors />
    </div>
  );
}

export default Settings;
