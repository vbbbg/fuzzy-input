# Changelog

## [1.0.2] - 2025-11-19

### Features

- **Mouse Interaction**: Added support for selecting dropdown items with a mouse click.
- **UI Enhancements**:
    - Added text truncation with ellipsis for long items to prevent layout overflow.
    - Implemented auto-expansion of long text on hover or selection.
    - Added native tooltips (`title` attribute) to show full text on hover.

### Fixes
- **Security**: Fixed a potential XSS vulnerability by safely creating DOM elements instead of using `innerHTML` for user content.
- **Input Filtering**: The plugin now correctly ignores sensitive or irrelevant input types (e.g., `password`, `hidden`, `file`, `button`).

### Changes
- Refactored `highlightText` to return structured data for safer rendering.
