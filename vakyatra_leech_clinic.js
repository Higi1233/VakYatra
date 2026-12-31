/* VakYatra Batch 1: Leech Clinic, FSRS-Lite Mastered Decay & Error Gate View (v25)
 * Ported from VerbaVia retention-engine.js & error-log-gate.js:
 *  - Auto-detects leech cards (low SM-2 ease / repeated error-log misses)
 *  - 3-step repair: Dissect & Audio -> Lock Personal Mnemonic -> Active Recall Graduation
 *  - FSRS-Lite Mastered Decay Ladder (7d -> 21d -> 60d -> 180d) & Day+1 -> Day+3 Gate view
 */
(function () {
  'use strict';

  const LEECH_STATS_KEY = 'vk_leech_clinic_v1';
  const DECAY_LADDER_DAYS = [7, 21, 60, 180];

  let activeTab = 'leeches';
  let repairState = null;

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function loadClinicStats() {
    try {
      const raw = localStorage.getItem(LEECH_STATS_KEY);
      return raw ? JSON.parse(raw) : { repaired: 0, decayReviewed: 0, lastRepairedIds: [] };
    } catch { return { repaired: 0, decayReviewed: 0, lastRepairedIds: [] }; }
  }

  function saveClinicStats(st) {
    try { localStorage.setItem(LEECH_STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  function getSrs() {
    return (typeof srsStore !== 'undefined' && srsStore) ? srsStore : (window.srsStore || {});
  }

  function getState() {
    return (typeof state !== 'undefined' && state) ? state : (window.state || {});
  }

  function getDeckMap() {
    const map = new Map();
    try {
      if (typeof window.getFilteredVocab === 'function') {
        (window.getFilteredVocab() || []).forEach((c) => { if (c && c.id) map.set(c.id, c); });
      }
    } catch {}
    return map;
  }

  // ---- Pure Detection Functions (tested in VM) ----
  function detectLeeches(srsObj, errorLogObj, deckMap, langFilter) {
    const srs = srsObj || getSrs();
    const errLog = errorLogObj || ((getState().retentionState && getState().retentionState.errorLog) || {});
    const map = deckMap || getDeckMap();
    const out = new Map();

    Object.entries(srs).forEach(([id, rec]) => {
      if (langFilter && id.includes(':') && !id.startsWith(langFilter + ':')) return;
      if (!Array.isArray(rec) || rec.length < 3) return;
      const ease = Number(rec[0] ?? 250);
      const interval = Number(rec[1] ?? 0);
      const reps = Number(rec[2] ?? 0);
      if (ease <= 195 || (reps <= 1 && ease < 225)) {
        const card = map.get(id) || { id, word: id.split(':').pop(), meaning: '' };
        out.set(id, {
          id,
          card,
          ease,
          interval,
          reps,
          errorCount: 0,
          reason: ease <= 195 ? `Low ease (${ease})` : `Stuck early (reps=${reps}, ease=${ease})`,
          severity: (250 - ease) + (reps === 0 ? 30 : 10)
        });
      }
    });

    Object.entries(errLog).forEach(([id, e]) => {
      if (!e || e.resolved) return;
      if (langFilter && e.lang && e.lang !== langFilter) return;
      const cnt = Number(e.count || 1);
      const prev = out.get(id);
      const card = (prev && prev.card) || map.get(id) || { id, word: e.word || id, roman: e.roman || '', meaning: e.meaning || '' };
      const score = (prev ? prev.severity : 0) + cnt * 25;
      out.set(id, {
        id,
        card,
        ease: prev ? prev.ease : 210,
        interval: prev ? prev.interval : 0,
        reps: prev ? prev.reps : 0,
        errorCount: cnt,
        nextDueDate: e.nextDueDate || '',
        stage: Number(e.stage || 1),
        reason: prev ? `${prev.reason} + ${cnt}x Error Log` : `Error Log (${cnt}x miss)`,
        severity: score
      });
    });

    return Array.from(out.values()).sort((a, b) => b.severity - a.severity);
  }

  function computeDecaySummary(srsObj, nowMinVal, langFilter) {
    const srs = srsObj || getSrs();
    const nowM = Number(nowMinVal || (typeof window.nowMin === 'function' ? window.nowMin() : Math.floor(Date.now() / 60000)));
    const dueDecay = [];
    const stable = [];

    Object.entries(srs).forEach(([id, rec]) => {
      if (langFilter && id.includes(':') && !id.startsWith(langFilter + ':')) return;
      if (!Array.isArray(rec) || rec.length < 4) return;
      const intervalDays = Number(rec[1] ?? 0);
      const reps = Number(rec[2] ?? 0);
      const dueM = Number(rec[3] ?? 0);
      if (reps >= 3 || intervalDays >= 7) {
        const nextLadder = DECAY_LADDER_DAYS.find((d) => d > intervalDays) || 180;
        const overdueDays = Math.max(0, Math.floor((nowM - dueM) / 1440));
        const entry = { id, intervalDays, reps, nextLadder, overdueDays, due: dueM <= nowM };
        if (entry.due) dueDecay.push(entry);
        else stable.push(entry);
      }
    });

    dueDecay.sort((a, b) => b.overdueDays - a.overdueDays);
    return { dueDecay, stableCount: stable.length, totalMastered: dueDecay.length + stable.length };
  }

  function advanceErrorGateStage(cardId, passed) {
    const st = getState();
    st.retentionState = st.retentionState || { checkpoints: {}, errorLog: {} };
    st.retentionState.errorLog = st.retentionState.errorLog || {};
    const entry = st.retentionState.errorLog[cardId];
    if (!entry) return null;
    const curStage = Number(entry.stage || 1);
    const todayIso = new Date().toISOString().slice(0, 10);
    if (!passed) {
      entry.stage = 1;
      entry.count = Number(entry.count || 1) + 1;
      entry.resolved = false;
      entry.nextDueDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      entry.updatedAt = Date.now();
    } else if (curStage < 2) {
      entry.stage = 2; // Promoted from Day+1 -> Day+3 verification
      entry.nextDueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      entry.lastPassedDate = todayIso;
      entry.updatedAt = Date.now();
    } else {
      entry.stage = 3; // Graduated!
      entry.resolved = true;
      entry.graduatedAt = Date.now();
      entry.updatedAt = Date.now();
      if (window.VakYatraRecall && typeof window.VakYatraRecall.markErrorResolvedTombstone === 'function') {
        window.VakYatraRecall.markErrorResolvedTombstone(cardId);
      }
    }
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
    return entry;
  }

  function graduateLeechRepair(cardId) {
    const srs = getSrs();
    if (Array.isArray(srs[cardId])) {
      srs[cardId][0] = Math.max(215, Number(srs[cardId][0] || 200) + 25);
      srs[cardId][2] = Math.max(2, Number(srs[cardId][2] || 0) + 1);
    }
    advanceErrorGateStage(cardId, true);
    const stats = loadClinicStats();
    stats.repaired = Number(stats.repaired || 0) + 1;
    stats.lastRepairedIds = [cardId, ...(stats.lastRepairedIds || []).filter((x) => x !== cardId)].slice(0, 20);
    saveClinicStats(stats);
  }

  // ---- Modal & UI ----
  function ensureModal() {
    let bd = document.getElementById('vkLeechClinicModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkLeechClinicModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'VakYatra Leech Clinic');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkLeechClinicBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeLeechClinic(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeLeechClinic() {
    repairState = null;
    const bd = document.getElementById('vkLeechClinicModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkLeechClinicModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openLeechClinic(tab) {
    if (typeof document === 'undefined') return;
    activeTab = ['leeches', 'decay', 'gate'].includes(tab) ? tab : 'leeches';
    repairState = null;
    const bd = ensureModal();
    renderClinic();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkLeechClinicModal', bd, { lockScroll: true, onEscape: closeLeechClinic });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderClinic() {
    const root = document.getElementById('vkLeechClinicBody');
    if (!root) return;
    const langId = getState().langId || '';
    const leeches = detectLeeches(null, null, null, langId);
    const decay = computeDecaySummary(null, null, langId);
    const errLog = (getState().retentionState && getState().retentionState.errorLog) || {};
    const gateItems = Object.entries(errLog)
      .filter(([, e]) => e && !e.resolved && (!langId || !e.lang || e.lang === langId))
      .map(([id, e]) => ({ id, ...e }));
    const stats = loadClinicStats();

    const tabBtn = (id, label) => {
      const on = activeTab === id;
      return `<button type="button" data-clinic-tab="${id}" style="padding:7px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${on ? '#dc2626' : '#cbd5e1'};background:${on ? '#dc2626' : 'transparent'};color:${on ? '#fff' : 'inherit'};">${label}</button>`;
    };

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">🩺 Leech Clinic & Retention Escalation</h2>
          <div style="font-size:11px;opacity:.74;margin-top:2px;">Repaired: <b>${stats.repaired}</b> · Mastered Decay Due: <b>${decay.dueDecay.length}</b> · Active Gate: <b>${gateItems.length}</b></div>
        </div>
        <button type="button" id="vkLeechClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 14px;">
        ${tabBtn('leeches', `🩺 Leeches (${leeches.length})`)}
        ${tabBtn('decay', `📉 Mastered Decay (${decay.dueDecay.length})`)}
        ${tabBtn('gate', `🚧 Error Gate D+1→D+3 (${gateItems.length})`)}
      </div>
      <div id="vkClinicStage"></div>
    `;

    root.querySelector('#vkLeechClose').addEventListener('click', closeLeechClinic);
    root.querySelectorAll('[data-clinic-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        repairState = null;
        activeTab = b.getAttribute('data-clinic-tab');
        renderClinic();
      });
    });

    const stage = root.querySelector('#vkClinicStage');
    if (activeTab === 'leeches') renderLeechesTab(stage, leeches);
    else if (activeTab === 'decay') renderDecayTab(stage, decay);
    else renderGateTab(stage, gateItems);
  }

  function renderLeechesTab(stage, leeches) {
    if (repairState) {
      const item = repairState.item;
      const mn = (window.VakYatraRecall && typeof window.VakYatraRecall.loadMnemonics === 'function')
        ? (window.VakYatraRecall.loadMnemonics()[item.id] || { keyword: '', link: '' })
        : { keyword: '', link: '' };

      stage.innerHTML = `
        <div style="padding:16px;border-radius:14px;border:1px solid #f59e0b;background:rgba(245,158,11,.06);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:12px;font-weight:800;color:#d97706;">3-Step Leech Repair · Step ${repairState.step} / 3</span>
            <button type="button" id="vkRepairBack" style="font-size:12px;background:transparent;border:none;cursor:pointer;text-decoration:underline;">← All Leeches</button>
          </div>
          ${repairState.step === 1 ? `
            <div style="font-size:26px;font-weight:900;">${esc(item.card.word)}</div>
            <div style="font-size:14px;opacity:.8;margin-top:4px;">${esc(item.card.roman || '')} — <b>${esc(item.card.meaning || 'Check deck meaning')}</b></div>
            ${item.card.example ? `<div style="margin-top:10px;padding:10px;border-radius:10px;background:rgba(148,163,184,.12);font-size:13px;">${esc(item.card.example)}</div>` : ''}
            <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
              <button type="button" id="vkRepAudio" style="padding:9px 14px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">🔊 Normal</button>
              <button type="button" id="vkRepSlow" style="padding:9px 14px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;">🐢 0.7x Slow</button>
              <button type="button" id="vkRepNext1" style="padding:9px 16px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">Step 2: Lock Mnemonic →</button>
            </div>
          ` : repairState.step === 2 ? `
            <div style="font-size:15px;font-weight:800;margin-bottom:8px;">Anchor "${esc(item.card.word)}" (${esc(item.card.meaning)}) with a personal hook:</div>
            <input id="vkMnKey" type="text" value="${esc(mn.keyword || '')}" placeholder="Sound-alike keyword (e.g., task -> taskar)" style="width:100%;padding:9px 11px;border-radius:10px;border:1px solid #94a3b8;background:transparent;margin-bottom:8px;" />
            <input id="vkMnLink" type="text" value="${esc(mn.link || '')}" placeholder="Vivid mental scene connecting keyword to meaning" style="width:100%;padding:9px 11px;border-radius:10px;border:1px solid #94a3b8;background:transparent;margin-bottom:12px;" />
            <button type="button" id="vkRepSaveMn" style="padding:9px 18px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">Save Hook & Go to Step 3 →</button>
          ` : `
            <div style="font-size:14px;margin-bottom:8px;">Final Graduation Check — Type the word for: <b>${esc(item.card.meaning || item.card.word)}</b></div>
            <form id="vkRepCheckForm" style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="vkRepAns" type="text" autocomplete="off" placeholder="Type native script or romanization..." style="flex:1;min-width:190px;padding:10px 12px;border-radius:10px;border:1px solid #94a3b8;background:transparent;" />
              <button type="submit" style="padding:10px 18px;border-radius:10px;border:none;background:#10b981;color:#fff;font-weight:800;cursor:pointer;">Verify & Graduate</button>
            </form>
            ${repairState.msg ? `<div style="margin-top:10px;font-size:13px;font-weight:700;">${esc(repairState.msg)}</div>` : ''}
          `}
        </div>
      `;

      stage.querySelector('#vkRepairBack').addEventListener('click', () => { repairState = null; renderClinic(); });
      if (repairState.step === 1) {
        stage.querySelector('#vkRepAudio').addEventListener('click', () => window.speakText && window.speakText(item.card.word));
        stage.querySelector('#vkRepSlow').addEventListener('click', () => window.vkSpeakSlow && window.vkSpeakSlow(item.card.word));
        stage.querySelector('#vkRepNext1').addEventListener('click', () => { repairState.step = 2; renderLeechesTab(stage, leeches); });
      } else if (repairState.step === 2) {
        stage.querySelector('#vkRepSaveMn').addEventListener('click', () => {
          const kw = stage.querySelector('#vkMnKey').value.trim();
          const lk = stage.querySelector('#vkMnLink').value.trim();
          if ((kw || lk) && window.VakYatraRecall && typeof window.VakYatraRecall.saveMnemonic === 'function') {
            window.VakYatraRecall.saveMnemonic(item.id, kw, lk);
          }
          repairState.step = 3;
          renderLeechesTab(stage, leeches);
        });
      } else {
        stage.querySelector('#vkRepCheckForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const val = stage.querySelector('#vkRepAns').value.trim();
          const ok = window.VakYatraActiveDrills
            ? window.VakYatraActiveDrills.gradeDictationAnswer(val, item.card).pass
            : (val.length > 0 && (val.toLowerCase() === String(item.card.word || '').toLowerCase() || val.toLowerCase() === String(item.card.roman || '').toLowerCase()));
          if (ok) {
            graduateLeechRepair(item.id);
            repairState = null;
            if (typeof window.showToast === 'function') window.showToast('Leech repaired & promoted!');
            renderClinic();
          } else {
            repairState.msg = `Not quite — target is ${item.card.word} ${item.card.roman ? `(${item.card.roman})` : ''}. Try again!`;
            renderLeechesTab(stage, leeches);
          }
        });
      }
      return;
    }

    if (!leeches.length) {
      stage.innerHTML = `<div style="padding:18px;border-radius:12px;border:1px solid #10b981;background:rgba(16,185,129,.08);font-size:13px;">✅ Zero leeches detected in this language. Keep up the clean recall streak!</div>`;
      return;
    }

    stage.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${leeches.slice(0, 20).map((l, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border-radius:12px;border:1px solid rgba(148,163,184,.3);">
            <div>
              <div style="font-weight:800;font-size:15px;">${esc(l.card.word)} <span style="font-weight:500;font-size:13px;opacity:.76;">${esc(l.card.roman || '')} — ${esc(l.card.meaning || '')}</span></div>
              <div style="font-size:11px;color:#ef4444;font-weight:700;margin-top:2px;">${esc(l.reason)}</div>
            </div>
            <button type="button" data-repair-idx="${idx}" style="padding:7px 13px;border-radius:9px;border:none;background:#f59e0b;color:#111827;font-weight:800;cursor:pointer;white-space:nowrap;">🩺 Repair</button>
          </div>
        `).join('')}
      </div>
    `;
    stage.querySelectorAll('[data-repair-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const l = leeches[Number(b.getAttribute('data-repair-idx'))];
        if (l) { repairState = { item: l, step: 1, msg: '' }; renderLeechesTab(stage, leeches); }
      });
    });
  }

  function renderDecayTab(stage, decay) {
    stage.innerHTML = `
      <div style="padding:14px;border-radius:12px;border:1px solid rgba(148,163,184,.3);margin-bottom:12px;">
        <div style="font-size:14px;font-weight:800;">FSRS-Lite Mastered Decay Ladder (7d → 21d → 60d → 180d)</div>
        <div style="font-size:12px;opacity:.78;margin-top:4px;">Total Mastered: <b>${decay.totalMastered}</b> · Stable: <b>${decay.stableCount}</b> · Due for Decay Check: <b>${decay.dueDecay.length}</b></div>
        ${decay.dueDecay.length ? `<button type="button" id="vkLaunchDecayReview" style="margin-top:10px;padding:9px 16px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">⚡ Launch Unified Daily Review</button>` : ''}
      </div>
      ${decay.dueDecay.length ? `
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${decay.dueDecay.slice(0, 15).map((d) => `
            <div style="display:flex;justify-content:space-between;padding:9px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.25);font-size:12px;">
              <span><b>${esc(d.id)}</b> (Interval: ${d.intervalDays}d → Next: ${d.nextLadder}d)</span>
              <span style="color:#f59e0b;font-weight:800;">${d.overdueDays > 0 ? `${d.overdueDays}d overdue` : 'Due today'}</span>
            </div>
          `).join('')}
        </div>
      ` : `<p style="font-size:13px;opacity:.78;">No mastered cards are decaying today.</p>`}
    `;
    const btn = stage.querySelector('#vkLaunchDecayReview');
    if (btn) {
      btn.addEventListener('click', () => {
        closeLeechClinic();
        if (window.VakYatraRecall && typeof window.VakYatraRecall.openRecallStudio === 'function') {
          window.VakYatraRecall.openRecallStudio('daily');
        }
      });
    }
  }

  function renderGateTab(stage, gateItems) {
    const stage1 = gateItems.filter((g) => Number(g.stage || 1) === 1);
    const stage2 = gateItems.filter((g) => Number(g.stage || 1) >= 2);
    stage.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
        <div style="padding:12px;border-radius:12px;border:1px solid #ef4444;background:rgba(239,68,68,.07);">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#dc2626;">Stage 1 · Day+1 Gate</div>
          <div style="font-size:22px;font-weight:900;margin-top:2px;">${stage1.length}</div>
        </div>
        <div style="padding:12px;border-radius:12px;border:1px solid #f59e0b;background:rgba(245,158,11,.08);">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#d97706;">Stage 2 · Day+3 Verify</div>
          <div style="font-size:22px;font-weight:900;margin-top:2px;">${stage2.length}</div>
        </div>
      </div>
      ${gateItems.length ? `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${gateItems.slice(0, 15).map((g) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.25);font-size:13px;">
              <div><b>${esc(g.word || g.id)}</b> — ${esc(g.meaning || '')} <span style="font-size:11px;opacity:.7;">(Stage ${g.stage || 1} · Due ${esc(g.nextDueDate || 'now')})</span></div>
              <button type="button" data-gate-pass="${esc(g.id)}" style="padding:6px 11px;border-radius:8px;border:none;background:#10b981;color:#fff;font-weight:800;cursor:pointer;font-size:11px;">✓ Promote</button>
            </div>
          `).join('')}
        </div>
      ` : `<p style="font-size:13px;opacity:.78;">Error Log Gate is clear! Zero unresolved mistakes.</p>`}
    `;
    stage.querySelectorAll('[data-gate-pass]').forEach((b) => {
      b.addEventListener('click', () => {
        advanceErrorGateStage(b.getAttribute('data-gate-pass'), true);
        renderClinic();
      });
    });
  }

  const api = {
    openLeechClinic,
    closeLeechClinic,
    detectLeeches,
    computeDecaySummary,
    advanceErrorGateStage,
    graduateLeechRepair,
    loadClinicStats
  };

  window.VakYatraLeechClinic = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('leechClinic', api);
  }
})();
