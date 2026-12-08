import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './App';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter: o GitHub Pages não reescreve rotas para index.html. */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
