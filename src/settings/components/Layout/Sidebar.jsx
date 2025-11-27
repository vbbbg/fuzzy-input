import React from 'react';

export function Sidebar({ activeTab, setActiveTab }) {
  return (
    <div className="w-64 border-r border-border bg-card p-6 flex flex-col overflow-y-auto">
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-foreground mb-1">{chrome.i18n.getMessage('extensionName')}</h2>
        <p className="text-xs text-muted-foreground">{chrome.i18n.getMessage('settingsTitle')}</p>
      </div>
      <nav className="space-y-1">
        <button
          onClick={() => setActiveTab('sites')}
          className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'sites' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50'
          }`}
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
          {chrome.i18n.getMessage('navEnabledSites')}
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'groups' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent/50'
          }`}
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
            <path d="M20 7h-9" />
            <path d="M14 17H5" />
            <circle cx="17" cy="17" r="3" />
            <circle cx="7" cy="7" r="3" />
          </svg>
          {chrome.i18n.getMessage('navSnippetGroups')}
        </button>
      </nav>
    </div>
  );
}
