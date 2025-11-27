import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEFAULT_GROUP_ID } from '../../config';

export function SnippetInput({ groups, selectedGroupId, onGroupChange, onAddSnippet }) {
  const [inputValue, setInputValue] = useState('');
  const [placeholder, setPlaceholder] = useState('Enter snippet...');
  const [addButtonText, setAddButtonText] = useState('Add');

  useEffect(() => {
    setPlaceholder(chrome.i18n.getMessage('snippetInputPlaceholder') || 'Enter snippet...');
    setAddButtonText(chrome.i18n.getMessage('addButtonText') || 'Add');
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    // Determine target group ID
    // If selectedGroupId is set, use it.
    // Otherwise if groups exist, use the first one.
    const targetGroupId = selectedGroupId || (groups.length > 0 ? groups[0].id : null);

    if (targetGroupId) {
      onAddSnippet(inputValue, targetGroupId);
      setInputValue('');
    }
  };

  // Ensure we always have a valid value for the Select component if groups exist
  const effectiveGroupId = selectedGroupId || (groups.length > 0 ? groups[0].id : DEFAULT_GROUP_ID);
  
  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 flex-none">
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
            handleSubmit(e);
          }
        }}
      />
      <div className="flex gap-2">
        <Select value={effectiveGroupId} onValueChange={onGroupChange}>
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
  );
}
