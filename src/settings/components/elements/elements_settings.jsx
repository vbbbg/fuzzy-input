import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Trash2, MousePointerClick } from 'lucide-react';

export function ElementsSettings({ elementRules, groups, onDeleteRule, onUpdateRule }) {
  const hasRules = Object.keys(elementRules).length > 0;

  const handleGroupToggle = (hostname, selector, rule, groupId) => {
    let currentGroups = rule.activeGroups;

    // If null, it means it was inheriting. Initialize with all groups or empty?
    // Logic: If user interacts, they want to customize.
    // If it was null, we should probably start with what was active (site default) or all.
    // Simpler: Start with empty array if null.
    if (!currentGroups) {
      currentGroups = [];
    }

    let newGroups;
    if (currentGroups.includes(groupId)) {
      newGroups = currentGroups.filter((id) => id !== groupId);
    } else {
      newGroups = [...currentGroups, groupId];
    }

    onUpdateRule(hostname, selector, { activeGroups: newGroups });
  };

  const handleEnabledToggle = (hostname, selector, rule) => {
    onUpdateRule(hostname, selector, { enabled: !rule.enabled });
  };

  const handleRemarkChange = (hostname, selector, value) => {
    onUpdateRule(hostname, selector, { remark: value });
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">{chrome.i18n.getMessage('elementsTitle')}</h1>
        <p className="text-sm text-muted-foreground">{chrome.i18n.getMessage('elementsDescription')}</p>
        <p className="text-xs text-muted-foreground mt-2 bg-muted/50 p-2 rounded border border-border">
          {chrome.i18n.getMessage('elementsPriorityNote')}
        </p>
      </div>

      {!hasRules ? (
        <Card className="border border-border">
          <CardContent className="p-12">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <MousePointerClick className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {chrome.i18n.getMessage('noElementsTitle')}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {chrome.i18n.getMessage('noElementsDescription')}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(elementRules).map(([hostname, rules]) => (
            <div key={hostname} className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <span className="w-1 h-4 bg-primary rounded-full"></span>
                {hostname}
              </h3>
              <div className="grid gap-3">
                {Object.entries(rules).map(([selector, ruleValue]) => {
                  const { enabled, activeGroups, remark } = ruleValue;

                  return (
                    <Card key={selector} className="border border-border hover:shadow-md transition-shadow">
                      <CardContent className="p-4 flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center gap-2">
                              <Input
                                className="h-8 text-sm font-medium w-full max-w-md"
                                placeholder={chrome.i18n.getMessage('remarkPlaceholder')}
                                value={remark || ''}
                                onChange={(e) => handleRemarkChange(hostname, selector, e.target.value)}
                              />
                            </div>
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-foreground font-mono break-all block">
                              {selector}
                            </code>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={enabled}
                                onCheckedChange={() => handleEnabledToggle(hostname, selector, ruleValue)}
                              />
                              <span className="text-xs text-muted-foreground">
                                {enabled
                                  ? chrome.i18n.getMessage('elementEnabled')
                                  : chrome.i18n.getMessage('elementDisabled')}
                              </span>
                            </div>
                          </div>
                          <Button
                            onClick={() => onDeleteRule(hostname, selector)}
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            {chrome.i18n.getMessage('remove')}
                          </Button>
                        </div>

                        {enabled && (
                          <div className="pt-2 border-t border-border">
                            <p className="text-xs font-medium text-muted-foreground mb-2">
                              {chrome.i18n.getMessage('activeGroups')}
                            </p>
                            <div className="flex flex-wrap gap-4">
                              {groups.map((group) => {
                                const isChecked = activeGroups ? activeGroups.includes(group.id) : false;
                                // If activeGroups is null, it means "inherit".
                                // We should probably show a distinct state or just unchecked?
                                // Let's treat null as "not customized yet" -> maybe show all unchecked or show "Inherited" label?
                                // For now, let's assume null means "Site Default" effectively, but here we force manual selection.
                                // If they click one, it becomes customized.

                                return (
                                  <div key={group.id} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`${selector}-${group.id}`}
                                      checked={isChecked}
                                      onCheckedChange={() => handleGroupToggle(hostname, selector, ruleValue, group.id)}
                                    />
                                    <Label
                                      htmlFor={`${selector}-${group.id}`}
                                      className="text-sm font-normal cursor-pointer"
                                    >
                                      {group.name}
                                    </Label>
                                  </div>
                                );
                              })}
                            </div>
                            {activeGroups === null && (
                              <p className="text-[10px] text-muted-foreground mt-1 italic">
                                * {chrome.i18n.getMessage('usingSiteDefault')}
                              </p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
