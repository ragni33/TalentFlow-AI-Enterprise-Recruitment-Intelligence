/** Entry for embedding in a page that already provides React 18 as window.React. */
import tokens from './styles/tokens.css?inline';
import styles from './styles/app.css?inline';
import App from './App.jsx';
if (typeof document !== 'undefined' && !document.getElementById('talentflow-css')) {
  const el = document.createElement('style'); el.id = 'talentflow-css'; el.textContent = tokens + styles; document.head.appendChild(el);
}
export { App };
