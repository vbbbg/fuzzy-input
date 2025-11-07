
const addSnippetForm = document.getElementById('add-snippet-form');
const snippetInput = document.getElementById('snippet-input');
const snippetList = document.getElementById('snippet-list');


const renderSnippets = () => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    snippetList.innerHTML = '';
    if (snippets) {
      snippets.forEach((snippet, index) => {
        const li = document.createElement('li');
        li.textContent = snippet;
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'X';
        deleteButton.addEventListener('click', () => {
          deleteSnippet(index);
        });
        li.appendChild(deleteButton);
        snippetList.appendChild(li);
      });
    }
  });
};

const addSnippet = (snippet) => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    const newSnippets = snippets ? [...snippets] : [];
    if (!newSnippets.includes(snippet)) {
      newSnippets.push(snippet);
      chrome.storage.local.set({ snippets: newSnippets }, () => {
        renderSnippets();
      });
    }
  });
};

const deleteSnippet = (index) => {
  chrome.storage.local.get('snippets', ({ snippets }) => {
    const newSnippets = snippets.filter((_, i) => i !== index);
    chrome.storage.local.set({ snippets: newSnippets }, () => {
      renderSnippets();
    });
  });
};

addSnippetForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const newSnippet = snippetInput.value.trim();
  if (newSnippet) {
    addSnippet(newSnippet);
    snippetInput.value = '';
  }
});



renderSnippets();

