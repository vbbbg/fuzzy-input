import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function Footer({ isEnabled, currentHost, canEnableMore, onToggle }) {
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

  return (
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
            onCheckedChange={onToggle}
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
  );
}
