import React from 'react';
import ReactDOM from 'react-dom/client';
import MemoryGame from './MemoryGame';
import './game.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

// Bez StrictMode — podwójne montowanie zrywałoby połączenie WebRTC.
ReactDOM.createRoot(rootElement).render(<MemoryGame />);
