/* VakYatra Unified Overlays & Observer Coordinator (v24)
 * - Single debounced, re-entrancy-safe MutationObserver (eliminates 4x layout jitter)
 * - Coordinated modal stack with focus trapping, body scroll lock & single Escape handler
 * - Shared HUD/overlay layout polish, mobile tap targets & dark-mode contrast
 */
(function () {
  'use strict';

  // ---- 1. Single Re-Entrancy-Safe Observer ----
  const callbacks = new Set();
  const flashcardEnhancers = new Set();
  const hudSections = new Map();
  let unifiedObserver = null;
  let kickTimer = null;
  let rafId = null;
  let isRunning = false;

  function runAllCallbacks() {
    if (isRunning) return;
    isRunning = true;
    try {
      if (unifiedObserver) unifiedObserver.disconnect();
      renderUnifiedHud();
      enhanceActiveFlashcardUnified();
      callbacks.forEach((cb) => {
        try { cb(); } catch (e) { console.warn('[VakYatraUnified] callback error:', e); }
      });
    } finally {
      isRunning = false;
      attachObserverTargets();
    }
  }

  function scheduleUnifiedKick() {
    if (isRunning) return;
    clearTimeout(kickTimer);
    kickTimer = setTimeout(() => {
      if (typeof requestAnimationFrame === 'function') {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(runAllCallbacks);
      } else {
        runAllCallbacks();
      }
    }, 55);
  }

  function attachObserverTargets() {
    if (!unifiedObserver || typeof document === 'undefined') return;
    const ws = document.getElementById('workspace');
    const studyEl = document.getElementById('studyAppView');
    const homeEl = document.getElementById('homePageView');
    let attached = false;
    if (ws) {
      unifiedObserver.observe(ws, { childList: true, subtree: true });
      attached = true;
    }
    if (studyEl) {
      unifiedObserver.observe(studyEl, { attributes: true, attributeFilter: ['class'] });
      attached = true;
    }
    if (homeEl) {
      unifiedObserver.observe(homeEl, { childList: true, attributes: true, attributeFilter: ['class'] });
      attached = true;
    }
    if (!attached && document.body) {
      unifiedObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  function initUnifiedObserver() {
    if (unifiedObserver || typeof MutationObserver === 'undefined') return;
    unifiedObserver = new MutationObserver((muts) => {
      if (isRunning) return;
      for (const m of muts) {
        const t = m.target;
        if (t && t.id && (t.id === 'vkUnifiedHud' || t.id === 'vkRecallHudBar' || t.id === 'vkMainMnemonicStrip' || t.id === 'vkRecallModal')) {
          continue;
        }
        scheduleUnifiedKick();
        break;
      }
    });
    attachObserverTargets();
  }

  function registerUnifiedCallback(cb) {
    if (typeof cb === 'function') {
      callbacks.add(cb);
      scheduleUnifiedKick();
    }
  }

  function unregisterUnifiedCallback(cb) {
    callbacks.delete(cb);
  }

  // ---- 2. Unified Modal Stack, Focus Trapping & Single Escape Handler ----
  const modalStack = [];
  const NATIVE_MODALS = [
    ['dataModal', 'closeDataModal'],
    ['authModal', 'closeAuthModal'],
    ['privacyModal', 'closePrivacyModal'],
    ['errorLogModal', 'closeErrorLogModal'],
    ['onboardingModal', 'closeOnboardingModal'],
    ['masteryBadgeModal', 'closeMasteryBadgeModal'],
    ['deckMasteryModal', 'closeDeckMasteryModal']
  ];
  const OVERLAY_MODALS = [
    ['vkRecallModal', () => window.VakYatraRecall && window.VakYatraRecall.closeRecallStudio && window.VakYatraRecall.closeRecallStudio()],
    ['vkCmdBackdrop', () => { const el = document.getElementById('vkCmdBackdrop'); if (el) el.classList.remove('open'); }],
    ['vkVvBackdrop', () => { const el = document.getElementById('vkVvBackdrop'); if (el) el.classList.remove('open'); }],
    ['vkUsageModalBd', () => { const el = document.getElementById('vkUsageModalBd'); if (el) el.classList.remove('open'); }]
  ];

  function getFocusable(root) {
    if (!root || !root.querySelectorAll) return [];
    return Array.from(root.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function openModal(id, element, options = {}) {
    if (!id || !element) return;
    const prevFocus = (typeof document !== 'undefined' && document.activeElement) ? document.activeElement : null;
    const existingIdx = modalStack.findIndex((m) => m.id === id);
    if (existingIdx !== -1) modalStack.splice(existingIdx, 1);

    const layer = options.layer || 'default';
    modalStack.forEach((m) => {
      if (m.layer === layer && m.element && m.element !== element) {
        m.element.classList.remove('open');
      }
    });

    modalStack.push({ id, element, layer, lockScroll: options.lockScroll !== false, onEscape: options.onEscape || null, prevFocus });
    if (options.lockScroll !== false && typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = 'hidden';
    }
    try {
      if (!element.hasAttribute('role')) element.setAttribute('role', 'dialog');
      if (!element.hasAttribute('aria-modal')) element.setAttribute('aria-modal', 'true');
      if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
    } catch {}
  }

  function closeModal(id) {
    const idx = modalStack.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    const modal = modalStack[idx];
    modalStack.splice(idx, 1);
    if (modal.element) {
      modal.element.classList.remove('open');
      if (modal.id !== 'vkRecallModal') modal.element.classList.add('hidden');
    }
    const stillLocked = modalStack.some((m) => m.lockScroll);
    if (!stillLocked && typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
    if (modal.prevFocus && typeof modal.prevFocus.focus === 'function') {
      try { modal.prevFocus.focus(); } catch {}
    }
    return true;
  }

  function closeLegacyModals() {
    for (const [id, fn] of OVERLAY_MODALS) {
      const el = document.getElementById(id);
      if (el && (el.classList.contains('open') || (!el.classList.contains('hidden') && el.style.display === 'flex'))) {
        try { fn(); } catch {}
        return true;
      }
    }
    for (const [id, fnName] of NATIVE_MODALS) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        try {
          if (typeof window[fnName] === 'function') window[fnName](true);
          else el.classList.add('hidden');
        } catch {}
        return true;
      }
    }
    return false;
  }

  function closeTopModal() {
    if (modalStack.length > 0) {
      const top = modalStack[modalStack.length - 1];
      if (typeof top.onEscape === 'function') {
        top.onEscape();
        if (modalStack.some((m) => m.id === top.id)) closeModal(top.id);
      } else {
        closeModal(top.id);
      }
      return true;
    }
    return closeLegacyModals();
  }

  function isModalOpen(id) {
    if (id) return modalStack.some((m) => m.id === id);
    if (modalStack.length > 0) return true;
    for (const [oid] of OVERLAY_MODALS) {
      const el = document.getElementById(oid);
      if (el && el.classList.contains('open')) return true;
    }
    for (const [nid] of NATIVE_MODALS) {
      const el = document.getElementById(nid);
      if (el && !el.classList.contains('hidden')) return true;
    }
    return false;
  }

  function getTopModal() {
    return modalStack.length ? modalStack[modalStack.length - 1] : null;
  }

  function attachGlobalModalHandlers() {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (closeTopModal()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }
      if (e.key === 'Tab') {
        const top = getTopModal();
        let container = top ? top.element : null;
        if (!container) {
          for (const [nid] of NATIVE_MODALS) {
            const el = document.getElementById(nid);
            if (el && !el.classList.contains('hidden')) { container = el; break; }
          }
        }
        if (!container) return;
        const focusables = getFocusable(container);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    }, true);
  }

  // ---- 3. Unified HUD & Flashcard Enhancers ----
  function registerHudSection(sectionId, renderFn, options = {}) {
    hudSections.set(sectionId, { id: sectionId, render: renderFn, priority: options.priority || 10, condition: options.condition || (() => true) });
    scheduleUnifiedKick();
  }

  function unregisterHudSection(sectionId) {
    hudSections.delete(sectionId);
    scheduleUnifiedKick();
  }

  function renderUnifiedHud() {
    if (hudSections.size === 0 || typeof document === 'undefined') return;
    const wrap = document.getElementById('vocabCardWrap');
    if (!wrap || !wrap.parentElement) return;
    let bar = document.getElementById('vkUnifiedHud');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'vkUnifiedHud';
      bar.className = 'vk-unified-hud';
      wrap.parentElement.insertBefore(bar, wrap.parentElement.firstChild);
    }
    const ordered = Array.from(hudSections.values()).sort((a, b) => a.priority - b.priority);
    const html = ordered
      .filter((s) => { try { return Boolean(s.condition()); } catch { return false; } })
      .map((s) => {
        try { return `<div class="vk-hud-section" data-hud-section="${esc(s.id)}">${s.render()}</div>`; }
        catch (e) { console.warn(`[VakYatraUnified] HUD ${s.id} error:`, e); return ''; }
      }).join('');
    if (bar.innerHTML !== html) bar.innerHTML = html;
  }

  function registerFlashcardEnhancer(fn) {
    if (typeof fn === 'function') {
      flashcardEnhancers.add(fn);
      scheduleUnifiedKick();
    }
  }

  function enhanceActiveFlashcardUnified() {
    if (!flashcardEnhancers.size || typeof document === 'undefined') return;
    const wrap = document.getElementById('vocabCardWrap');
    if (!wrap) return;
    flashcardEnhancers.forEach((fn) => {
      try { fn(wrap); } catch (e) { console.warn('[VakYatraUnified] flashcard enhancer error:', e); }
    });
  }

  // ---- 4. Shortcuts Registry ----
  const shortcutHandlers = [];
  function registerShortcutHandler(keys, action, options = {}) {
    shortcutHandlers.push({ keys: Array.isArray(keys) ? keys : [keys], action, options });
  }

  function attachShortcutListener() {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (isModalOpen()) return;
      for (const h of shortcutHandlers) {
        if (h.keys.includes(e.key) || h.keys.includes(e.code)) {
          if (h.options.shift && !e.shiftKey) continue;
          if (h.options.ctrl && !(e.ctrlKey || e.metaKey)) continue;
          e.preventDefault();
          try { h.action(e); } catch {}
          return;
        }
      }
    });
  }

  // ---- 5. Coordinated Layout, Tap Target & Dark-Mode Polish Styles ----
  function injectUnifiedStyles() {
    if (typeof document === 'undefined' || document.getElementById('vkUnifiedOverlayStyles')) return;
    const st = document.createElement('style');
    st.id = 'vkUnifiedOverlayStyles';
    st.textContent = `
      /* Coordinate stacked HUD bars cleanly without jitter */
      #vkApHud { margin-bottom: 10px !important; }
      #vkRecallHudBar { margin-bottom: 10px !important; }
      .vk-pill-btn { min-height: 38px; line-height: 1.2; }
      @media (max-width: 640px) {
        .vk-pill-btn { min-height: 42px; padding: 8px 12px !important; font-size: 12px !important; }
        #vkRecallHudBar { gap: 8px !important; padding: 10px 12px !important; }
      }
      /* Crisp dark-mode contrast on recall filter & action chips */
      .dark #vkRecallHudBar .vk-pill-btn:not(.vk-pill-primary):not(.vk-pill-gate) {
        background: #1e293b !important; color: #e2e8f0 !important; border-color: #475569 !important;
      }
      .dark #vkRecallHudBar .vk-pill-btn:not(.vk-pill-primary):not(.vk-pill-gate):hover {
        background: #334155 !important; border-color: #64748b !important;
      }
      /* Hide empty example containers gracefully on un-enriched C1/C2 cards */
      .vk-empty-example-hidden { display: none !important; }
    `;
    if (document.head) document.head.appendChild(st);
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '\x26amp;')
      .replace(/</g, '\x26lt;')
      .replace(/>/g, '\x26gt;')
      .replace(/"/g, '\x26quot;')
      .replace(/'/g, '\x26#39;');
  }

  window.VakYatraUnified = {
    registerCallback: registerUnifiedCallback,
    unregisterCallback: unregisterUnifiedCallback,
    kick: scheduleUnifiedKick,
    openModal,
    closeModal,
    closeTopModal,
    isModalOpen,
    getTopModal,
    registerHudSection,
    unregisterHudSection,
    renderHud: renderUnifiedHud,
    registerFlashcardEnhancer,
    enhanceFlashcard: enhanceActiveFlashcardUnified,
    registerShortcutHandler,
    esc
  };

  function start() {
    injectUnifiedStyles();
    initUnifiedObserver();
    attachGlobalModalHandlers();
    attachShortcutListener();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
})();
