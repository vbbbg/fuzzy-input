import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function GroupsSettings({ groups, onAddGroup, onUpdateGroup, onDeleteGroup, onAddSnippet, onDeleteSnippet }) {
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [snippetInputValue, setSnippetInputValue] = useState('');

  const handleAddGroupSubmit = (e) => {
    e.preventDefault();
    onAddGroup(newGroupName);
    setNewGroupName('');
  };

  const startEditing = (group) => {
    setEditingGroupId(group.id);
    setEditingName(group.name);
  };

  const saveEditing = () => {
    if (editingGroupId) {
      onUpdateGroup(editingGroupId, editingName);
      setEditingGroupId(null);
      setEditingName('');
    }
  };

  const toggleGroupExpansion = (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
    } else {
      setExpandedGroupId(groupId);
      setSnippetInputValue('');
    }
  };

  const handleAddSnippetSubmit = (e, groupId) => {
    e.preventDefault();
    onAddSnippet(groupId, snippetInputValue);
    setSnippetInputValue('');
  };

  return (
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
          <form onSubmit={handleAddGroupSubmit} className="flex gap-2">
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
                  <Button
                    onClick={() => startEditing(group)}
                    variant="ghost"
                    size="icon-sm"
                    title={chrome.i18n.getMessage('rename')}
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
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      <path d="m15 5 4 4" />
                    </svg>
                  </Button>
                  {groups.length > 1 && (
                    <Button
                      onClick={() => onDeleteGroup(group)}
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      title={chrome.i18n.getMessage('deleteTooltip')}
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
                  <form onSubmit={(e) => handleAddSnippetSubmit(e, group.id)} className="flex gap-2 mb-4">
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
                            onClick={() => onDeleteSnippet(group.id, index)}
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
  );
}
