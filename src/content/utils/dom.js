/**
 * Generates a unique CSS selector for an element.
 */
export function generateSelector(element) {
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
export function getInputValue(element) {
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
export function setInputValue(element, value) {
  if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
    element.value = value;
    const event = new Event('input', { bubbles: true });
    element.dispatchEvent(event);
  } else if (element.isContentEditable) {
    // Try to use execCommand for better compatibility with editors like ProseMirror
    element.focus();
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
 * Checks if an element is an input, textarea, or contenteditable.
 */
export function isEditableElement(element) {
  return element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable;
}
