import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts';
import './styles/tokens.css';
import './index.css';
import App from './App';
import { initAudioUnlock } from './utils/sound';
import { initTts } from './utils/tts';

initAudioUnlock();
initTts();

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
