import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export function SitesSettings({ sites, groups, onToggleSite, onToggleSiteGroup, onDeleteClick }) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">{chrome.i18n.getMessage('sitesTitle')}</h1>
        <p className="text-sm text-muted-foreground">{chrome.i18n.getMessage('sitesDescription')}</p>
      </div>

      {sites.length === 0 ? (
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
          {sites.map((site) => (
            <Card key={site.hostname} className="border border-border hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <Switch
                        id={`switch-${site.hostname}`}
                        checked={site.enabled}
                        onCheckedChange={() => onToggleSite(site.hostname)}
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
                      onClick={() => onDeleteClick(site.hostname)}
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
                              onCheckedChange={() => onToggleSiteGroup(site.hostname, group.id)}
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
  );
}
