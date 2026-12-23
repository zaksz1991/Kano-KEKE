/**
 * Phase 9 — accessibility toggles (contrast, color-blind assist, large UI)
 */
export function setupAccessibility() {
  const body = document.body;
  const panel = document.getElementById('a11y-panel');
  const toggle = document.getElementById('a11y-toggle');
  const KEY = 'kano_a11y_v1';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch (e) {
      return {};
    }
  }
  function save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  }

  const state = load();
  const apply = () => {
    body.classList.toggle('a11y-high-contrast', !!state.contrast);
    body.classList.toggle('a11y-colorblind', !!state.colorblind);
    body.classList.toggle('a11y-large-ui', !!state.large);
    const c = document.getElementById('a11y-contrast');
    const cb = document.getElementById('a11y-colorblind');
    const l = document.getElementById('a11y-large');
    if (c) c.checked = !!state.contrast;
    if (cb) cb.checked = !!state.colorblind;
    if (l) l.checked = !!state.large;
  };
  apply();

  toggle?.addEventListener('click', () => {
    const open = panel?.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.getElementById('a11y-contrast')?.addEventListener('change', (e) => {
    state.contrast = e.target.checked;
    save(state);
    apply();
  });
  document.getElementById('a11y-colorblind')?.addEventListener('change', (e) => {
    state.colorblind = e.target.checked;
    save(state);
    apply();
  });
  document.getElementById('a11y-large')?.addEventListener('change', (e) => {
    state.large = e.target.checked;
    save(state);
    apply();
  });

  // Keyboard: pause on P if not typing
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'P' || e.key === 'p') {
      try {
        document.getElementById('pause-btn')?.click();
      } catch (err) {}
    }
  });
}
