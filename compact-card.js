/**
 * compact-card — thin Lovelace wrapper card.
 *
 * Renders a child card and injects CSS into the child's own shadow root
 * (`deep_css`), so rules like `:host { ... }` are appended AFTER the
 * child's built-in styles and win the cascade. Also supports `css` for
 * the wrapper's own shadow root.
 *
 * Config:
 *   type: custom:compact-card
 *   card: <any card config>
 *   deep_css: |
 *     :host { --some-var: 1px; }     <- injected into child's shadowRoot
 *   css: |                            <- wrapper-level shadow (optional)
 *     :host { font-size: 0.9em; }
 */
class CompactCard extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._card = null;
    this._config = null;
    this.attachShadow({ mode: 'open' });
  }

  setConfig(config) {
    this._config = config || {};
    this.shadowRoot.innerHTML = '';
    if (!config.card) {
      const err = document.createElement('div');
      err.textContent = 'compact-card: no card config';
      this.shadowRoot.append(err);
      return;
    }
    // loadCardHelpers() returns a Promise in current HA versions
    const p = typeof window.loadCardHelpers === 'function'
      ? window.loadCardHelpers()
      : null;
    Promise.resolve(p)
      .then((helpers) => {
        this._helpers = helpers;
        this._card = helpers.createCardElement(config.card);
        if (this._hass) this._card.hass = this._hass;
        this.render();
        this._injectDeep();
      })
      .catch((e) => {
        const err = document.createElement('div');
        err.textContent = 'compact-card: ' + String(e).slice(0, 120);
        this.shadowRoot.append(err);
      });
  }

  set hass(hass) {
    this._hass = hass;
    if (this._card) this._card.hass = hass;
  }

  getCardSize() {
    if (this._card && this._card.getCardSize) return this._card.getCardSize();
    return 4;
  }

  connectedCallback() {
    this.render();
    this._injectDeep();
  }

  render() {
    if (!this._card || !this._config) return;
    const sr = this.shadowRoot;
    if (!sr.querySelector(':scope > .compact-wrap-style')) {
      if (this._config.css) {
        const s = document.createElement('style');
        s.className = 'compact-wrap-style';
        s.textContent = this._config.css;
        sr.appendChild(s);
      }
      sr.appendChild(this._card);
    }
    this._injectDeep();
  }

  _injectDeep() {
    if (!this._config || !this._config.deep_css) return;
    const tries = [0, 200, 1000, 3000];
    tries.forEach((t) => setTimeout(() => this._appendDeep(), t));
  }

  _appendDeep() {
    if (!this._config || !this._config.deep_css) return;
    const roots = [];
    if (this._card && this._card.shadowRoot) {
      roots.push(this._card.shadowRoot);
      // one level deeper (child of child), e.g. wrapper cards
      const inner = this._card.shadowRoot.querySelector(
        '[class*="card"], [class*="container"]'
      );
      if (inner && inner.shadowRoot) roots.push(inner.shadowRoot);
    }
    for (const root of roots) {
      if (!root.querySelector('style.compact-deep')) {
        const s = document.createElement('style');
        s.className = 'compact-deep';
        s.textContent = this._config.deep_css;
        root.appendChild(s);
      }
    }
  }
}

customElements.define('compact-card', CompactCard);
