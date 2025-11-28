/**
 * Performs a simple fuzzy search to find items in a data array that contain the characters of the search term in order.
 * @param {string} searchTerm The string to search for.
 * @param {Array<{id: string, name: string, snippets: string[]}>} groups An array of groups to search within.
 * @returns {Array<{id: string, name: string, snippets: string[]}>} An array of groups with matching snippets.
 */
export const fuzzySearch = (searchTerm, groups) => {
  if (!searchTerm) {
    return groups;
  }

  const results = [];
  const lowerSearchTerm = searchTerm.toLowerCase();

  groups.forEach((group) => {
    const matchingSnippets = [];
    group.snippets.forEach((item) => {
      const lowerItem = item.toLowerCase();
      let searchIndex = 0;

      // Iterate through the item to see if it contains the search term's characters in order
      for (let i = 0; i < lowerItem.length; i++) {
        if (searchIndex < lowerSearchTerm.length && lowerItem[i] === lowerSearchTerm[searchIndex]) {
          searchIndex++;
        }
      }

      // If all characters of the search term were found in order, it's a match
      if (searchIndex === lowerSearchTerm.length) {
        matchingSnippets.push(item);
      }
    });

    if (matchingSnippets.length > 0) {
      results.push({ ...group, snippets: matchingSnippets });
    }
  });

  return results;
};

/**
 * Highlights the characters of a search term within a text string by wrapping them in <strong> tags.
 * @param {string} text The original text.
 * @param {string} searchTerm The search term to highlight within the text.
 * @returns {string} An HTML string with the matching characters highlighted.
 */
export const highlightText = (text, searchTerm) => {
  if (!searchTerm) {
    return text;
  }

  const lowerText = text.toLowerCase();
  const lowerSearchTerm = searchTerm.toLowerCase();
  let result = '';
  let searchIndex = 0;

  for (let i = 0; i < text.length; i++) {
    if (searchIndex < lowerSearchTerm.length && lowerText[i] === lowerSearchTerm[searchIndex]) {
      result += `<strong style="background-color: yellow;">${text[i]}</strong>`;
      searchIndex++;
    } else {
      result += text[i];
    }
  }

  return result;
};
