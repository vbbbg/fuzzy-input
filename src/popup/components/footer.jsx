import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { BadgeInfo } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function Footer() {
  return (
    <div className="py-2 border-t border-border/40 flex-none bg-muted/10">
      <Alert className="[&>svg]:text-yellow-500">
        <BadgeInfo className="h-4 w-4" />
        <AlertDescription className="text-muted-foreground font-medium">
          {chrome.i18n.getMessage('popupHint')}
        </AlertDescription>
      </Alert>
    </div>
  );
}
