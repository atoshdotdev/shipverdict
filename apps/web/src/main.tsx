import { createRoot } from 'react-dom/client';
import { AppProviders } from './AppProviders';

const rootElement = document.getElementById('root')!;
if (!rootElement.innerHTML) {
  createRoot(rootElement).render(<AppProviders />);
}
