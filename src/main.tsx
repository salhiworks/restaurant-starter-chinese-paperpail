/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted OFL families. Dela Gothic One, fat and wide, prints the numbers and the headings; Sofia Sans
// Extra Condensed prints everything that is read; hant.css holds the menu's Chinese characters.
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/dela-gothic-one/latin-ext-400.css';
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import './fonts/hant.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
