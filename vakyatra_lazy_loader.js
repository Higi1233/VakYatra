/* VakYatra Batch 1: On-Demand Lazy Loader & Unified Skill Lab Hub (v25)
 * - Keeps startup fast (only loads heavy drills/clinics/readers on demand)
 * - 100% offline-safe via sw.js precache (vakyatra-v25)
 * - Integrates cleanly with VakYatraUnified (no competing MutationObservers)
 */
(function () {
  'use strict';

  const MODULE_FILES = {
    activeDrills: '/vakyatra_active_drills.js',
    leechClinic: '/vakyatra_leech_clinic.js',
    unitsConfusables: '/vakyatra_units_confusables.js',
    clozeTraps: '/vakyatra_cloze_traps.js',
    gradedReaders: '/vakyatra_graded_readers.js',
    shadowingCoach: '/vakyatra_shadowing_coach.js',
    examCoach: '/vakyatra_exam_coach.js',
    analyticsPro: '/vakyatra_analytics_pro.js'
  };

  const registry = Object.create(null);
  const inflight = Object.create(null);

  function detectVersionTag() {
    if (typeof document === 'undefined') return '29';
    const scripts = document.querySelectorAll('script[src*="vakyatra_lazy_loader.js"]');
    for (const s of scripts) {
      const m = String(s.getAttribute('src') || '').match(/[?&]v=([^&]+)/);
      if (m) return m[1];
    }
    return '29';
  }

  function loadModule(name) {
    if (registry[name]) return Promise.resolve(registry[name]);
    if (inflight[name]) return inflight[name];
    const file = MODULE_FILES[name];
    if (!file) return Promise.reject(new Error('Unknown VakYatra Lab module: ' + name));

    if (typeof document === 'undefined') {
      return Promise.reject(new Error('Document unavailable for lazy loading'));
    }

    inflight[name] = new Promise((resolve, reject) => {
      const src = `${file}?v=${encodeURIComponent(detectVersionTag())}`;
      const existing = document.querySelector(`script[data-vk-mod="${name}"]`);
      if (existing && registry[name]) {
        resolve(registry[name]);
        return;
      }
      const sc = document.createElement('script');
      sc.src = src;
      sc.async = true;
      sc.dataset.vkMod = name;
      sc.onload = () => {
        if (registry[name]) resolve(registry[name]);
        else reject(new Error(`Module ${name} loaded but did not register`));
      };
      sc.onerror = () => {
        delete inflight[name];
        reject(new Error(`Failed to load ${src} (check connection or SW cache)`));
      };
      (document.head || document.body || document.documentElement).appendChild(sc);
    });
    return inflight[name];
  }

  function registerModule(name, api) {
    registry[name] = api;
    return api;
  }

  function countQuickLeeches() {
    try {
      const srs = (typeof srsStore !== 'undefined' && srsStore) ? srsStore : (window.srsStore || {});
      const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
      const lang = st.langId || '';
      const errLog = (st.retentionState && st.retentionState.errorLog) || {};
      const ids = new Set();
      Object.entries(srs).forEach(([id, rec]) => {
        if (lang && id.includes(':') && !id.startsWith(lang + ':')) return;
        if (Array.isArray(rec) && rec.length >= 3) {
          const ease = Number(rec[0] ?? 250);
          const reps = Number(rec[2] ?? 0);
          if (ease <= 195 || (reps <= 1 && ease < 225)) ids.add(id);
        }
      });
      Object.entries(errLog).forEach(([id, e]) => {
        if (!e || e.resolved) return;
        if (lang && e.lang && e.lang !== lang) return;
        if (Number(e.count || 1) >= 2 || e.nextDueDate) ids.add(id);
      });
      return ids.size;
    } catch {
      return 0;
    }
  }

  function injectLauncherStyles() {
    if (typeof document === 'undefined' || document.getElementById('vkLabLauncherStyles')) return;
    const st = document.createElement('style');
    st.id = 'vkLabLauncherStyles';
    st.textContent = `
      .vk-lab-modal-bd {
        position: fixed; inset: 0; z-index: 9550; background: rgba(15,23,42,.66);
        backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; padding: 14px;
      }
      .vk-lab-modal-bd.open { display: flex; }
      .vk-lab-modal-card {
        width: 100%; max-width: 780px; max-height: 90vh; overflow-y: auto;
        background: #ffffff; color: #0f172a; border-radius: 18px;
        border: 1px solid #cbd5e1; box-shadow: 0 24px 60px rgba(0,0,0,.32); padding: 18px 20px;
      }
      .dark .vk-lab-modal-card { background: #0f172a; color: #f1f5f9; border-color: #334155; }
      .vk-lab-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 10px; margin-top: 14px; }
      .vk-lab-tile {
        text-align: left; padding: 13px 14px; border-radius: 14px; border: 1px solid #e2e8f0;
        background: #f8fafc; cursor: pointer; transition: transform .12s, border-color .15s, background .15s;
        display: flex; flex-direction: column; gap: 5px; min-height: 88px;
      }
      .vk-lab-tile:hover { transform: translateY(-1px); border-color: #6366f1; background: #eef2ff; }
      .dark .vk-lab-tile { background: #1e293b; border-color: #334155; color: #f1f5f9; }
      .dark .vk-lab-tile:hover { border-color: #818cf8; background: #26334d; }
      .vk-lab-tile.vk-lab-soon { opacity: .62; cursor: not-allowed; }
      .vk-lab-badge {
        display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 800;
        text-transform: uppercase; letter-spacing: .04em; padding: 2px 7px; border-radius: 999px;
      }
      .vk-lab-badge-live { background: #dcfce7; color: #166534; }
      .dark .vk-lab-badge-live { background: #064e3b; color: #6ee7b7; }
      .vk-lab-badge-alert { background: #fee2e2; color: #991b1b; }
      .dark .vk-lab-badge-alert { background: #7f1d1d; color: #fecaca; }
      .vk-lab-badge-soon { background: #e2e8f0; color: #475569; }
      .dark .vk-lab-badge-soon { background: #334155; color: #94a3b8; }
      .vk-lab-pill-btn {
        background: linear-gradient(135deg, #0f766e, #0d9488) !important;
        color: #ffffff !important; border-color: #0f766e !important;
      }
    `;
    if (document.head) document.head.appendChild(st);
  }

  function ensureLauncherModal() {
    let bd = document.getElementById('vkLabHubModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkLabHubModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'VakYatra Skill Lab');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkLabHubCard"></div>`;
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeLabMenu();
    });
    document.body.appendChild(bd);
    return bd;
  }

  function closeLabMenu() {
    const bd = document.getElementById('vkLabHubModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkLabHubModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  async function launchModuleAction(modName, fnName, arg) {
    closeLabMenu();
    try {
      const api = await loadModule(modName);
      if (api && typeof api[fnName] === 'function') {
        api[fnName](arg);
      }
    } catch (e) {
      console.warn('[VakYatraLab] launch error:', e);
      if (typeof window.showToast === 'function') {
        window.showToast('Could not open module: ' + (e.message || modName));
      }
    }
  }

  function openLabMenu() {
    if (typeof document === 'undefined') return;
    injectLauncherStyles();
    const bd = ensureLauncherModal();
    const card = document.getElementById('vkLabHubCard');
    const leeches = countQuickLeeches();

    const tiles = [
      { id: 'dictation', icon: '🎧', title: 'Listening Dictation', desc: 'Hear audio & type in native script or romanization with diff grading.', live: true, badge: 'Active', action: () => launchModuleAction('activeDrills', 'openDrillsModal', 'dictation') },
      { id: 'blitz', icon: '⚡', title: '60s Gender / Class Blitz', desc: '60-second arcade sprint for Masc/Fem/Neut or POS accuracy.', live: true, badge: 'Active', action: () => launchModuleAction('activeDrills', 'openDrillsModal', 'blitz') },
      { id: 'sniper', icon: '🎯', title: 'Weak-Verb Sniper', desc: 'Targets your lowest-accuracy conjugations with English tense hints.', live: true, badge: 'Active', action: () => launchModuleAction('activeDrills', 'openDrillsModal', 'sniper') },
      { id: 'leech', icon: '🩺', title: 'Leech Clinic & Decay', desc: '3-step repair for stubborn cards, Mastered Decay & Day+1/Day+3 Gate.', live: true, badge: leeches > 0 ? `${leeches} flagged` : 'Clean', alert: leeches > 0, action: () => launchModuleAction('leechClinic', 'openLeechClinic', 'leeches') },
      { id: 'units', icon: '🧭', title: 'Guided Units & Confusables', desc: '10 thematic A1–A2 units, 9-language minimal pairs & trap cloze lab.', live: true, badge: 'Active', action: () => launchModuleAction('unitsConfusables', 'openUnitsClinic', 'units') },
      { id: 'readers', icon: '📖', title: 'i+1 Graded Micro-Readers', desc: 'A1–C2 & live deck passages with tap-to-gloss, slow TTS & mini-quizzes.', live: true, badge: 'Active', action: () => launchModuleAction('gradedReaders', 'openReadersModal') },
      { id: 'shadow', icon: '🎙️', title: 'Shadowing Coach', desc: 'Speak aloud in all 9 Indian locales with per-word pronunciation scoring.', live: true, badge: 'Active', action: () => launchModuleAction('shadowingCoach', 'openShadowingModal') },
      { id: 'coach', icon: '✍️', title: 'Exam & Connector Coach', desc: 'Live essay connector grader, speaking mock simulator, trap autopsy & SVG diplomas.', live: true, badge: 'Active', action: () => launchModuleAction('examCoach', 'openExamCoach', 'essay') },
      { id: 'analytics', icon: '📊', title: 'Analytics Pro', desc: '14-day workload forecast, retention funnel, 12-week heatmap & Skill Lab telemetry.', live: true, badge: 'Active', action: () => launchModuleAction('analyticsPro', 'openAnalyticsPro') }
    ];

    const esc = (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc
      : (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <h2 style="margin:0;font-size:19px;font-weight:800;">🧪 VakYatra Skill Lab</h2>
          <p style="margin:3px 0 0;font-size:12px;opacity:.76;">On-demand VerbaVia-parity drills & retention clinics · Shortcut: <b>Shift + L</b></p>
        </div>
        <button type="button" id="vkLabHubClose" class="vk-pill-btn" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>
      <div class="vk-lab-grid">
        ${tiles.map((t) => `
          <button type="button" class="vk-lab-tile ${t.live ? '' : 'vk-lab-soon'}" data-vk-tile="${esc(t.id)}" ${t.live ? '' : 'disabled'}>
            <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:6px;">
              <span style="font-size:15px;font-weight:800;">${t.icon} ${esc(t.title)}</span>
              <span class="vk-lab-badge ${t.live ? (t.alert ? 'vk-lab-badge-alert' : 'vk-lab-badge-live') : 'vk-lab-badge-soon'}">${esc(t.badge)}</span>
            </div>
            <span style="font-size:12px;line-height:1.38;opacity:.82;">${esc(t.desc)}</span>
          </button>
        `).join('')}
      </div>
    `;

    card.querySelector('#vkLabHubClose').addEventListener('click', closeLabMenu);
    tiles.forEach((t) => {
      if (!t.live) return;
      const btn = card.querySelector(`[data-vk-tile="${t.id}"]`);
      if (btn) btn.addEventListener('click', t.action);
    });

    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkLabHubModal', bd, { lockScroll: true, onEscape: closeLabMenu });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function injectLauncherButton() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('vkRecallHudBar');
    if (!bar) return;
    const leeches = countQuickLeeches();
    let btn = document.getElementById('vkHudSkillLabBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'vkHudSkillLabBtn';
      btn.className = 'vk-pill-btn vk-lab-pill-btn';
      btn.title = 'Open VakYatra Skill Lab: Dictation, 60s Blitz, Weak-Verb Sniper & Leech Clinic (Shift+L)';
      btn.addEventListener('click', openLabMenu);
      bar.appendChild(btn);
    }
    const label = leeches > 0 ? `🧪 Skill Lab (${leeches})` : '🧪 Skill Lab';
    if (btn.textContent !== label) btn.textContent = label;
  }

  function getParityStats() {
    const read = (k, fb) => {
      try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; }
    };
    return {
      activeDrills: read('vk_active_drills_v1', { dictation: { attempts: 0, correct: 0, bestStreak: 0 }, blitz: { games: 0, bestScore: 0, totalCorrect: 0, totalAnswered: 0 }, sniper: { attempts: 0, correct: 0, bestStreak: 0 } }),
      verbStats: read('vk_verb_sniper_v1', {}),
      leechStats: read('vk_leech_clinic_v1', { repaired: 0, decayReviewed: 0, lastRepairedIds: [] }),
      confusables: read('vk_confusables_v1', {}),
      readers: read('vk_graded_readers_v1', { completed: {}, wordsGlossed: 0 }),
      shadowing: read('vk_shadowing_v1', { attempts: 0, totalScore: 0, bestScore: 0, passed: 0 })
    };
  }

  window.VakYatraLab = {
    loadModule,
    registerModule,
    openLabMenu,
    closeLabMenu,
    openActiveDrills: (tab) => launchModuleAction('activeDrills', 'openDrillsModal', tab || 'dictation'),
    openLeechClinic: (tab) => launchModuleAction('leechClinic', 'openLeechClinic', tab || 'leeches'),
    openUnitsClinic: (tab) => launchModuleAction('unitsConfusables', 'openUnitsClinic', tab || 'units'),
    openGradedReaders: () => launchModuleAction('gradedReaders', 'openReadersModal'),
    openShadowingCoach: () => launchModuleAction('shadowingCoach', 'openShadowingModal'),
    openExamCoach: (tab) => launchModuleAction('examCoach', 'openExamCoach', tab || 'essay'),
    openAnalyticsPro: () => launchModuleAction('analyticsPro', 'openAnalyticsPro'),
    countQuickLeeches,
    getParityStats
  };

  function boot() {
    injectLauncherStyles();
    injectLauncherButton();
    if (window.VakYatraUnified) {
      if (typeof window.VakYatraUnified.registerCallback === 'function') {
        window.VakYatraUnified.registerCallback(injectLauncherButton);
      }
      if (typeof window.VakYatraUnified.registerShortcutHandler === 'function') {
        window.VakYatraUnified.registerShortcutHandler(['L', 'KeyL'], openLabMenu, { shift: true });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
