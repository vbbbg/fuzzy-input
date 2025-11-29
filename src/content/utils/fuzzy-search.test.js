import { describe, it, expect } from 'vitest';
import { fuzzySearch, highlightText } from './fuzzy-search';

describe('fuzzySearch', () => {
  const mockGroups = [
    {
      id: 'g1',
      name: 'Group 1',
      snippets: ['apple', 'banana', 'cherry'],
    },
    {
      id: 'g2',
      name: 'Group 2',
      snippets: ['date', 'elderberry'],
    },
  ];

  it('should return all groups if search term is empty', () => {
    const results = fuzzySearch('', mockGroups);
    expect(results).toEqual(mockGroups);
  });

  it('should return matching snippets', () => {
    const results = fuzzySearch('pp', mockGroups);
    expect(results).toHaveLength(1);
    expect(results[0].snippets).toEqual(['apple']);
  });

  it('should match fuzzy characters', () => {
    const results = fuzzySearch('bn', mockGroups);
    expect(results).toHaveLength(1);
    expect(results[0].snippets).toEqual(['banana']);
  });

  it('should be case insensitive', () => {
    const results = fuzzySearch('APPLE', mockGroups);
    expect(results).toHaveLength(1);
    expect(results[0].snippets).toEqual(['apple']);
  });

  it('should return empty array if no matches', () => {
    const results = fuzzySearch('xyz', mockGroups);
    expect(results).toHaveLength(0);
  });
});

describe('highlightText', () => {
  it('should return original text if search term is empty', () => {
    expect(highlightText('apple', '')).toBe('apple');
  });

  it('should highlight matching characters', () => {
    const result = highlightText('apple', 'pp');
    // Expecting: a<strong...>p</strong><strong...>p</strong>le
    expect(result).toContain('<strong style="background-color: yellow;">p</strong>');
  });

  it('should highlight fuzzy matches', () => {
    const result = highlightText('banana', 'bn');
    // b, n matched
    expect(result).toContain('<strong style="background-color: yellow;">b</strong>');
    expect(result).toContain('<strong style="background-color: yellow;">n</strong>');
  });
});
