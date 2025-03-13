import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  // Use the API key from environment variables only
  const apiKey = process.env.REACT_APP_API_KEY || '';
  
  // OpenAI API endpoint
  const OPENAI_API_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

  // Remix options with corresponding prompts for OpenAI
  const remixOptions = [
    { 
      id: 'summarize', 
      label: 'Summarize',
      prompt: 'Summarize the following text concisely:'
    },
    { 
      id: 'simplify', 
      label: 'Simplify',
      prompt: 'Simplify the following text to make it easier to understand:'
    },
    { 
      id: 'remix', 
      label: 'Remix',
      prompt: 'Creatively remix the following text with a unique style and perspective:'
    }
  ];

  const handleRemix = async (remixType) => {
    if (!inputText.trim()) {
      setError('Please enter some text to remix');
      return;
    }

    if (!apiKey.trim()) {
      setError('API key is missing. Please check your environment variables.');
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      // Find the selected remix option
      const selectedOption = remixOptions.find(option => option.id === remixType);
      
      // Create the OpenAI API request
      const response = await axios.post(OPENAI_API_ENDPOINT, {
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are a helpful assistant that ${remixType}s text.`
          },
          {
            role: "user",
            content: `${selectedOption.prompt}\n\n${inputText}`
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      // Extract the response text from OpenAI's response format
      const remixedText = response.data.choices[0].message.content;
      setOutputText(remixedText);
    } catch (err) {
      console.error('Error remixing content:', err);
      
      if (err.response && err.response.status === 401) {
        setError('Invalid API key. Please check your OpenAI API key in the .env file.');
      } else {
        setError('Failed to remix content. Please try again. ' + (err.response?.data?.error?.message || ''));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>Content Remixer</h1>
        <p>Paste your text and choose a remix option</p>
      </header>

      <main>
        <div className="input-section">
          <textarea
            placeholder="Paste your text here..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={8}
          />
        </div>

        <div className="remix-options">
          {remixOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => handleRemix(option.id)}
              disabled={isLoading}
            >
              {option.label}
            </button>
          ))}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="output-section">
          <h2>Remixed Content</h2>
          {isLoading ? (
            <div className="loading">Remixing your content...</div>
          ) : (
            <div className="output-box">
              {outputText || 'Your remixed content will appear here'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App; 