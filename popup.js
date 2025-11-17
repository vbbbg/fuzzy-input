const addSnippetForm = document.getElementById('add-snippet-form');
const snippetInput = document.getElementById('snippet-input');
const snippetList = document.getElementById('snippet-list');
const siteControls = document.getElementById('site-controls');
const toggleSiteButton = document.getElementById('toggle-site-button');

let currentHostname = '';
let disabledSites = [];

// Function to get the hostname from the current active tab
async function getCurrentHostname() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && tab.url) {
            const url = new URL(tab.url);
            // Return null for chrome://, about:, etc.
            if (url.protocol.startsWith('http')) {
                return url.hostname;
            }
        }
    } catch (error) {
        console.error("Could not get tab URL:", error);
    }
    return null;
}

const renderSnippets = () => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    snippetList.innerHTML = '';
    if (snippets) {
      snippets.forEach((snippet, index) => {
        const li = document.createElement('li');
        li.textContent = snippet;
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'X';
        deleteButton.addEventListener('click', () => {
          deleteSnippet(index);
        });
        li.appendChild(deleteButton);
        snippetList.appendChild(li);
      });
    }
  });
};

const addSnippet = (snippet) => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    const newSnippets = snippets ? [...snippets] : [];
    if (!newSnippets.includes(snippet)) {
      newSnippets.push(snippet);
      chrome.storage.local.set({ snippets: newSnippets }, () => {
        renderSnippets();
      });
    }
  });
};

const deleteSnippet = (index) => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    const newSnippets = snippets.filter((_, i) => i !== index);
    chrome.storage.local.set({ snippets: newSnippets }, () => {
      renderSnippets();
    });
  });
};

// Update the button text and state
const updateButtonState = () => {
    if (!currentHostname) {
        siteControls.style.display = 'none';
        return;
    }
    siteControls.style.display = 'block';
    if (disabledSites.includes(currentHostname)) {
        toggleSiteButton.textContent = chrome.i18n.getMessage('enableOnSite');
    } else {
        toggleSiteButton.textContent = chrome.i18n.getMessage('disableOnSite');
    }
};

// Toggle the disabled state for the current site
toggleSiteButton.addEventListener('click', async () => {
    if (!currentHostname) return;

    if (disabledSites.includes(currentHostname)) {
        // Enable it by removing it from the list
        disabledSites = disabledSites.filter(site => site !== currentHostname);
    } else {
        // Disable it by adding it to the list
        disabledSites.push(currentHostname);
    }

    chrome.storage.local.set({ disabledSites }, () => {
        updateButtonState();
        // Reload the current tab to apply the change immediately
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.reload(tabs[0].id);
            }
        });
    });
});


addSnippetForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const newSnippet = snippetInput.value.trim();
  if (newSnippet) {
    addSnippet(newSnippet);
    snippetInput.value = '';
  }
});

function localizeHtmlPage() {
    // Safely localize placeholder attributes
    const snippetInput = document.getElementById('snippet-input');
    if (snippetInput && snippetInput.placeholder.startsWith('__MSG_')) {
        const key = snippetInput.placeholder.match(/__MSG_(\w+)__/)[1];
        if (key) {
            snippetInput.placeholder = chrome.i18n.getMessage(key);
        }
    }

    // Safely localize button text content
    const submitButton = document.querySelector('#add-snippet-form button[type="submit"]');
    if (submitButton && submitButton.textContent.startsWith('__MSG_')) {
        const key = submitButton.textContent.match(/__MSG_(\w+)__/)[1];
        if (key) {
            submitButton.textContent = chrome.i18n.getMessage(key);
        }
    }
}

// Initial setup when the popup loads
document.addEventListener('DOMContentLoaded', async () => {
    localizeHtmlPage();
    renderSnippets();

    currentHostname = await getCurrentHostname();
    chrome.storage.local.get('disabledSites', ({ disabledSites: storedSites }) => {
        disabledSites = storedSites || [];
        updateButtonState();
    });
});