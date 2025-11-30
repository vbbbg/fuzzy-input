import React from 'react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Globe, Layers, MousePointerClick } from 'lucide-react';

export function Sidebar() {
  return (
    <div className="w-64 border-r border-border bg-card p-6 flex flex-col overflow-y-auto">
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-foreground mb-1">{chrome.i18n.getMessage('extensionName')}</h2>
        <p className="text-xs text-muted-foreground">{chrome.i18n.getMessage('settingsTitle')}</p>
      </div>
      <TabsList className="flex flex-col h-auto bg-transparent p-0 space-y-1 w-full justify-start">
        <TabsTrigger
          value="elements"
          className="w-full flex items-center justify-start gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-none hover:bg-accent/50"
        >
          <MousePointerClick className="h-4 w-4" />
          {chrome.i18n.getMessage('navElements')}
        </TabsTrigger>
        <TabsTrigger
          value="sites"
          className="w-full flex items-center justify-start gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-none hover:bg-accent/50"
        >
          <Globe className="h-4 w-4" />
          {chrome.i18n.getMessage('navEnabledSites')}
        </TabsTrigger>
        <TabsTrigger
          value="groups"
          className="w-full flex items-center justify-start gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-none hover:bg-accent/50"
        >
          <Layers className="h-4 w-4" />
          {chrome.i18n.getMessage('navSnippetGroups')}
        </TabsTrigger>
      </TabsList>
    </div>
  );
}
