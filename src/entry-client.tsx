import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App';
import './page.css';

// The page arrives already rendered; React attaches the slider, menu and forms to it.
hydrateRoot(document.getElementById('root')!, <StrictMode><App /></StrictMode>);
