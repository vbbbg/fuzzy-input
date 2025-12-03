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
    this.activeInput = null;
    this.selectedIndex = -1;
    this.contextMenuTarget = null;
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
  }

  init() {
    document.addEventListener('focusin', this.handleFocusIn.bind(this));
    document.addEventListener('focusout', this.handleFocusOut.bind(this));
    document.addEventListener('input', this.handleInput.bind(this));
    document.addEventListener('contextmenu', this.handleContextMenu.bind(this));

    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
  }

  destroy() {
    document.removeEventListener('focusin', this.handleFocusIn.bind(this));
    document.removeEventListener('focusout', this.handleFocusOut.bind(this));
    document.removeEventListener('input', this.handleInput.bind(this));
    document.removeEventListener('contextmenu', this.handleContextMenu.bind(this));
    removeExistingDropdown();
  }

  checkEnabledStatus(target) {
    const { elementRules, isEnabled } = store.state;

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

  showOrUpdateDropdown() {
    if (!this.activeInput) return;

    // Determine effective configuration
    const status = this.checkEnabledStatus(this.activeInput);
    let effectiveEnabled = store.state.isEnabled;
    let effectiveGroups = null;

    if (status && typeof status === 'object') {
      effectiveEnabled = status.enabled;
      effectiveGroups = status.activeGroups;
    } else if (typeof status === 'boolean') {
      effectiveEnabled = status;
    }

    if (!effectiveEnabled) return;

    removeExistingDropdown();
    const dropdown = createDropdownElement();

    // Determine which datalist to use
    const { datalist, allGroups } = store.state;
    let currentDatalist = datalist; // Default to site-wide

    if (effectiveGroups && Array.isArray(effectiveGroups)) {
      // If element has specific groups, filter allGroups
      currentDatalist = allGroups.filter((group) => effectiveGroups.includes(group.id));
    }

    const totalSnippets = currentDatalist.reduce((acc, group) => acc + group.snippets.length, 0);

    if (currentDatalist.length === 0 || totalSnippets === 0) {
      populateDropdownWithEmptyState(dropdown);
      const position = calculateDropdownPosition(this.activeInput);
      dropdown.style.top = `${position.top}px`;
      dropdown.style.left = `${position.left}px`;
      dropdown.style.width = `${position.width}px`;
      document.body.appendChild(dropdown);
      return; // Stop here for the guide
    }

    const searchTerm = getInputValue(this.activeInput);
    const filteredList = fuzzySearch(searchTerm, currentDatalist);

    const handleSelection = (item) => {
      setInputValue(this.activeInput, item);
      removeExistingDropdown();
    };

    const hasContent = populateDropdownList(dropdown, filteredList, searchTerm, handleSelection);

    if (hasContent) {
      const position = calculateDropdownPosition(this.activeInput);
      dropdown.style.top = `${position.top}px`;
      dropdown.style.left = `${position.left}px`;
      dropdown.style.width = `${position.width}px`;
      document.body.appendChild(dropdown);

      // Reset index for the new list and apply styling
      this.selectedIndex = -1;
      updateSelectedStyle(dropdown.getElementsByTagName('li'), this.selectedIndex);
    }
  }

  handleFocusIn(e) {
    if (isEditableElement(e.target)) {
      const target = getContentEditableHost(e.target);
      const type = target.type;
      const excludedTypes = ['password', 'hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file'];

      if (excludedTypes.includes(type)) {
        return;
      }

      // Check for custom dropdowns
      if (target.readOnly || target.disabled) {
        return;
      }

      // Check enabled status (Element Rule > Site Config)
      const status = this.checkEnabledStatus(target);
      let effectiveEnabled = store.state.isEnabled;

      if (status && typeof status === 'object') {
        effectiveEnabled = status.enabled;
      } else if (typeof status === 'boolean') {
        effectiveEnabled = status;
      }

      if (!effectiveEnabled) {
        return;
      }

      this.activeInput = target;
      this.showOrUpdateDropdown();
      this.activeInput.addEventListener('keydown', this.handleKeyDownBound);
    }
  }

  handleFocusOut(e) {
    if (e.target === this.activeInput) {
      if (this.activeInput) {
        this.activeInput.removeEventListener('keydown', this.handleKeyDownBound);
      }

      removeExistingDropdown();

      this.activeInput = null;
    }
  }

  handleInput(e) {
    if (e.target === this.activeInput) {
      this.showOrUpdateDropdown();
    }
  }

  handleContextMenu(e) {
    if (isEditableElement(e.target)) {
      this.contextMenuTarget = getContentEditableHost(e.target);
      const status = this.checkEnabledStatus(this.contextMenuTarget);
      let currentlyEnabled = store.state.isEnabled;

      if (status && typeof status === 'object') {
        currentlyEnabled = status.enabled;
      } else if (typeof status === 'boolean') {
        currentlyEnabled = status;
      }

      chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: currentlyEnabled });
    } else {
      this.contextMenuTarget = null;
    }
  }

  handleKeyDown(e) {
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
          setInputValue(this.activeInput, selectedItem.title);
          removeExistingDropdown();
        }
      }
    } else if (key === 'Escape') {
      e.preventDefault();
      removeExistingDropdown();
    }
  }

  handleMessage(request, sender, sendResponse) {
    if (request.command === 'toggle_element' && this.contextMenuTarget) {
      const selector = generateSelector(this.contextMenuTarget);
      const elementConfig = this.checkEnabledStatus(this.contextMenuTarget);

      let currentlyEnabled = store.state.isEnabled;
      if (elementConfig && typeof elementConfig === 'object') {
        currentlyEnabled = elementConfig.enabled;
      } else if (typeof elementConfig === 'boolean') {
        currentlyEnabled = elementConfig;
      }

      const newStatus = !currentlyEnabled;
      const host = store.state.host;

      chrome.storage.local.get('elementRules', (result) => {
        const rules = result.elementRules || {};
        if (!rules[host]) {
          rules[host] = {};
        }

        let currentRule = rules[host][selector];
        let activeGroups = [DEFAULT_GROUP_ID];
        let remark = this.contextMenuTarget.placeholder || '';

        if (currentRule && typeof currentRule === 'object') {
          activeGroups = currentRule.activeGroups;
          if (currentRule.remark !== undefined) {
            remark = currentRule.remark;
          }
        }

        rules[host][selector] = {
          enabled: newStatus,
          activeGroups: activeGroups,
          remark: remark,
        };

        chrome.storage.local.set({ elementRules: rules }, () => {
          // Force update logic via store update (StorageService will handle it via onChanged,
          // but for immediate feedback we might want to update local state too or wait for onChanged)
          // Since we rely on onChanged in StorageService, we just wait.
          // BUT, we need to handle the focus logic immediately if possible.

          // Actually, StorageService's onChanged will update the store.
          // We can listen to store changes or just manually trigger logic if needed.
          // The original code manually updated `elementRules` and triggered logic.

          if (newStatus) {
            if (document.activeElement === this.contextMenuTarget) {
              this.activeInput = this.contextMenuTarget;
              // We need to wait for store to update?
              // Let's just force a re-check after a small delay or optimistically update?
              // For now, let's rely on the fact that we set storage, and onChanged will fire.
              // However, the original code had specific logic to focus immediately.

              // Let's manually trigger a "refresh" of the dropdown after a short timeout to allow storage to sync?
              // Or better, we can just call showOrUpdateDropdown() which reads from store.
              // But store needs to be updated first.

              // Let's assume StorageService handles the update fast enough or we can manually update store here for responsiveness.
              // But StorageService handles `elementRules` update.

              // To match original behavior exactly:
              // We can manually update the store's elementRules temporarily?
              // Or just wait for the callback.

              // Let's stick to the original logic flow:
              // 1. Update storage.
              // 2. Callback runs.
              // 3. Update local state.
              // 4. Trigger UI.

              // Since StorageService listens to onChanged, it will update the store.
              // We can subscribe to store changes? Or just wait a bit?
              // The original code updated `elementRules` variable inside the callback.

              // Let's just trigger the UI update. checkEnabledStatus reads from store.
              // So we need store to be updated.
              // Let's manually update store here for immediate effect,
              // knowing that onChanged will also update it (idempotent).
              const newRules = { ...store.state.elementRules };
              newRules[selector] = rules[host][selector];
              this.showOrUpdateDropdown();
              this.activeInput.addEventListener('keydown', this.handleKeyDownBound);
            }

            // Immediately update context menu state
            chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: newStatus });
          } else {
            if (this.activeInput === this.contextMenuTarget) {
              this.activeInput.removeEventListener('keydown', this.handleKeyDownBound);
              removeExistingDropdown();
              this.activeInput = null;
            }

            // Immediately update context menu state
            chrome.runtime.sendMessage({ command: 'update_context_menu', enabled: newStatus });
          }
        });
      });
    }
  }
}

export const inputController = new InputController();
