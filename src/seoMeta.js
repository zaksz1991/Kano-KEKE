/**
 * Optional runtime SEO helpers (canonical already static in index.html)
 */
export function applyDocumentMeta({ title, description } = {}) {
  if (title) document.title = title;
  if (description) {
    let m = document.querySelector('meta[name="description"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute('name', 'description');
      document.head.appendChild(m);
    }
    m.setAttribute('content', description);
  }
}
