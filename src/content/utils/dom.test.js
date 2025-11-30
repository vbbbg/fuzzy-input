import { describe, it, expect } from 'vitest';
import { generateSelector, getInputValue, setInputValue, isEditableElement } from './dom';

describe('DOM Utils', () => {
  describe('generateSelector', () => {
    it('should generate unique selector for element', () => {
      document.body.innerHTML = `
        <div id="container">
          <div class="item">Item 1</div>
          <div class="item">Item 2</div>
        </div>
      `;
      const item2 = document.querySelectorAll('.item')[1];
      const selector = generateSelector(item2);
      expect(document.querySelector(selector)).toBe(item2);
    });

    it('should generate selector for nested custom elements', () => {
      document.body.innerHTML = `
        <rich-textarea id="rte">
          <div class="ql-editor" contenteditable="true"></div>
        </rich-textarea>
      `;
      const element = document.querySelector('.ql-editor');
      const selector = generateSelector(element);
      // Expected: html > body > rich-textarea > div
      expect(selector).toContain('rich-textarea > div');
    });
  });

  describe('getInputValue', () => {
    it('should get value from input', () => {
      const input = document.createElement('input');
      input.value = 'test';
      expect(getInputValue(input)).toBe('test');
    });

    it('should get value from textarea', () => {
      const textarea = document.createElement('textarea');
      textarea.value = 'test';
      expect(getInputValue(textarea)).toBe('test');
    });

    it('should get text from contenteditable', () => {
      const div = document.createElement('div');
      div.contentEditable = 'true';
      div.textContent = 'test';
      // Mock isContentEditable for getInputValue check
      Object.defineProperty(div, 'isContentEditable', { value: true });
      expect(getInputValue(div)).toBe('test');
    });
  });

  describe('setInputValue', () => {
    it('should set value for input and trigger input event', () => {
      const input = document.createElement('input');
      let eventTriggered = false;
      input.addEventListener('input', () => {
        eventTriggered = true;
      });

      setInputValue(input, 'new value');

      expect(input.value).toBe('new value');
      expect(eventTriggered).toBe(true);
    });

    it('should set value for contenteditable', () => {
      const div = document.createElement('div');
      div.contentEditable = 'true';
      Object.defineProperty(div, 'isContentEditable', { value: true });
      // Mock execCommand since jsdom support is limited
      document.execCommand = () => false;

      setInputValue(div, 'new value');
      expect(div.textContent).toBe('new value');
    });
  });

  describe('isEditableElement', () => {
    it('should return true for input', () => {
      const input = document.createElement('input');
      expect(isEditableElement(input)).toBe(true);
    });

    it('should return true for textarea', () => {
      const textarea = document.createElement('textarea');
      expect(isEditableElement(textarea)).toBe(true);
    });

    it('should return true for contenteditable', () => {
      const div = document.createElement('div');
      Object.defineProperty(div, 'isContentEditable', { value: true });
      expect(isEditableElement(div)).toBe(true);
    });

    it('should return false for other elements', () => {
      const div = document.createElement('div');
      expect(isEditableElement(div)).toBe(false);
    });
  });
});
