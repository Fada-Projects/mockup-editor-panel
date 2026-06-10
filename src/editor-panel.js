(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof define === 'function' && define.amd) define(() => api);
  root.MockupEditorPanel = api;
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const DEFAULT_POSITION = { x: 24, y: 96 };
  const DEFAULT_THEME = {
    mode: 'light',
    '--color-primary': '#0f172a',
    '--color-accent': '#ef4444',
    '--color-bg': '#f4f7fb',
    '--color-surface': '#ffffff',
    '--color-text': '#0f172a',
    '--color-muted': '#64748b',
    '--font-sans': "'Inter', system-ui, sans-serif",
    '--radius': '20px',
    '--space': '16px',
    '--shadow-blur': '18',
  };

  function parseJSON(value, fallback) {
    try { return JSON.parse(value); } catch { return fallback; }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function readPosition(storageKey) {
    try {
      const saved = parseJSON(localStorage.getItem(storageKey) || 'null', null);
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return saved;
    } catch {
      // noop
    }
    return { ...DEFAULT_POSITION };
  }

  function writePosition(storageKey, position) {
    try { localStorage.setItem(storageKey, JSON.stringify(position)); } catch { /* noop */ }
  }

  function clampPosition(position, drawer) {
    if (!drawer) return position;
    const bounds = drawer.getBoundingClientRect();
    const maxX = Math.max(12, window.innerWidth - bounds.width - 12);
    const maxY = Math.max(12, window.innerHeight - bounds.height - 12);
    return {
      x: Math.min(Math.max(12, position.x), maxX),
      y: Math.min(Math.max(12, position.y), maxY),
    };
  }

  function normalizeTheme(theme) {
    return { ...DEFAULT_THEME, ...(theme || {}) };
  }

  function colorField(token, label, fallback) {
    return `
      <label class="mockup-editor-panel__color-field">
        <span>${label}</span>
        <div class="mockup-editor-panel__meta">
          <code data-editor-color-value="${token}">${fallback}</code>
        </div>
        <input type="color" value="${fallback}" data-editor-token="${token}" />
      </label>
    `;
  }

  function mount(options = {}) {
    const config = {
      root: document.body,
      storageKey: 'mockup-editor-panel-position',
      theme: DEFAULT_THEME,
      defaultTheme: DEFAULT_THEME,
      triggerLabel: 'Editor visual',
      title: 'Personalizá la interfaz',
      onThemeChange: () => {},
      onSave: () => {},
      onReset: () => {},
      ...options,
    };

    const state = {
      theme: normalizeTheme(config.theme),
      position: readPosition(config.storageKey),
      open: false,
      dragging: false,
      dragOffset: { x: 0, y: 0 },
    };

    const rootEl = config.root || document.body;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <button class="mockup-editor-panel__trigger" type="button" data-editor-action="toggle">${escapeHtml(config.triggerLabel)}</button>
      <aside class="mockup-editor-panel" aria-hidden="true" role="dialog" aria-label="${escapeHtml(config.title)}" data-editor-panel>
        <div class="mockup-editor-panel__header">
          <button class="mockup-editor-panel__handle" type="button" data-editor-drag-handle aria-label="Arrastrar panel del editor">
            <span class="mockup-editor-panel__handle-icon" aria-hidden="true"></span>
            <span>Arrastrar</span>
          </button>
          <button class="mockup-editor-panel__close" type="button" data-editor-action="close" aria-label="Cerrar editor">✕</button>
        </div>
        <div class="mockup-editor-panel__body">
          <div class="mockup-editor-panel__title">
            <p class="mockup-editor-panel__eyebrow">Editor visual</p>
            <h2>${escapeHtml(config.title)}</h2>
          </div>
          <label class="mockup-editor-panel__field">
            <span>Modo</span>
            <select data-editor-theme-switch>
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
            </select>
          </label>
          <div class="mockup-editor-panel__palette-grid">
            ${colorField('--color-primary', 'Color principal', '#0f172a')}
            ${colorField('--color-accent', 'Color acento', '#ef4444')}
            ${colorField('--color-bg', 'Fondo', '#f4f7fb')}
            ${colorField('--color-surface', 'Superficie', '#ffffff')}
            ${colorField('--color-text', 'Texto', '#0f172a')}
            ${colorField('--color-muted', 'Texto tenue', '#64748b')}
          </div>
          <label class="mockup-editor-panel__field">
            <span>Tipografía</span>
            <select data-editor-token="--font-sans">
              <option value="'Inter', system-ui, sans-serif">Inter</option>
              <option value="ui-sans-serif, system-ui, sans-serif">System</option>
              <option value="'Segoe UI', sans-serif">Segoe UI</option>
            </select>
          </label>
          <label class="mockup-editor-panel__field"><span>Radio</span><input type="range" min="10" max="28" value="20" data-editor-token="--radius" /></label>
          <label class="mockup-editor-panel__field"><span>Espaciado</span><input type="range" min="12" max="24" value="16" data-editor-token="--space" /></label>
          <label class="mockup-editor-panel__field"><span>Sombra</span><input type="range" min="0" max="30" value="18" data-editor-token="--shadow-blur" /></label>
          <div class="mockup-editor-panel__actions">
            <button class="mockup-editor-panel__button mockup-editor-panel__button--primary" type="button" data-editor-action="save">Guardar</button>
            <button class="mockup-editor-panel__button" type="button" data-editor-action="reset">Restaurar</button>
          </div>
        </div>
      </aside>
    `;

    rootEl.appendChild(wrapper);

    const panel = wrapper.querySelector('[data-editor-panel]');
    const themeSwitch = wrapper.querySelector('[data-editor-theme-switch]');

    function currentTheme() {
      return { ...state.theme };
    }

    function applyPosition(position) {
      if (!panel) return;
      panel.style.left = `${position.x}px`;
      panel.style.top = `${position.y}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    }

    function syncInputs(theme) {
      if (themeSwitch) themeSwitch.value = theme.mode || 'light';
      wrapper.querySelectorAll('[data-editor-token]').forEach((input) => {
        const token = input.dataset.editorToken;
        if (!token || !theme[token]) return;
        input.value = input.type === 'range'
          ? parseInt(String(theme[token]), 10)
          : theme[token];
      });
      wrapper.querySelectorAll('[data-editor-color-value]').forEach((label) => {
        const token = label.dataset.editorColorValue;
        if (token && theme[token]) label.textContent = theme[token];
      });
    }

    function applyTheme(nextTheme) {
      state.theme = normalizeTheme(nextTheme);
      syncInputs(state.theme);
    }

    function emitThemeChange() {
      config.onThemeChange(currentTheme());
    }

    function setOpen(open) {
      state.open = open;
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', String(!open));
    }

    function toggleOpen(force) {
      const next = typeof force === 'boolean' ? force : !state.open;
      setOpen(next);
    }

    function savePosition() {
      writePosition(config.storageKey, state.position);
    }

    function resetTheme() {
      applyTheme(config.defaultTheme);
      emitThemeChange();
      config.onReset(currentTheme());
    }

    function onAction(action) {
      if (action === 'toggle') toggleOpen();
      if (action === 'close') toggleOpen(false);
      if (action === 'save') config.onSave(currentTheme());
      if (action === 'reset') resetTheme();
    }

    function onInput(event) {
      const target = event.target;
      const tokenInput = target.closest('[data-editor-token]');
      const themeSelect = target.closest('[data-editor-theme-switch]');

      if (tokenInput) {
        const token = tokenInput.dataset.editorToken;
        const value = tokenInput.type === 'range'
          ? (token === '--shadow-blur' ? tokenInput.value : `${tokenInput.value}px`)
          : tokenInput.value;
        state.theme[token] = value;
        syncInputs(state.theme);
        emitThemeChange();
      }

      if (themeSelect) {
        state.theme.mode = themeSelect.value;
        syncInputs(state.theme);
        emitThemeChange();
      }
    }

    function onClick(event) {
      const actionEl = event.target.closest('[data-editor-action]');
      if (!actionEl) return;
      onAction(actionEl.dataset.editorAction);
    }

    function onPointerDown(event) {
      const handle = event.target.closest('[data-editor-drag-handle]');
      if (!handle || !panel.classList.contains('is-open')) return;
      event.preventDefault();
      const rect = panel.getBoundingClientRect();
      state.dragging = true;
      state.dragOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      document.body.classList.add('is-dragging');
    }

    function onPointerMove(event) {
      if (!state.dragging) return;
      const nextPosition = clampPosition({
        x: event.clientX - state.dragOffset.x,
        y: event.clientY - state.dragOffset.y,
      }, panel);
      state.position = nextPosition;
      applyPosition(nextPosition);
    }

    function finishDrag() {
      if (!state.dragging) return;
      state.dragging = false;
      document.body.classList.remove('is-dragging');
      savePosition();
    }

    function onEscape(event) {
      if (event.key === 'Escape') toggleOpen(false);
    }

    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', finishDrag);
    document.addEventListener('pointercancel', finishDrag);
    document.addEventListener('keydown', onEscape);

    applyPosition(state.position);
    applyTheme(state.theme);

    return {
      open: () => toggleOpen(true),
      close: () => toggleOpen(false),
      toggle: () => toggleOpen(),
      setTheme: applyTheme,
      getTheme: currentTheme,
      destroy() {
        wrapper.remove();
        document.removeEventListener('click', onClick);
        document.removeEventListener('input', onInput);
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerup', finishDrag);
        document.removeEventListener('pointercancel', finishDrag);
        document.removeEventListener('keydown', onEscape);
      },
    };
  }

  return {
    mount,
    defaults: {
      position: DEFAULT_POSITION,
      theme: DEFAULT_THEME,
    },
  };
}));
