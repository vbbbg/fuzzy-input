// ==================
// State Management
// ==================
let datalist = [];
let activeInput = null;
let selectedIndex = -1;

// ==================
// Data Fetching
// ==================
chrome.storage.local.get('snippets', ({snippets}) => {
    if (snippets) {
        datalist = snippets;
    }
});

chrome.storage.onChanged.addListener((changes) => {
    if (changes.snippets) {
        datalist = changes.snippets.newValue;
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

    const searchTerm = activeInput.value;

    removeExistingDropdown();
    const dropdown = createDropdownElement();

    const filteredList = fuzzySearch(searchTerm, datalist);

    const hasContent = populateDropdownList(dropdown, filteredList, searchTerm);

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

    const items = dropdown.getElementsByTagName('li');
    if (items.length === 0) return;

    const key = e.key;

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
            activeInput.value = items[selectedIndex].textContent;

            const event = new Event('input', {bubbles: true});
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

document.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        activeInput = e.target;
        showOrUpdateDropdown();
        activeInput.addEventListener('keydown', handleKeyDown);
    }
});

document.addEventListener('focusout', (e) => {
    if (e.target === activeInput) {
        if (activeInput) {
            activeInput.removeEventListener('keydown', handleKeyDown);
        }

        removeExistingDropdown();
        
        activeInput = null;
    }
});

document.addEventListener('input', (e) => {
    if (e.target === activeInput) {
        showOrUpdateDropdown();
    }
});