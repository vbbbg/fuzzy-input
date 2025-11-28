import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Trash2, MousePointerClick } from 'lucide-react';

export function ElementsSettings({ elementRules, onDeleteRule }) {
  const hasRules = Object.keys(elementRules).length > 0;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">{chrome.i18n.getMessage('elementsTitle')}</h1>
        <p className="text-sm text-muted-foreground">{chrome.i18n.getMessage('elementsDescription')}</p>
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
                {Object.entries(rules).map(([selector, enabled]) => (
                  <Card key={selector} className="border border-border hover:shadow-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-foreground font-mono break-all block mb-1">
                          {selector}
                        </code>
                        <p className="text-xs text-muted-foreground">
                          {enabled
                            ? chrome.i18n.getMessage('elementEnabled')
                            : chrome.i18n.getMessage('elementDisabled')}
                        </p>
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
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
