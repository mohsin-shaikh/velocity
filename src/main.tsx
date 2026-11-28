import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { queryClient } from './lib/queries';
import { router } from './router';
import './global.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Application root is missing.');
createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

// Attribution and its observers are outside the critical startup dependency graph.
if (import.meta.env.PROD) {
  const sampleRate = Number(import.meta.env.VITE_VITALS_SAMPLE_RATE ?? 0.1);
  if (Math.random() < sampleRate) {
    const start = () => void import('./lib/vitals').then(({ startVitals }) => startVitals());
    if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 3000 });
    else setTimeout(start, 1500);
  }
}
