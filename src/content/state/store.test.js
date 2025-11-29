import { describe, it, expect, beforeEach, vi } from 'vitest';
import { store } from './store';

describe('Store', () => {
  beforeEach(() => {
    // Reset store state if possible, or just test behavior
    // Since store is a singleton exported instance, we might need to be careful.
    // Ideally, we should export the class too for testing.
    // For now, let's just update it to a known state.
    store.update({
      allGroups: [],
      datalist: [],
      elementRules: {},
      isEnabled: false,
    });
  });

  it('should initialize with default state', () => {
    expect(store.get('isEnabled')).toBe(false);
    expect(store.get('allGroups')).toEqual([]);
  });

  it('should update state', () => {
    store.set('isEnabled', true);
    expect(store.get('isEnabled')).toBe(true);
  });

  it('should batch update state', () => {
    store.update({ isEnabled: true, datalist: ['a'] });
    expect(store.get('isEnabled')).toBe(true);
    expect(store.get('datalist')).toEqual(['a']);
  });

  it('should notify listeners', () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.set('isEnabled', true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ isEnabled: true }));

    unsubscribe();
    store.set('isEnabled', false);
    expect(listener).toHaveBeenCalledTimes(1); // Should not be called again
  });
});
