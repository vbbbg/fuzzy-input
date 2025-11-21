import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

function Settings() {
  const [enabledSites, setEnabledSites] = useState([]);

  useEffect(() => {
    // Load all enabled sites from storage
    chrome.storage.local.get(null, (data) => {
      const sites = [];
      for (const [key, value] of Object.entries(data)) {
        // Skip non-hostname keys like 'snippets'
        if (key !== 'snippets' && typeof value === 'boolean') {
          sites.push({ hostname: key, enabled: value });
        }
      }
      // Sort by hostname
      sites.sort((a, b) => a.hostname.localeCompare(b.hostname));
      setEnabledSites(sites);
    });
  }, []);

  const handleToggle = (hostname) => {
    const site = enabledSites.find((s) => s.hostname === hostname);
    const newState = !site.enabled;

    // Update storage
    chrome.storage.local.set({ [hostname]: newState });

    // Update local state
    setEnabledSites((prev) => prev.map((s) => (s.hostname === hostname ? { ...s, enabled: newState } : s)));
  };

  const handleRemove = (hostname) => {
    // Remove from storage
    chrome.storage.local.remove(hostname);

    // Update local state
    setEnabledSites((prev) => prev.filter((s) => s.hostname !== hostname));
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Sidebar */}
      <div className="w-64 border-r border-border bg-card p-6">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-1">Fuzzy Input</h2>
          <p className="text-xs text-muted-foreground">Extension Settings</p>
        </div>
        <nav className="space-y-1">
          <a
            href="#"
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-foreground bg-accent rounded-md"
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
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.29 7 12 12 20.71 7" />
              <line x1="12" x2="12" y1="22" y2="12" />
            </svg>
            Enabled Websites
          </a>
        </nav>
      </div>

      {/* Right Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground mb-2">Enabled Websites</h1>
            <p className="text-sm text-muted-foreground">
              Manage which websites have the Fuzzy Input extension enabled
            </p>
          </div>

          {enabledSites.length === 0 ? (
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
                  <h3 className="text-lg font-semibold text-foreground mb-2">No websites configured</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    Visit any website and enable the extension from the popup to get started.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {enabledSites.map((site) => (
                <Card key={site.hostname} className="border border-border hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <Switch
                          id={`switch-${site.hostname}`}
                          checked={site.enabled}
                          onCheckedChange={() => handleToggle(site.hostname)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{site.hostname}</p>
                          <p className="text-xs text-muted-foreground">
                            {site.enabled ? 'Extension enabled' : 'Extension disabled'}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleRemove(site.hostname)}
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
                        Remove
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Settings;
