// Randy (engineering) owns this file: it starts the app in src/app/.
import './styles/index.css';
import { startRouter } from './app/router.js';
import { initDrawer } from './app/drawer.js';
import { announce } from './app/announce.js';
import { createRoutes } from './app/routes.js';

const root = document.getElementById('app');
// The home hero is written once, in index.html, so it paints before any script runs. Keep it for later visits.
const hero = root.querySelector('[data-static-home]');
const drawer = initDrawer();

startRouter({ root, resolve: createRoutes({ hero, drawer }), announce });

// QA only: `VITE_SELFTEST=1 vite build` adds the interaction suite; a normal build drops this line and its chunk.
if (import.meta.env.VITE_SELFTEST && location.pathname === '/product/dimpsy') import('./app/selftest.js');
