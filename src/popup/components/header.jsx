import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload, Settings } from 'lucide-react';

export function Header({ onExport, onImport }) {
  return (
    <div className="flex justify-between items-center">
      <h1 className="text-xl font-semibold text-primary">{chrome.i18n.getMessage('extensionName')}</h1>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onExport}
          className="h-8 w-8"
          title={chrome.i18n.getMessage('exportData')}
        >
          <Download />
        </Button>
        <div className="relative group">
          <input
            type="file"
            accept=".json"
            onChange={onImport}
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
  );
}
