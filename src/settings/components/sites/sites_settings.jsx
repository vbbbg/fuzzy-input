import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Globe, Trash2 } from 'lucide-react';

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
                <Globe className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{chrome.i18n.getMessage('noSitesTitle')}</h3>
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
                      <Trash2 className="h-4 w-4 mr-1" />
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
