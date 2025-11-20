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
        <div className="container mx-auto">
            <h1>Fuzzy Input</h1>
            <form id="add-snippet-form" onSubmit={handleAddSnippet} className="flex mb-4 gap-2">
                <input
                    type="text"
                    id="snippet-input"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={placeholder}
                    required
                    autoFocus
                    className="flex-grow bg-gray-800 border border-gray-600 rounded-lg p-2 text-base text-gray-200 focus:outline-none focus:border-blue-400 transition-colors duration-200"
                />
                <button type="submit" className="bg-blue-600 text-white border-none rounded-lg px-4 py-2 cursor-pointer font-semibold transition-colors duration-200 hover:bg-blue-700">{addButtonText}</button>
            </form>
            <ul id="snippet-list" className="list-none p-2 mb-4 bg-gray-800 rounded-lg">
                {snippets.map((snippet, index) => (
                    <li key={index} className="flex justify-between items-center p-3 text-sm bg-gray-700 rounded-md mb-2 last:mb-0 last:border-b-0">
                        {snippet}
                        <button onClick={() => handleDeleteSnippet(index)} className="bg-transparent border-none cursor-pointer text-red-600 font-semibold text-sm transition-colors duration-200 hover:text-red-400">X</button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default App;
