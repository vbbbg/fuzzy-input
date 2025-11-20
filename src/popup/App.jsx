import React, { useState, useEffect } from 'react';

function App() {
  const [snippets, setSnippets] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [placeholder, setPlaceholder] = useState('Enter snippet...');
  const [addButtonText, setAddButtonText] = useState('Add');
  const [isEnabled, setIsEnabled] = useState(false);
  const [currentHost, setCurrentHost] = useState('');

  useEffect(() => {
    // Load snippets
    chrome.storage.local.get('snippets', ({ snippets }) => {
      if (snippets) {
        setSnippets(snippets);
      }
    });

    // Localization=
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
    }
  };

  const handleDeleteSnippet = (index) => {
    const newSnippets = snippets.filter((_, i) => i !== index);
    setSnippets(newSnippets);
    chrome.storage.local.set({ snippets: newSnippets });
  };

  return (
    <div className="container mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h1>Fuzzy Input</h1>
        <div className="flex items-center">
          <label htmlFor="enable-switch" className="mr-2 text-gray-400">
            {isEnabled ? 'Enabled' : 'Disabled'}
          </label>
          <div className="relative">
            <input type="checkbox" id="enable-switch" className="sr-only" checked={isEnabled} onChange={handleToggle} />
            <div
              className={`block w-10 h-6 rounded-full transition-colors ${isEnabled ? 'bg-blue-600' : 'bg-gray-600'}`}
            ></div>
            <div
              className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isEnabled ? 'transform translate-x-full' : ''}`}
            ></div>
          </div>
        </div>
      </div>
      <form id="add-snippet-form" onSubmit={handleAddSnippet} className="flex mb-4 gap-2">
        <input
          type="text"
          id="snippet-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={placeholder}
          required
          autoFocus
          className="flex-grow bg-gray-800 border border-gray-600 rounded-lg p-2 text-base text-gray-200 focus:outline-none focus:border-blue-400 transition-colors duration-200"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white border-none rounded-lg px-4 py-2 cursor-pointer font-semibold transition-colors duration-200 hover:bg-blue-700"
        >
          {addButtonText}
        </button>
      </form>
      <ul id="snippet-list" className="list-none p-2 mb-4 bg-gray-800 rounded-lg">
        {snippets.map((snippet, index) => (
          <li
            key={index}
            className="flex justify-between items-center p-3 text-sm bg-gray-700 rounded-md mb-2 last:mb-0 last:border-b-0"
          >
            {snippet}
            <button
              onClick={() => handleDeleteSnippet(index)}
              className="bg-transparent border-none cursor-pointer text-red-600 font-semibold text-sm transition-colors duration-200 hover:text-red-400"
            >
              X
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
