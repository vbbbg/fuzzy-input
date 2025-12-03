import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { X } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function Footer() {
  return (
    <div className="flex items-center justify-center pt-2 border-t border-border flex-none">
      <span className="text-sm text-muted-foreground">
        {chrome.i18n.getMessage('popupHint')}
      </span>
    </div>
  );
}
