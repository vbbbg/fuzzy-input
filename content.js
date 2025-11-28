// ==================
// State Management
// ==================
let allGroups = [];
let datalist = [];
let activeInput = null;
let selectedIndex = -1;
let currentFilteredList = [];
let isEnabled = false; // Default to disabled
let elementRules = {}; // Store element-specific rules
let contextMenuTarget = null; // Track the target of the context menu

// ==================
// Data Fetching
// ==================
const host = window.location.hostname;

function updateDatalist(config) {
  if (!config || !config.activeGroups) {
    // If no config or no activeGroups, default to showing the 'default' group
    datalist = allGroups.filter((group) => group.id === 'default');
  } else {
    datalist = allGroups.filter((group) => config.activeGroups.includes(group.id));
  }
}

function checkEnabledStatus(target) {
  // 1. Check element-specific rules (Highest Priority)
  if (target) {
    const selector = generateSelector(target);
    if (elementRules[selector] !== undefined) {
      return elementRules[selector];
    }
  }

  // 2. Check site-specific config
  return isEnabled;
}

chrome.storage.local.get(['snippets', 'snippetGroups', host, 'elementRules'], (result) => {
  if (result.snippetGroups) {
    allGroups = result.snippetGroups;
  } else if (result.snippets) {
    // Fallback for legacy data
    allGroups = [{ id: 'default', name: 'Default', snippets: result.snippets }];
  }

  if (result.elementRules) {
    elementRules = result.elementRules[host] || {};
  }

  const config = result[host];
  if (config === undefined) {
    isEnabled = false;
  } else {
    isEnabled = config.enabled;
    updateDatalist(config);
  }

  // Always initialize listeners to handle context menu and dynamic enabling
  initializeFuzzyInput();
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.snippetGroups) {
    allGroups = changes.snippetGroups.newValue;
    // Re-filter based on current config
    chrome.storage.local.get(host, (result) => {
      updateDatalist(result[host]);
    });
  } else if (changes.snippets) {
    // Fallback for legacy data updates
    allGroups = [{ id: 'default', name: 'Default', snippets: changes.snippets.newValue }];
    datalist = allGroups;
  }

  if (changes.elementRules) {
    elementRules = changes.elementRules.newValue[host] || {};
  }

  if (changes[host]) {
    const newValue = changes[host].newValue;
    isEnabled = newValue.enabled;
    updateDatalist(newValue);
  }
});

// ==================
// Core Logic
// ==================

/**
 * Generates a unique CSS selector for an element.
 */
function generateSelector(element) {
  if (!(element instanceof Element)) return;

  const path = [];
  while (element.nodeType === Node.ELEMENT_NODE) {
    let selector = element.nodeName.toLowerCase();

    let sib = element,
      nth = 1;
    while ((sib = sib.previousElementSibling)) {
      if (sib.nodeName.toLowerCase() == selector) nth++;
    }
    if (nth != 1) selector += ':nth-of-type(' + nth + ')';

    path.unshift(selector);
    element = element.parentNode;
  }
  return path.join(' > ');
}

/**
 * Helper to get the value from an input/textarea or contenteditable element.
 */
function getInputValue(element) {
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    return element.value;
  } else if (element.isContentEditable) {
    return element.innerText; // Or textContent, depending on needs. innerText is usually what user sees.
  }
  return '';
}

/**
 * Helper to set the value of an input/textarea or contenteditable element.
 */
function setInputValue(element, value) {
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    element.value = value;
    const event = new Event('input', { bubbles: true });
    element.dispatchEvent(event);
  } else if (element.isContentEditable) {
    // Try to use execCommand for better compatibility with editors like ProseMirror
    element.focus();
    // Select all content to replace it, or just insert?
    // The current logic for inputs is replacement. Let's try to replace.
    // However, for fuzzy search, usually we might want to replace the current text.
    // But execCommand 'insertText' inserts at cursor.
    // To match input behavior (replace all), we should select all first.
    // But maybe for now let's just try to set innerText if it's simple,
    // or use insertText if we want to be safe.
    // ProseMirror might reset if we just set innerText.
    // Let's try execCommand 'insertText' after selecting all.

    // Select all
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    const success = document.execCommand('insertText', false, value);

    if (!success) {
      // Fallback
      element.innerText = value;
      const event = new Event('input', { bubbles: true });
      element.dispatchEvent(event);
    }
  }
}

/**
 * The main orchestrator function. It creates and displays the dropdown based on the current state.
 */
function showOrUpdateDropdown() {
  if (!activeInput) return;

  // Double check enabled status before showing
  if (!checkEnabledStatus(activeInput)) return;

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

  const searchTerm = getInputValue(activeInput);
  const filteredList = fuzzySearch(searchTerm, datalist);
  currentFilteredList = filteredList; // Store the current list

  const handleSelection = (item) => {
    setInputValue(activeInput, item);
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
    const newIndex = calculateNewIndex(key, selectedIndex, items);
    if (newIndex !== selectedIndex) {
      selectedIndex = newIndex;
      updateSelectedStyle(items, selectedIndex);
      scrollIntoView(items[selectedIndex]);
    }
  } else if (key === 'ArrowRight') {
    if (selectedIndex > -1) {
      e.preventDefault();
      const selectedItem = items[selectedIndex];
      // Ensure we are not selecting a header (though calculateNewIndex should prevent this)
      if (selectedItem && !selectedItem.classList.contains('group-header')) {
        setInputValue(activeInput, selectedItem.title);

        removeExistingDropdown();
      }
    }
  } else if (key === 'Escape') {
    e.preventDefault();
    removeExistingDropdown();
  }
}

// ==================
// Event Listeners
// ==================

/**
 * Checks if an element is an input, textarea, or contenteditable.
 */
function isEditableElement(element) {
  return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable;
}

function handleFocusIn(e) {
  if (isEditableElement(e.target)) {
    const type = e.target.type;
    const excludedTypes = ['password', 'hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file'];

    if (excludedTypes.includes(type)) {
      return;
    }

    // Check for custom dropdowns
    if (e.target.readOnly || e.target.disabled) return;

    // Check enabled status (Element Rule > Site Config)
    if (!checkEnabledStatus(e.target)) {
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

function handleContextMenu(e) {
  if (isEditableElement(e.target)) {
    contextMenuTarget = e.target;
    const currentlyEnabled = checkEnabledStatus(contextMenuTarget);
    chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: currentlyEnabled });
  } else {
    contextMenuTarget = null;
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.command === 'toggle_element' && contextMenuTarget) {
    const selector = generateSelector(contextMenuTarget);
    const currentlyEnabled = checkEnabledStatus(contextMenuTarget);
    const newStatus = !currentlyEnabled;

    chrome.storage.local.get('elementRules', (result) => {
      const rules = result.elementRules || {};
      if (!rules[host]) {
        rules[host] = {};
      }

      // If the new status matches the site default, we can remove the rule
      // But for simplicity and explicit user intent, let's just save the rule for now.
      // Or, if we want to support "reset to default", we might need a different UI.
      // Here we just toggle.
      rules[host][selector] = newStatus;
      chrome.storage.local.set({ elementRules: rules }, () => {
        // Force update logic
        elementRules = rules[host];
        if (newStatus) {
          // If enabling, trigger focus logic if it's the active element
          if (document.activeElement === contextMenuTarget) {
            // Manually trigger focus in logic
            activeInput = contextMenuTarget;
            showOrUpdateDropdown();
            activeInput.addEventListener('keydown', handleKeyDown);
          }
        } else {
          // If disabling, destroy dropdown if active
          if (activeInput === contextMenuTarget) {
            activeInput.removeEventListener('keydown', handleKeyDown);
            removeExistingDropdown();
            activeInput = null;
          }
        }
      });
    });
  }
});

function initializeFuzzyInput() {
  document.addEventListener('focusin', handleFocusIn);
  document.addEventListener('focusout', handleFocusOut);
  document.addEventListener('input', handleInput);
  document.addEventListener('contextmenu', handleContextMenu);
}

function destroyFuzzyInput() {
  document.removeEventListener('focusin', handleFocusIn);
  document.removeEventListener('focusout', handleFocusOut);
  document.removeEventListener('input', handleInput);
  document.removeEventListener('contextmenu', handleContextMenu);
  removeExistingDropdown();
}
