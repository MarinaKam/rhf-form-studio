import { createRoot } from 'react-dom/client';
import { App } from '@playground/app/App';
import { readProfile } from '@playground/features/playground/routes/profileRoutes';
import '@playground/app/style.css';

const mountStart = performance.now();
performance.mark('studio-mount-start');
createRoot(document.getElementById('root')!).render(
  <App profile={readProfile(location.search)} mountStart={mountStart} />,
);
