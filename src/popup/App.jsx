import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Download, Upload, Settings, X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { DEFAULT_GROUP_ID, DEFAULT_GROUP_NAME, LIMITS } from '../config';

function App() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(DEFAULT_GROUP_ID);
  const [inputValue, setInputValue] = useState('');
  const [placeholder, setPlaceholder] = useState('Enter snippet...');
  const [addButtonText, setAddButtonText] = useState('Add');
  const [isEnabled, setIsEnabled] = useState(false);
  const [currentHost, setCurrentHost] = useState('');
  const [activeGroups, setActiveGroups] = useState(null);
  const [canEnableMore, setCanEnableMore] = useState(true);
  const listRef = useRef(null);
  const shouldScrollRef = useRef({ scroll: false, targetGroupId: null });
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  useEffect(() => {
    let timer;
    if (currentHost && !isEnabled) {
      // Add delay to show animation
      timer = setTimeout(() => {
        setIsTooltipOpen(true);
      }, 500);
    } else {
      setIsTooltipOpen(false);
    }
    return () => clearTimeout(timer);
  }, [currentHost, isEnabled]);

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

    // Localization
    setPlaceholder(chrome.i18n.getMessage('snippetInputPlaceholder') || 'Enter snippet...');
    setAddButtonText(chrome.i18n.getMessage('addButtonText') || 'Add');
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

    // Get current tab to determine host on initial load
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      console.log(tabs, 'tabs');
      handleTab(tabs[0]);
    });

    // Listen for tab activation changes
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

  useEffect(() => {
    if (shouldScrollRef.current.scroll && listRef.current && shouldScrollRef.current.targetGroupId) {
      // 找到目标分组的最后一个 snippet 元素
      const targetElement = listRef.current.querySelector(
        `[data-group-id="${shouldScrollRef.current.targetGroupId}"] [data-snippet-item]:last-child`
      );
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      shouldScrollRef.current = { scroll: false, targetGroupId: null };
    }
  }, [groups]);

  const handleExport = () => {
    chrome.storage.local.get(['snippetGroups'], (data) => {
      // 优化导出格式：只保留分组名称和常用文本，去掉ID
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
      a.download = 'fuzzy-input-groups.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(chrome.i18n.getMessage('successExport'));
    });
  };

  const handleImport = (e) => {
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

        // 获取现有数据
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
            setTimeout(() => window.location.reload(), 1000);
          });
        });
      } catch (error) {
        console.error('Import failed:', error);
        toast.error(chrome.i18n.getMessage('errorImport'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleToggle = () => {
    if (!currentHost) return;
    const newState = !isEnabled;

    // 直接执行启用/禁用逻辑
    proceedWithToggle(newState);
  };

  const proceedWithToggle = (newState) => {
    setIsEnabled(newState);

    chrome.storage.local.get([currentHost], (result) => {
      const currentConfig = result[currentHost];
      let activeGroups = [];

      if (typeof currentConfig === 'object' && currentConfig.activeGroups) {
        activeGroups = currentConfig.activeGroups;
      }

      // If enabling and no groups are active, try to select default
      if (newState && activeGroups.length === 0) {
        const defaultGroup = groups.find((g) => g.id === DEFAULT_GROUP_ID);
        if (defaultGroup) {
          activeGroups = [defaultGroup.id];
        } else if (groups.length > 0) {
          activeGroups = [groups[0].id];
        }
      }

      const newConfig = {
        enabled: newState,
        activeGroups: activeGroups,
      };

      chrome.storage.local.set({ [currentHost]: newConfig });

      // Update local state immediately
      setActiveGroups(activeGroups);
    });
  };

  // Filter groups based on activeGroups if enabled
  let displayedGroups = groups;
  if (isEnabled && activeGroups) {
    displayedGroups = groups.filter((g) => activeGroups.includes(g.id));
  } else {
    const defaultGroup = groups.find((g) => g.id === DEFAULT_GROUP_ID);
    displayedGroups = defaultGroup ? [defaultGroup] : groups.length > 0 ? [groups[0]] : [];
  }

  const handleAddSnippet = (e) => {
    e.preventDefault();
    const newSnippet = inputValue.trim();
    if (!newSnippet || displayedGroups.length === 0) return;

    // Add to the selected group or first group by default
    const targetGroupId = selectedGroupId || (displayedGroups.length > 0 ? displayedGroups[0].id : null);
    if (!targetGroupId) return;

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
    setInputValue('');
    shouldScrollRef.current = { scroll: true, targetGroupId };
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

  const handleGroupChange = (value) => {
    setSelectedGroupId(value);
    chrome.storage.local.set({ lastSelectedGroupId: value });
  };

  const selectedGroupName = groups.find((g) => g.id === selectedGroupId)?.name || '';

  // Ensure we always have a valid value for the Select component if groups exist
  const effectiveGroupId = selectedGroupId || (groups.length > 0 ? groups[0].id : '');

  return (
    <div className="w-full h-full flex flex-col">
      <Card className="border-0 shadow-none p-3 h-full flex flex-col">
        <CardHeader className="pb-2 px-0 pt-0 flex-none">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-semibold text-primary">{chrome.i18n.getMessage('extensionName')}</h1>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleExport}
                className="h-8 w-8"
                title={chrome.i18n.getMessage('exportData')}
              >
                <Download />
              </Button>
              <div className="relative group">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  title={chrome.i18n.getMessage('importData')}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="h-8 w-8 group-hover:bg-accent group-hover:text-accent-foreground"
                >
                  <Upload />
                </Button>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('settings.html') })}
                className="h-8 w-8"
              >
                <Settings />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0 flex-1 flex flex-col min-h-0 space-y-4">
          <form onSubmit={handleAddSnippet} className="flex flex-col gap-2 flex-none">
            <Textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={placeholder}
              required
              autoFocus
              className="w-full h-[80px] text-sm resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleAddSnippet(e);
                }
              }}
            />
            <div className="flex gap-2">
              <Select value={effectiveGroupId} onValueChange={handleGroupChange}>
                <SelectTrigger className="w-[120px] h-8 text-xs">
                  <SelectValue placeholder={chrome.i18n.getMessage('selectGroup')} />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" className="flex-1">
                {addButtonText}
              </Button>
            </div>
          </form>

          <div ref={listRef} className="space-y-4 flex-1 overflow-y-auto">
            {displayedGroups.map((group) => (
              <div key={group.id} className="space-y-1" data-group-id={group.id}>
                <div className="flex justify-between items-center px-1">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{group.name}</h3>
                </div>
                <div className="space-y-2">
                  {group.snippets.length === 0 ? (
                    <div className="text-xs text-muted-foreground italic px-2">
                      {chrome.i18n.getMessage('noSnippets')}
                    </div>
                  ) : (
                    group.snippets.map((snippet, index) => (
                      <div
                        key={`${group.id}-${index}`}
                        data-snippet-item
                        className="flex justify-between items-center gap-2 p-2 bg-card border border-border rounded-md hover:bg-accent/50 transition-colors"
                      >
                        <div className="text-sm text-foreground flex-1 whitespace-pre-wrap break-all">{snippet}</div>
                        <Button
                          onClick={() => handleDeleteSnippet(group.id, index)}
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-6 w-6 shrink-0"
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border flex-none">
            <TooltipProvider delayDuration={0}>
              <Tooltip open={isTooltipOpen} onOpenChange={setIsTooltipOpen}>
                <TooltipTrigger asChild>
                  <span className="text-sm text-muted-foreground cursor-help">
                    {currentHost
                      ? chrome.i18n.getMessage('enableForHost', [currentHost])
                      : chrome.i18n.getMessage('noValidSite')}
                  </span>
                </TooltipTrigger>
                {!isEnabled && currentHost && (
                  <TooltipContent side="top" align="start" className="flex items-center gap-2 pr-1.5 pl-2.5 py-1.5">
                    <p className="font-medium">{chrome.i18n.getMessage('enableToUse') || 'Enable to use'}</p>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="h-5 w-5 hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsTooltipOpen(false);
                      }}
                    >
                      <X className="size-3" />
                    </Button>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
            <div className="relative group">
              <div className="inline-flex">
                <Switch
                  id="enable-switch"
                  checked={isEnabled}
                  onCheckedChange={handleToggle}
                  disabled={!currentHost || (!isEnabled && !canEnableMore)}
                />
              </div>
              {!isEnabled && !canEnableMore && (
                <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block">
                  <div className="bg-popover text-popover-foreground text-xs rounded px-2 py-1 whitespace-nowrap shadow-lg border border-border">
                    {chrome.i18n.getMessage('errorMaxSites')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
        <Toaster position="top-right" theme="dark" richColors />
      </Card>
    </div>
  );
}

export default App;
