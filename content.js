// ==================
// State Management
// ==================
let datalist = [];
let activeInput = null;
let selectedIndex = -1;
let currentFilteredList = [];
let isEnabled = false; // Default to disabled

// ==================
// Data Fetching
// ==================
chrome.storage.local.get('snippets', ({ snippets }) => {
  if (snippets) {
    datalist = snippets;
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.snippets) {
    datalist = changes.snippets.newValue;
  }
  const host = window.location.hostname;
  if (changes[host]) {
    isEnabled = changes[host].newValue;
    if (isEnabled) {
      initializeFuzzyInput();
    } else {
      destroyFuzzyInput();
    }
  }
});

// ==================
// Core Logic
// ==================

/**
 * The main orchestrator function. It creates and displays the dropdown based on the current state.
 */
function showOrUpdateDropdown() {
  if (!activeInput) return;

  removeExistingDropdown();
  const dropdown = createDropdownElement();

  // todo 没有常用文本，则提示点击图标添加常用文本,header是引导文本，main 是空提示
  if (datalist.length === 0) {
    populateDropdownWithEmptyState(dropdown);
    const position = calculateDropdownPosition(activeInput);
    dropdown.style.top = `${position.top}px`;
    dropdown.style.left = `${position.left}px`;
    dropdown.style.width = `${position.width}px`;
    document.body.appendChild(dropdown);
    return; // Stop here for the guide
  }

  const searchTerm = activeInput.value;
  const filteredList = fuzzySearch(searchTerm, datalist);
  currentFilteredList = filteredList; // Store the current list

  const handleSelection = (item) => {
    activeInput.value = item;
    const event = new Event('input', { bubbles: true });
    activeInput.dispatchEvent(event);
    removeExistingDropdown();
  };

  const hasContent = populateDropdownList(dropdown, filteredList, searchTerm, handleSelection);

  if (hasContent) {
    const position = calculateDropdownPosition(activeInput);
    dropdown.style.top = `${position.top}px`;
    dropdown.style.left = `${position.left}px`;
    dropdown.style.width = `${position.width}px`;
    document.body.appendChild(dropdown);

    // Reset index for the new list and apply styling
    selectedIndex = -1;
    updateSelectedStyle(dropdown.getElementsByTagName('li'), selectedIndex);
  }
}

/**
 * Handles all keyboard interactions for the dropdown.
 */
function handleKeyDown(e) {
  const dropdown = document.getElementById('fuzzy-input-dropdown');
  if (!dropdown) return;

  const key = e.key;
  const isGuideDropdown = !!dropdown.querySelector('.dropdown-empty-item');

  if (isGuideDropdown) {
    // Guide is not interactive via keyboard, so we do nothing.
    return;
  }

  const items = dropdown.getElementsByTagName('li');
  if (items.length === 0) return;

  if (key === 'ArrowUp' || key === 'ArrowDown') {
    e.preventDefault();
    const newIndex = calculateNewIndex(key, selectedIndex, items.length);
    if (newIndex !== selectedIndex) {
      selectedIndex = newIndex;
      updateSelectedStyle(items, selectedIndex);
      scrollIntoView(items[selectedIndex]);
    }
  } else if (key === 'ArrowRight') {
    if (selectedIndex > -1) {
      e.preventDefault();
      activeInput.value = currentFilteredList[selectedIndex];

      const event = new Event('input', { bubbles: true });
      activeInput.dispatchEvent(event);

      removeExistingDropdown();
    }
  } else if (key === 'Escape') {
    e.preventDefault();
    removeExistingDropdown();
  }
}

// ==================
// Event Listeners
// ==================

const domainBlacklist = [
  'google.com',
  'youtube.com',
  'facebook.com',
  'wikipedia.org',
  'instagram.com',
  'bing.com',
  'reddit.com',
  'x.com',
  'chatgpt.com',
  'yandex.ru',
  'whatsapp.com',
  'amazon.com',
  'yahoo.com',
  'yahoo.co.jp',
  'weather.com',
  'duckduckgo.com',
  'tiktok.com',
  'temu.com',
  'naver.com',
  'microsoftonline.com',
  'twitch.tv',
  'twitter.com',
  'linkedin.com',
  'live.com',
  'fandom.com',
  'microsoft.com',
  'msn.com',
  'netflix.com',
  'office.com',
  'pinterest.com',
];

function handleFocusIn(e) {
  const currentHostname = window.location.hostname;
  if (domainBlacklist.some((domain) => currentHostname.includes(domain))) {
    return; // Do nothing on blacklisted sites
  }

  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
    const type = e.target.type;
    const excludedTypes = ['password', 'hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file'];

    if (excludedTypes.includes(type)) {
      return;
    }

    activeInput = e.target;
    showOrUpdateDropdown();
    activeInput.addEventListener('keydown', handleKeyDown);
  }
}

function handleFocusOut(e) {
  if (e.target === activeInput) {
    if (activeInput) {
      activeInput.removeEventListener('keydown', handleKeyDown);
    }

    removeExistingDropdown();

    activeInput = null;
  }
}

function handleInput(e) {
  if (e.target === activeInput) {
    showOrUpdateDropdown();
  }
}

function initializeFuzzyInput() {
  document.addEventListener('focusin', handleFocusIn);
  document.addEventListener('focusout', handleFocusOut);
  document.addEventListener('input', handleInput);
}

function destroyFuzzyInput() {
  document.removeEventListener('focusin', handleFocusIn);
  document.removeEventListener('focusout', handleFocusOut);
  document.removeEventListener('input', handleInput);
  removeExistingDropdown();
}

// Initial setup
const host = window.location.hostname;
chrome.storage.local.get([host], (result) => {
  isEnabled = result[host] === undefined ? true : result[host];
  if (isEnabled) {
    initializeFuzzyInput();
  }
});
