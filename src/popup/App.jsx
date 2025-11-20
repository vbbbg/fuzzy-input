import React, { useState, useEffect } from 'react';

function App() {
    const [snippets, setSnippets] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [placeholder, setPlaceholder] = useState('Enter snippet...');
    const [addButtonText, setAddButtonText] = useState('Add');

    useEffect(() => {
        // Load snippets
        chrome.storage.local.get('snippets', ({ snippets }) => {
            if (snippets) {
                setSnippets(snippets);
            }
        });

        // Localization
        setPlaceholder(chrome.i18n.getMessage('snippetInputPlaceholder') || 'Enter snippet...');
        setAddButtonText(chrome.i18n.getMessage('addButtonText') || 'Add');
    }, []);

    const handleAddSnippet = (e) => {
        e.preventDefault();
        const newSnippet = inputValue.trim();
        if (newSnippet && !snippets.includes(newSnippet)) {
            const newSnippets = [...snippets, newSnippet];
            setSnippets(newSnippets);
            chrome.storage.local.set({ snippets: newSnippets });
            setInputValue('');
        }
    };

    const handleDeleteSnippet = (index) => {
        const newSnippets = snippets.filter((_, i) => i !== index);
        setSnippets(newSnippets);
        chrome.storage.local.set({ snippets: newSnippets });
    };

    return (
        <div className="container">
            <h1>Fuzzy Input</h1>
            <form id="add-snippet-form" onSubmit={handleAddSnippet}>
                <input
                    type="text"
                    id="snippet-input"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={placeholder}
                    required
                    autoFocus
                />
                <button type="submit">{addButtonText}</button>
            </form>
            <ul id="snippet-list">
                {snippets.map((snippet, index) => (
                    <li key={index}>
                        {snippet}
                        <button onClick={() => handleDeleteSnippet(index)}>X</button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default App;
