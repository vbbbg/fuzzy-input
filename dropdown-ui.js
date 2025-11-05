/**
 * Removes the dropdown element from the DOM if it exists.
 */
const removeExistingDropdown = () => {
    const existingDropdown = document.getElementById('fuzzy-input-dropdown');
    if (existingDropdown) {
        existingDropdown.remove();
    }
};

/**
 * Creates the main div element for the dropdown and applies base styles.
 * @returns {HTMLDivElement} The styled dropdown container.
 */
const createDropdownElement = () => {
    const dropdown = document.createElement('div');
    dropdown.id = 'fuzzy-input-dropdown';
    dropdown.style.position = 'absolute';
    dropdown.style.border = '1px solid #e2e8f0';
    dropdown.style.background = '#fff';
    dropdown.style.zIndex = '10000';
    dropdown.style.borderRadius = '0.25rem';
    dropdown.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
    dropdown.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"';
    dropdown.style.color = '#2d3748';
    dropdown.style.fontSize = '0.875rem';
    dropdown.style.maxHeight = '300px';
    dropdown.style.overflowY = 'auto';
    return dropdown;
};

/**
 * Calculates the best position and dimensions for the dropdown.
 * @param {HTMLElement} input The input element to position against.
 * @returns {{top: number, left: number, width: number}}
 */
const calculateDropdownPosition = (input) => {
    const rect = input.getBoundingClientRect();
    const spaceTop = rect.top;
    const spaceBottom = window.innerHeight - rect.bottom;
    const spaceLeft = rect.left;
    const spaceRight = window.innerWidth - rect.right;

    const quadrants = {
        topLeft: {x: spaceLeft, y: spaceTop},
        topRight: {x: spaceRight, y: spaceTop},
        bottomLeft: {x: spaceLeft, y: spaceBottom},
        bottomRight: {x: spaceRight, y: spaceBottom},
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
 * @param {string[]} items The array of string items to display.
 * @param {string} searchTerm The term to highlight.
 * @returns {boolean} True if content was added, false otherwise.
 */
const populateDropdownList = (dropdown, items, searchTerm) => {
    if (items.length === 0) {
        return false;
    }

    const list = document.createElement('ul');
    list.style.listStyle = 'none';
    list.style.margin = '0';
    list.style.padding = '0.5rem';

    items.forEach(item => {
        const listItem = document.createElement('li');
        listItem.style.padding = '0.75rem 1rem';
        listItem.style.cursor = 'pointer';
        listItem.style.borderRadius = '0.25rem';
        listItem.innerHTML = highlightText(item, searchTerm);
        
        listItem.addEventListener('mouseover', () => {
            listItem.style.background = '#edf2f7';
        });
        listItem.addEventListener('mouseout', () => {
            listItem.style.background = '#fff';
        });
        
        list.appendChild(listItem);
    });

    dropdown.appendChild(list);
    return true;
};

/**
 * Applies the 'selected' style to an item in a list.
 * @param {HTMLCollectionOf<HTMLLIElement>} items The collection of li elements.
 * @param {number} selectedIndex The index of the item to highlight.
 */
const updateSelectedStyle = (items, selectedIndex) => {
    for (let i = 0; i < items.length; i++) {
        if (i === selectedIndex) {
            items[i].style.background = '#edf2f7';
        } else {
            items[i].style.background = '#fff';
        }
    }
};

/**
 * Scrolls a list to ensure the given element is in view.
 * @param {HTMLElement} element The element to scroll to.
 */
const scrollIntoView = (element) => {
    if (element) {
        element.scrollIntoView({block: 'nearest'});
    }
};

/**
 * Calculates the new selection index based on keyboard input. This is a pure function.
 * @param {string} key The key that was pressed ('ArrowDown', 'ArrowUp').
 * @param {number} currentIndex The current selected index.
 * @param {number} numItems The total number of items in the list.
 * @returns {number} The new selected index.
 */
const calculateNewIndex = (key, currentIndex, numItems) => {
    if (numItems === 0) {
        return -1;
    }
    if (key === 'ArrowDown') {
        return (currentIndex + 1) % numItems;
    } else if (key === 'ArrowUp') {
        return (currentIndex - 1 + numItems) % numItems;
    }
    return currentIndex;
};
