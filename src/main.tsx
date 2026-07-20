import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/newsreader';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {App} from './App';
import {einerFehltTheme} from './theme/einer-fehlt';
import './theme/einer-fehlt.theme.css';
import {registerSW} from 'virtual:pwa-register';
import './styles.css';

registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={einerFehltTheme} mode="light">
      <App />
    </Theme>
  </StrictMode>,
);
