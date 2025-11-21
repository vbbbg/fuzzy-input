import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

function App() {
  const [snippets, setSnippets] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [placeholder, setPlaceholder] = useState('Enter snippet...');
  const [addButtonText, setAddButtonText] = useState('Add');
  const [isEnabled, setIsEnabled] = useState(false);
  const [currentHost, setCurrentHost] = useState('');
  const listRef = useRef(null);
  const shouldScrollRef = useRef(false);

  useEffect(() => {
    // Load snippets
    chrome.storage.local.get('snippets', ({ snippets }) => {
      if (snippets) {
        setSnippets(snippets);
      }
    });

    // Localization
    setPlaceholder(chrome.i18n.getMessage('snippetInputPlaceholder') || 'Enter snippet...');
    setAddButtonText(chrome.i18n.getMessage('addButtonText') || 'Add');
    const loadStateForHost = (host) => {
      if (host) {
        setCurrentHost(host);
        chrome.storage.local.get([host], (result) => {
          setIsEnabled(result[host] === undefined ? false : result[host]);
        });
      } else {
        setCurrentHost('');
        setIsEnabled(false);
      }
    };

    const handleTab = (tab) => {
      if (tab && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
        const url = new URL(tab.url);
        loadStateForHost(url.hostname);
      } else {
        loadStateForHost(null);
      }
    };

    // Get current tab to determine host on initial load
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      console.log(tabs, 'tabs');
      handleTab(tabs[0]);
    });

    // Listen for tab activation changes

    const tabActivationListener = (activeInfo) => {
      chrome.tabs.get(activeInfo.tabId, (tab) => {
        handleTab(tab);
      });
    };

    chrome.tabs.onActivated.addListener(tabActivationListener);

    // Cleanup listener

    return () => {
      chrome.tabs.onActivated.removeListener(tabActivationListener);
    };
  }, []);

  useEffect(() => {
    if (shouldScrollRef.current && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
      shouldScrollRef.current = false;
    }
  }, [snippets]);

  const handleToggle = () => {
    if (!currentHost) return; // Do nothing if no valid host
    const newState = !isEnabled;
    setIsEnabled(newState);
    chrome.storage.local.set({ [currentHost]: newState });
  };

  const handleAddSnippet = (e) => {
    e.preventDefault();
    const newSnippet = inputValue.trim();
    if (newSnippet && !snippets.includes(newSnippet)) {
      const newSnippets = [...snippets, newSnippet];
      setSnippets(newSnippets);
      chrome.storage.local.set({ snippets: newSnippets });
      setInputValue('');
      shouldScrollRef.current = true;
    }
  };

  const handleDeleteSnippet = (index) => {
    const newSnippets = snippets.filter((_, i) => i !== index);
    setSnippets(newSnippets);
    chrome.storage.local.set({ snippets: newSnippets });
  };

  return (
    <div className="w-full">
      <Card className="border-0 shadow-none p-3">
        <CardHeader className="pb-2 px-0 pt-0">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-semibold text-primary">Fuzzy Input</h1>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('settings.html') })}
              className="h-8 w-8"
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
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0 space-y-4">
          <form onSubmit={handleAddSnippet} className="flex gap-2">
            <Input
              type="text"
              id="snippet-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={placeholder}
              required
              autoFocus
              className="flex-grow h-8 text-sm"
            />
            <Button type="submit" size="sm">
              {addButtonText}
            </Button>
          </form>
          <div ref={listRef} className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {snippets.map((snippet, index) => (
              <div
                key={index}
                className="flex justify-between items-center gap-2 p-2 bg-card border border-border rounded-md hover:bg-accent/50 transition-colors"
              >
                <span className="text-sm text-foreground truncate flex-1">{snippet}</span>
                <Button
                  onClick={() => handleDeleteSnippet(index)}
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 h-6 w-6 shrink-0"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </Button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="text-sm text-muted-foreground">
              {currentHost ? `Enable for ${currentHost}` : 'No valid site'}
            </span>
            <Switch id="enable-switch" checked={isEnabled} onCheckedChange={handleToggle} disabled={!currentHost} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default App;
