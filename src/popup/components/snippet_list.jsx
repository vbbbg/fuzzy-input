import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { DEFAULT_GROUP_ID } from '../../config';

export function SnippetList({ groups, isEnabled, activeGroups, onDeleteSnippet, shouldScrollRef }) {
  const listRef = useRef(null);

  // Filter groups based on activeGroups if enabled
  let displayedGroups = groups;
  if (isEnabled && activeGroups) {
    displayedGroups = groups.filter((g) => activeGroups.includes(g.id));
  } else {
    const defaultGroup = groups.find((g) => g.id === DEFAULT_GROUP_ID);
    displayedGroups = defaultGroup ? [defaultGroup] : groups.length > 0 ? [groups[0]] : [];
  }

  useEffect(() => {
    if (shouldScrollRef.current.scroll && listRef.current && shouldScrollRef.current.targetGroupId) {
      // Find the last snippet element of the target group
      const targetElement = listRef.current.querySelector(
        `[data-group-id="${shouldScrollRef.current.targetGroupId}"] [data-snippet-item]:last-child`
      );
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      shouldScrollRef.current = { scroll: false, targetGroupId: null };
    }
  });

  return (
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
                    onClick={() => onDeleteSnippet(group.id, index)}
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
  );
}
