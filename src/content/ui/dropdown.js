import { highlightText } from '../utils/fuzzy-search';

const rightArrow = `<img src="${chrome.runtime.getURL('images/right-arrow.png')}" alt="right arrow key" class="guide-icon keyboard-arrow" />`;

/**
 * Removes the dropdown element from the DOM if it exists.
 */
export const removeExistingDropdown = () => {
  const existingDropdown = document.getElementById('fuzzy-input-dropdown');
  if (existingDropdown) {
    existingDropdown.remove();
  }
};

/**
 * Creates the main div element for the dropdown and applies base styles.
 * @returns {HTMLDivElement} The styled dropdown container.
 */
export const createDropdownElement = () => {
  const dropdown = document.createElement('div');
  dropdown.id = 'fuzzy-input-dropdown';

  const hint = document.createElement('div');
  hint.className = 'dropdown-hint';
  hint.textContent = chrome.i18n.getMessage('dropdownHint');
  dropdown.appendChild(hint);

  return dropdown;
};

/**
 * Calculates the best position and dimensions for the dropdown.
 * @param {HTMLElement} input The input element to position against.
 * @returns {{top: number, left: number, width: number}}
 */
export const calculateDropdownPosition = (input) => {
  const rect = input.getBoundingClientRect();
  const spaceTop = rect.top;
  const spaceBottom = window.innerHeight - rect.bottom;
  const spaceLeft = rect.left;
  const spaceRight = window.innerWidth - rect.right;

  const quadrants = {
    topLeft: { x: spaceLeft, y: spaceTop },
    topRight: { x: spaceRight, y: spaceTop },
    bottomLeft: { x: spaceLeft, y: spaceBottom },
    bottomRight: { x: spaceRight, y: spaceBottom },
  };

  let bestQuadrant = 'bottomRight';
  let maxArea = 0;

  for (const quadrant in quadrants) {
    const area = quadrants[quadrant].x * quadrants[quadrant].y;
    if (area > maxArea) {
      maxArea = area;
      bestQuadrant = quadrant;
    }
  }

  const dropdownWidth = Math.max(100, Math.min(quadrants[bestQuadrant].x - 20, 300));
  let top = 0;
  let left = 0;

  if (bestQuadrant === 'bottomRight') {
    top = window.scrollY + rect.bottom;
    left = window.scrollX + rect.right;
  } else if (bestQuadrant === 'bottomLeft') {
    top = window.scrollY + rect.bottom;
    left = window.scrollX + rect.left - dropdownWidth;
  } else if (bestQuadrant === 'topRight') {
    top = window.scrollY + rect.top - 300; // 300 is max-height
    left = window.scrollX + rect.right;
  } else if (bestQuadrant === 'topLeft') {
    top = window.scrollY + rect.top - 300; // 300 is max-height
    left = window.scrollX + rect.left - dropdownWidth;
  }

  return { top, left, width: dropdownWidth };
};

/**
 * Populates the dropdown container with a list of items.
 * @param {HTMLDivElement} dropdown The dropdown container element.
 * @param {Array<{id: string, name: string, snippets: string[]}>} groups The array of groups to display.
 * @param {string} searchTerm The term to highlight.
 * @param {(item: string) => void} onSelect Callback function when an item is selected.
 * @returns {boolean} True if content was added, false otherwise.
 */
export const populateDropdownList = (dropdown, groups, searchTerm, onSelect) => {
  if (groups.length === 0) {
    return false;
  }

  const list = document.createElement('ul');

  groups.forEach((group) => {
    // Create group header
    const header = document.createElement('li');
    header.className = 'group-header';
    header.textContent = group.name;
    list.appendChild(header);

    // Create snippet items
    group.snippets.forEach((item) => {
      const listItem = document.createElement('li');
      listItem.className = 'dropdown-item';
      listItem.title = item;
      listItem.innerHTML = `
            <span>${highlightText(item, searchTerm)}</span>
            <span class="selection-hint">${rightArrow}</span>
        `;

      // Handle mouse selection
      listItem.addEventListener('mousedown', (e) => {
        // Prevent the input from losing focus immediately, which would trigger blur and close the dropdown
        e.preventDefault();
        onSelect(item);
      });

      list.appendChild(listItem);
    });
  });

  dropdown.appendChild(list);
  return true;
};

/**
 * Modifies a dropdown to show a guide for new users.
 * @param {HTMLDivElement} dropdown The dropdown container element.
 */
export const populateDropdownWithEmptyState = (dropdown) => {
  dropdown.querySelector('.dropdown-hint').textContent = chrome.i18n.getMessage('guideDropdownHint');

  const list = document.createElement('ul');
  const emptyItem = document.createElement('li');
  emptyItem.textContent = chrome.i18n.getMessage('guideDropdownEmptyText');
  // Add a class for special styling, which can be done later
  emptyItem.className = 'dropdown-empty-item';
  list.appendChild(emptyItem);

  dropdown.appendChild(list);
};

/**
 * Applies the 'selected' style to an item in a list.
 * @param {HTMLCollectionOf<HTMLLIElement>} items The collection of li elements.
 * @param {number} selectedIndex The index of the item to highlight.
 */
export const updateSelectedStyle = (items, selectedIndex) => {
  for (let i = 0; i < items.length; i++) {
    if (i === selectedIndex) {
      items[i].classList.add('selected');
    } else {
      items[i].classList.remove('selected');
    }
  }
};

/**
 * Scrolls a list to ensure the given element is in view.
 * @param {HTMLElement} element The element to scroll to.
 */
export const scrollIntoView = (element) => {
  if (element) {
    element.scrollIntoView({ block: 'nearest' });
  }
};

/**
 * Calculates the new selection index based on keyboard input. This is a pure function.
 * @param {string} key The key that was pressed ('ArrowDown', 'ArrowUp').
 * @param {number} currentIndex The current selected index.
 * @param {HTMLCollectionOf<HTMLLIElement>} items The collection of li elements.
 * @returns {number} The new selected index.
 */
export const calculateNewIndex = (key, currentIndex, items) => {
  const numItems = items.length;
  if (numItems === 0) {
    return -1;
  }

  let newIndex = currentIndex;
  // Loop to find the next selectable item (not a header)
  // We loop at most numItems times to prevent infinite loops
  for (let i = 0; i < numItems; i++) {
    if (key === 'ArrowDown') {
      newIndex = (newIndex + 1) % numItems;
    } else if (key === 'ArrowUp') {
      newIndex = (newIndex - 1 + numItems) % numItems;
    }

    if (!items[newIndex].classList.contains('group-header')) {
      return newIndex;
    }
  }

  return currentIndex;
};
