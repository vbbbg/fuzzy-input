import { store, DEFAULT_GROUP_ID } from '../state/store';
import {
  generateSelector,
  getInputValue,
  setInputValue,
  isEditableElement,
  getContentEditableHost,
} from '../utils/dom';
import { fuzzySearch } from '../utils/fuzzy-search';
import {
  removeExistingDropdown,
  createDropdownElement,
  populateDropdownWithEmptyState,
  calculateDropdownPosition,
  populateDropdownList,
  updateSelectedStyle,
  scrollIntoView,
  calculateNewIndex,
} from '../ui/dropdown';

export class InputController {
  constructor() {
    this.selectedIndex = -1;
  }

  init() {
    document.addEventListener('focusin', this.handleFocusIn);
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    this.unsubscribeStore = store.subscribe(this.handleStoreUpdate);
  }

  destroy() {
    document.removeEventListener('focusin', this.handleFocusIn);
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
    }
    // Best effort cleanup if an element is currently focused
    const activeElement = document.activeElement;
    if (activeElement && isEditableElement(activeElement)) {
      const target = getContentEditableHost(activeElement);
      target.removeEventListener('focusout', this.handleFocusOut);
      target.removeEventListener('input', this.handleInput);
      target.removeEventListener('contextmenu', this.handleContextMenu);
      target.removeEventListener('keydown', this.handleKeyDown);
    }
    removeExistingDropdown();
  }

  handleStoreUpdate = (state) => {
    const activeElement = document.activeElement;
    if (activeElement && isEditableElement(activeElement)) {
      const target = getContentEditableHost(activeElement);
      this.showOrUpdateDropdown(target);
    }
  };

  getElementRule(target) {
    const { elementRules } = store.state;

    // 1. Check element-specific rules (Highest Priority)
    if (target) {
      const selector = generateSelector(target);
      if (elementRules[selector] !== undefined) {
        return elementRules[selector];
      }
    }
    return null;
  }

  checkEnabledStatus(target) {
    const rule = this.getElementRule(target);
    return rule ? rule.enabled : false;
  }

  showOrUpdateDropdown(inputElement) {
    if (!inputElement) return;

    // Determine effective configuration
    const rule = this.getElementRule(inputElement);

    if (!rule || !rule.enabled) return;

    const effectiveGroups = rule.activeGroups;

    removeExistingDropdown();
    const dropdown = createDropdownElement();

    // Determine which datalist to use
    const { snippetGroups } = store.state;
    let currentDatalist = [];

    if (effectiveGroups && Array.isArray(effectiveGroups)) {
      // If element has specific groups, filter snippetGroups
      currentDatalist = snippetGroups.filter((group) => effectiveGroups.includes(group.id));
    } else {
      // Fallback to default group
      currentDatalist = snippetGroups.filter((group) => group.id === DEFAULT_GROUP_ID);
    }

    const totalSnippets = currentDatalist.reduce((acc, group) => acc + group.snippets.length, 0);

    if (totalSnippets === 0) {
      populateDropdownWithEmptyState(dropdown);
      const position = calculateDropdownPosition(inputElement);
      dropdown.style.top = `${position.top}px`;
      dropdown.style.left = `${position.left}px`;
      dropdown.style.width = `${position.width}px`;
      document.body.appendChild(dropdown);
      return; // Stop here for the guide
    }

    const searchTerm = getInputValue(inputElement);
    const filteredList = fuzzySearch(searchTerm, currentDatalist);

    const handleSelection = (item) => {
      setInputValue(inputElement, item);
      removeExistingDropdown();
    };

    const hasContent = populateDropdownList(dropdown, filteredList, searchTerm, handleSelection);

    if (hasContent) {
      const position = calculateDropdownPosition(inputElement);
      dropdown.style.top = `${position.top}px`;
      dropdown.style.left = `${position.left}px`;
      dropdown.style.width = `${position.width}px`;
      document.body.appendChild(dropdown);

      // Reset index for the new list and apply styling
      this.selectedIndex = -1;
      updateSelectedStyle(dropdown.getElementsByTagName('li'), this.selectedIndex);
    }
  }

  handleFocusIn = (e) => {
    if (isEditableElement(e.target)) {
      const target = getContentEditableHost(e.target);

      target.addEventListener('focusout', this.handleFocusOut);
      target.addEventListener('input', this.handleInput);
      target.addEventListener('contextmenu', this.handleContextMenu);
      target.addEventListener('keydown', this.handleKeyDown);

      const effectiveEnabled = this.checkEnabledStatus(target);
      chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: effectiveEnabled });

      if (!effectiveEnabled) {
        return;
      }

      const type = target.type;
      const excludedTypes = ['password', 'hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file'];

      if (excludedTypes.includes(type)) {
        return;
      }

      // Check for custom dropdowns
      if (target.readOnly || target.disabled) {
        return;
      }

      this.showOrUpdateDropdown(target);
    }
  };

  handleFocusOut = (e) => {
    if (isEditableElement(e.target)) {
      const target = getContentEditableHost(e.target);
      target.removeEventListener('keydown', this.handleKeyDown);
      target.removeEventListener('focusout', this.handleFocusOut);
      target.removeEventListener('input', this.handleInput);
      target.removeEventListener('contextmenu', this.handleContextMenu);

      removeExistingDropdown();
    }
  };

  handleInput = (e) => {
    if (isEditableElement(e.target)) {
      const target = getContentEditableHost(e.target);
      this.showOrUpdateDropdown(target);
    }
  };

  handleContextMenu = (e) => {
    if (isEditableElement(e.target)) {
      const target = getContentEditableHost(e.target);
      const currentlyEnabled = this.checkEnabledStatus(target);
      chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: currentlyEnabled });
    }
  };

  handleKeyDown = (e) => {
    const dropdown = document.getElementById('fuzzy-input-dropdown');
    if (!dropdown) return;

    const key = e.key;
    const isGuideDropdown = !!dropdown.querySelector('.dropdown-empty-item');

    if (isGuideDropdown) {
      return;
    }

    const items = dropdown.getElementsByTagName('li');
    if (items.length === 0) return;

    if (key === 'ArrowUp' || key === 'ArrowDown') {
      e.preventDefault();
      const newIndex = calculateNewIndex(key, this.selectedIndex, items);
      if (newIndex !== this.selectedIndex) {
        this.selectedIndex = newIndex;
        updateSelectedStyle(items, this.selectedIndex);
        scrollIntoView(items[this.selectedIndex]);
      }
    } else if (key === 'ArrowRight') {
      if (this.selectedIndex > -1) {
        e.preventDefault();
        const selectedItem = items[this.selectedIndex];
        if (selectedItem && !selectedItem.classList.contains('group-header')) {
          setInputValue(e.currentTarget, selectedItem.title);
          removeExistingDropdown();
        }
      }
    } else if (key === 'Escape') {
      e.preventDefault();
      removeExistingDropdown();
    }
  };

  handleMessage(request, sender, sendResponse) {
    if (request.command === 'toggle_element') {
      const activeElement = document.activeElement;
      if (!activeElement || !isEditableElement(activeElement)) return;

      const target = getContentEditableHost(activeElement);
      const selector = generateSelector(target);
      const currentlyEnabled = this.checkEnabledStatus(target);

      const newStatus = !currentlyEnabled;
      chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: newStatus });

      const host = store.state.host;

      // 1. Calculate new rule based on STORE state
      const currentHostRules = store.state.elementRules || {};
      let currentRule = currentHostRules[selector];
      let activeGroups = [DEFAULT_GROUP_ID];
      let remark = target.placeholder || '';

      if (currentRule && typeof currentRule === 'object') {
        activeGroups = currentRule.activeGroups;
        if (currentRule.remark !== undefined) {
          remark = currentRule.remark;
        }
      }

      const newRule = {
        enabled: newStatus,
        activeGroups: activeGroups,
        remark: remark,
      };

      // 2. Optimistic Update (Immediate UI Feedback)
      const newHostRules = { ...currentHostRules, [selector]: newRule };
      store.update({ elementRules: newHostRules });

      if (newStatus) {
        if (document.activeElement === target || getContentEditableHost(document.activeElement) === target) {
          this.showOrUpdateDropdown(target);
        }
      } else {
        if (document.activeElement === target || getContentEditableHost(document.activeElement) === target) {
          removeExistingDropdown();
        }
      }

      // 3. Persist to Storage (Background)
      chrome.storage.local.get('elementRules', (result) => {
        const allRules = result.elementRules || {};
        if (!allRules[host]) {
          allRules[host] = {};
        }
        allRules[host][selector] = newRule;
        chrome.storage.local.set({ elementRules: allRules });
      });
    }
  }
}

export const inputController = new InputController();
