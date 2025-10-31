import './style.css';
import { bootstrapScene } from './scene/bootstrap.js';

const app = document.querySelector('#app');

if (!app) {
  throw new Error('Root element #app not found.');
}

app.innerHTML = '';

const canvas = document.createElement('canvas');
canvas.className = 'app-canvas';
app.appendChild(canvas);

const status = document.createElement('div');
status.className = 'status-overlay status-overlay--visible';
status.textContent = 'Loading Earth texture...';
app.appendChild(status);

let disposer;

bootstrapScene({
  canvas,
  onReady: () => {
    status.textContent = 'Scene ready — controls: A/D or ← →';
    status.classList.add('status-overlay--success');
    window.setTimeout(() => {
      status.classList.add('status-overlay--hidden');
      window.setTimeout(() => {
        status.remove();
      }, 400);
    }, 1200);
  },
})
  .then((instance) => {
    disposer = instance;
  })
  .catch((error) => {
    console.error('Failed to initialize scene', error);
    status.textContent = 'Failed to initialize scene';
    status.classList.add('status-overlay--error');
  });

window.addEventListener('beforeunload', () => {
  disposer?.dispose();
});
