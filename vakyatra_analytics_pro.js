/* VakYatra Batch 5: Analytics Pro Telemetry Layer (v29)
 * Ported from VerbaVia analytics-pro.js for all 9 Indian languages:
 *  - 14-Day Review Workload Forecast (SM-2 due dates + Error Log Gate D+1/D+3 dates)
 *  - 6-Stage Retention Funnel (New, Learning, Stabilizing, Mastered, Decaying, Leeches)
 *  - 12-Week Activity Heatmap
 *  - Unified Skill Lab Telemetry (Dictation, 60s Blitz, Weak-Verb Sniper, Leech Clinic,
 *    Confusables, Graded Micro-Readers, Shadowing Coach, Essay/Speaking Coach & Diplomas)
 */
(function () {
  'use strict';

  const LANG_NAMES = {
    all: 'All Languages',
    hi: 'Hindi',
    ta: 'Tamil',
    te: 'Telugu',
    kn: 'Kannada',
    ml: 'Malayalam',
    sa: 'Sanskrit',
    bn: 'Bengali',
    mr: 'Marathi',
    ur: 'Urdu'
  };

  let scopeLang = 'current'; // 'current' | 'all'

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function localDateISO(ms) {
    const d = new Date(ms || Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function startOfLocalDayMs(ms) {
    const d = new Date(ms || Date.now());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function getSrs() {
    return (typeof srsStore !== 'undefined' && srsStore) ? srsStore : (window.srsStore || {});
  }

  function getState() {
    return (typeof state !== 'undefined' && state) ? state : (window.state || {});
  }

  function getDeck() {
    try {
      if (typeof window.getFilteredVocab === 'function') {
        const list = window.getFilteredVocab();
        if (Array.isArray(list)) return list;
      }
    } catch {}
    return [];
  }

  function matchesLang(id, langFilter) {
    if (!langFilter || langFilter === 'all') return true;
    const s = String(id || '');
    return s.includes(':') ? s.startsWith(langFilter + ':') : true;
  }

  // ---- Pure Analytics Calculators (Unit-Tested in VM) ----
  function build14DayForecast(srsObj, errorLogObj, nowMs, langFilter) {
    const srs = srsObj || getSrs();
    const errLog = errorLogObj || ((getState().retentionState && getState().retentionState.errorLog) || {});
    const now = Number(nowMs || Date.now());
    const day0 = startOfLocalDayMs(now);
    const dayMs = 86400000;
    const buckets = [];
    const byIso = new Map();

    for (let i = 0; i < 14; i++) {
      const ms = day0 + i * dayMs;
      const iso = localDateISO(ms);
      const label = i === 0 ? 'Today' : (i === 1 ? 'Tmrw' : new Date(ms).toLocaleDateString('en-US', { weekday: 'short' }));
      const row = { dayOffset: i, iso, label, srsDue: 0, gateDue: 0, total: 0 };
      buckets.push(row);
      byIso.set(iso, row);
    }

    Object.entries(srs).forEach(([id, rec]) => {
      if (!matchesLang(id, langFilter)) return;
      if (!Array.isArray(rec) || rec.length < 4) return;
      const dueMs = Number(rec[3] || 0) * 60000;
      if (!dueMs) return;
      const offset = Math.floor((startOfLocalDayMs(dueMs) - day0) / dayMs);
      if (offset <= 0) {
        buckets[0].srsDue++;
        buckets[0].total++;
      } else if (offset < 14) {
        buckets[offset].srsDue++;
        buckets[offset].total++;
      }
    });

    const todayIso = buckets[0].iso;
    Object.entries(errLog).forEach(([id, e]) => {
      if (!e || e.resolved) return;
      if (langFilter && langFilter !== 'all' && e.lang && e.lang !== langFilter) return;
      if (!matchesLang(id, langFilter)) return;
      const dueIso = String(e.nextDueDate || todayIso);
      const target = dueIso <= todayIso ? buckets[0] : byIso.get(dueIso);
      if (target) {
        target.gateDue++;
        target.total++;
      }
    });

    const maxTotal = Math.max(1, ...buckets.map((b) => b.total));
    const total14d = buckets.reduce((s, b) => s + b.total, 0);
    return { days: buckets, maxTotal, total14d, dueToday: buckets[0].total };
  }

  function computeRetentionFunnel(srsObj, errorLogObj, deckList, nowMinVal, langFilter) {
    const srs = srsObj || getSrs();
    const errLog = errorLogObj || ((getState().retentionState && getState().retentionState.errorLog) || {});
    const nowM = Number(nowMinVal || (typeof window.nowMin === 'function' ? window.nowMin() : Math.floor(Date.now() / 60000)));
    const deck = Array.isArray(deckList) ? deckList : [];

    let learning = 0;
    let stabilizing = 0;
    let mastered = 0;
    let decaying = 0;
    let leeches = 0;
    let tracked = 0;

    Object.entries(srs).forEach(([id, rec]) => {
      if (!matchesLang(id, langFilter)) return;
      if (!Array.isArray(rec) || rec.length < 4) return;
      tracked++;
      const ease = Number(rec[0] ?? 250);
      const interval = Number(rec[1] ?? 0);
      const reps = Number(rec[2] ?? 0);
      const dueM = Number(rec[3] ?? 0);

      if (ease <= 195 || (reps <= 1 && ease < 225)) leeches++;

      if (reps >= 3 || interval >= 7) {
        if (dueM <= nowM) decaying++;
        else mastered++;
      } else if (reps >= 1) {
        stabilizing++;
      } else {
        learning++;
      }
    });

    let activeGate = 0;
    Object.entries(errLog).forEach(([id, e]) => {
      if (!e || e.resolved) return;
      if (langFilter && langFilter !== 'all' && e.lang && e.lang !== langFilter) return;
      if (!matchesLang(id, langFilter)) return;
      activeGate++;
    });

    const newCards = Math.max(0, deck.length - tracked);
    const masteryPct = deck.length ? Math.round(((mastered + decaying) / deck.length) * 100) : (tracked ? Math.round(((mastered + decaying) / tracked) * 100) : 0);

    return {
      deckTotal: deck.length,
      tracked,
      newCards,
      learning,
      stabilizing,
      mastered,
      decaying,
      leeches,
      activeGate,
      masteryPct
    };
  }

  function build12WeekHeatmap(dailyLogObj, nowMs) {
    const log = dailyLogObj || safeReadJSON('vk_daily_log_v1', safeReadJSON('vakyatra_daily_log', {})) || {};
    const day0 = startOfLocalDayMs(nowMs || Date.now());
    const dayMs = 86400000;
    const totalDays = 84; // 12 weeks
    const cells = [];
    let activeDays = 0;
    let totalReviews = 0;

    for (let i = totalDays - 1; i >= 0; i--) {
      const iso = localDateISO(day0 - i * dayMs);
      const rawVal = log[iso];
      const count = typeof rawVal === 'number'
        ? rawVal
        : (rawVal && typeof rawVal === 'object' ? Number(rawVal.reviews || rawVal.count || rawVal.total || 0) : 0);
      if (count > 0) activeDays++;
      totalReviews += count;
      const level = count === 0 ? 0 : (count < 10 ? 1 : (count < 25 ? 2 : (count < 50 ? 3 : 4)));
      cells.push({ iso, count, level });
    }

    // Current consecutive streak ending today (or yesterday)
    let streak = 0;
    for (let i = cells.length - 1; i >= 0; i--) {
      if (cells[i].count > 0) streak++;
      else if (i === cells.length - 1) continue; // grace if user hasn't reviewed yet today
      else break;
    }

    return { cells, activeDays, totalReviews, streak };
  }

  function collectSkillLabTelemetry() {
    const drills = safeReadJSON('vk_active_drills_v1', {
      dictation: { attempts: 0, correct: 0, bestStreak: 0 },
      blitz: { games: 0, bestScore: 0, totalCorrect: 0, totalAnswered: 0 },
      sniper: { attempts: 0, correct: 0, bestStreak: 0 }
    });
    const leech = safeReadJSON('vk_leech_clinic_v1', { repaired: 0, decayReviewed: 0 });
    const conf = safeReadJSON('vk_confusables_v1', {});
    const readers = safeReadJSON('vk_graded_readers_v1', { completed: {}, wordsGlossed: 0 });
    const shadow = safeReadJSON('vk_shadowing_v1', { attempts: 0, totalScore: 0, bestScore: 0, passed: 0 });
    const coach = safeReadJSON('vk_exam_coach_v1', { essays: [], speaking: [], diplomas: [] });

    const confTotals = Object.values(conf || {}).reduce((acc, r) => {
      acc.seen += Number(r && r.seen || 0);
      acc.correct += Number(r && r.correct || 0);
      return acc;
    }, { seen: 0, correct: 0 });

    const dictAcc = drills.dictation.attempts ? Math.round((drills.dictation.correct / drills.dictation.attempts) * 100) : null;
    const sniperAcc = drills.sniper.attempts ? Math.round((drills.sniper.correct / drills.sniper.attempts) * 100) : null;
    const confAcc = confTotals.seen ? Math.round((confTotals.correct / confTotals.seen) * 100) : null;
    const shadowAvg = shadow.attempts ? Math.round(shadow.totalScore / shadow.attempts) : null;
    const essays = Array.isArray(coach.essays) ? coach.essays : [];
    const speaking = Array.isArray(coach.speaking) ? coach.speaking : [];
    const diplomas = Array.isArray(coach.diplomas) ? coach.diplomas : [];
    const avgEssay = essays.length ? Math.round(essays.reduce((s, e) => s + Number(e.score || 0), 0) / essays.length) : null;
    const avgSpeak = speaking.length ? Math.round(speaking.reduce((s, x) => s + Number(x.score || 0), 0) / speaking.length) : null;

    return {
      dictation: { ...drills.dictation, accPct: dictAcc },
      blitz: { ...drills.blitz },
      sniper: { ...drills.sniper, accPct: sniperAcc },
      leechRepaired: Number(leech.repaired || 0),
      confusables: { ...confTotals, accPct: confAcc },
      readersCompleted: Object.keys((readers && readers.completed) || {}).length,
      wordsGlossed: Number(readers && readers.wordsGlossed || 0),
      shadowing: { ...shadow, avgScore: shadowAvg },
      essaysCount: essays.length,
      avgEssayScore: avgEssay,
      speakingCount: speaking.length,
      avgSpeakingScore: avgSpeak,
      diplomasCount: diplomas.length
    };
  }

  function collectAnalyticsSnapshot(opts = {}) {
    const langFilter = opts.langFilter || 'all';
    const nowMs = opts.nowMs || Date.now();
    const srs = opts.srs || getSrs();
    const errLog = opts.errorLog || ((getState().retentionState && getState().retentionState.errorLog) || {});
    const deck = opts.deck || getDeck();
    return {
      langFilter,
      forecast: build14DayForecast(srs, errLog, nowMs, langFilter),
      funnel: computeRetentionFunnel(srs, errLog, deck, Math.floor(nowMs / 60000), langFilter),
      heatmap: build12WeekHeatmap(opts.dailyLog, nowMs),
      telemetry: collectSkillLabTelemetry()
    };
  }

  function heatColor(level) {
    return ['rgba(148,163,184,.18)', '#99f6e4', '#2dd4bf', '#0d9488', '#0f766e'][level] || 'rgba(148,163,184,.18)';
  }

  // ---- Modal & UI ----
  function ensureModal() {
    let bd = document.getElementById('vkAnalyticsProModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkAnalyticsProModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'VakYatra Analytics Pro');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkAnalyticsProBody" style="max-width:860px;"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeAnalyticsPro(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeAnalyticsPro() {
    const bd = document.getElementById('vkAnalyticsProModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkAnalyticsProModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openAnalyticsPro() {
    if (typeof document === 'undefined') return;
    const bd = ensureModal();
    renderModal();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkAnalyticsProModal', bd, { lockScroll: true, onEscape: closeAnalyticsPro });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderModal() {
    const root = document.getElementById('vkAnalyticsProBody');
    if (!root) return;
    const curLang = getState().langId || 'hi';
    const langFilter = scopeLang === 'all' ? 'all' : curLang;
    const snap = collectAnalyticsSnapshot({ langFilter });
    const f = snap.funnel;
    const fc = snap.forecast;
    const hm = snap.heatmap;
    const t = snap.telemetry;

    const kpi = (label, val, sub, accent) => `
      <div style="padding:11px 13px;border-radius:12px;border:1px solid rgba(148,163,184,.28);background:rgba(148,163,184,.05);">
        <div style="font-size:10px;font-weight:800;text-transform:uppercase;opacity:.72;">${esc(label)}</div>
        <div style="font-size:22px;font-weight:900;color:${accent || 'inherit'};margin-top:2px;">${esc(val)}</div>
        <div style="font-size:11px;opacity:.74;margin-top:2px;">${esc(sub)}</div>
      </div>
    `;

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">📊 Analytics Pro Telemetry</h2>
          <div style="font-size:11px;opacity:.75;margin-top:2px;">Scope: <b>${esc(LANG_NAMES[langFilter] || langFilter.toUpperCase())}</b> · 14-day workload forecast, retention funnel, 12-week heatmap & Skill Lab stats</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" id="vkApScopeBtn" style="padding:6px 11px;border-radius:9px;border:1px solid #0f766e;background:${scopeLang === 'all' ? '#0f766e' : 'transparent'};color:${scopeLang === 'all' ? '#fff' : 'inherit'};font-size:11px;font-weight:800;cursor:pointer;">${scopeLang === 'all' ? 'All 9 Languages' : `Current (${curLang.toUpperCase()})`}</button>
          <button type="button" id="vkApClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin:14px 0;">
        ${kpi('Due Today', fc.dueToday, `14-day load: ${fc.total14d}`, fc.dueToday > 0 ? '#f59e0b' : '#10b981')}
        ${kpi('Mastered Pool', f.mastered + f.decaying, `${f.masteryPct}% of active deck`, '#0d9488')}
        ${kpi('Error Gate + Leeches', `${f.activeGate} / ${f.leeches}`, 'Gate active / Low-ease', (f.activeGate + f.leeches) > 0 ? '#ef4444' : '#10b981')}
        ${kpi('12-Week Streak', `${hm.streak}d`, `${hm.activeDays}/84 active days`, '#6366f1')}
      </div>

      <div style="padding:13px;border-radius:13px;border:1px solid rgba(148,163,184,.28);margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="font-size:13px;font-weight:800;">📅 14-Day Workload Forecast</span>
          <span style="font-size:11px;opacity:.75;">Teal = SRS Due · Red = Error Gate</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(14,1fr);gap:5px;align-items:end;height:96px;padding-top:8px;">
          ${fc.days.map((d) => {
            const hPct = Math.max(d.total > 0 ? 10 : 3, Math.round((d.total / fc.maxTotal) * 100));
            const gateH = d.total > 0 ? Math.round((d.gateDue / d.total) * 100) : 0;
            return `
              <div title="${esc(d.iso)}: ${d.srsDue} SRS + ${d.gateDue} Gate" style="display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;gap:3px;">
                <span style="font-size:9px;font-weight:800;opacity:.78;">${d.total || ''}</span>
                <div style="width:100%;height:${hPct}%;border-radius:5px 5px 2px 2px;background:#0d9488;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;">
                  ${gateH > 0 ? `<div style="width:100%;height:${gateH}%;background:#ef4444;"></div>` : ''}
                </div>
                <span style="font-size:9px;opacity:.72;">${esc(d.label.slice(0, 3))}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:12px;">
        <div style="padding:13px;border-radius:13px;border:1px solid rgba(148,163,184,.28);">
          <div style="font-size:13px;font-weight:800;margin-bottom:8px;">🧬 Retention Funnel</div>
          ${[
            ['New (Unseen)', f.newCards, '#94a3b8'],
            ['Learning (Rep 0)', f.learning, '#f59e0b'],
            ['Stabilizing (Rep 1–2)', f.stabilizing, '#6366f1'],
            ['Mastered (Stable)', f.mastered, '#10b981'],
            ['Decaying (Check Due)', f.decaying, '#ef4444']
          ].map(([lbl, val, col]) => {
            const denom = Math.max(1, f.deckTotal || f.tracked);
            const pct = Math.min(100, Math.round((val / denom) * 100));
            return `
              <div style="margin-bottom:7px;">
                <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:2px;">
                  <span>${esc(lbl)}</span><span>${val} (${pct}%)</span>
                </div>
                <div style="height:6px;border-radius:99px;background:rgba(148,163,184,.2);overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${col};"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="padding:13px;border-radius:13px;border:1px solid rgba(148,163,184,.28);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:13px;font-weight:800;">🟩 12-Week Activity Heatmap</span>
            <span style="font-size:11px;opacity:.75;">${hm.totalReviews} reviews</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(14,1fr);gap:4px;">
            ${hm.cells.map((c) => `<div title="${esc(c.iso)}: ${c.count} reviews" style="aspect-ratio:1/1;border-radius:3px;background:${heatColor(c.level)};"></div>`).join('')}
          </div>
        </div>
      </div>

      <div style="padding:13px;border-radius:13px;border:1px solid rgba(148,163,184,.28);">
        <div style="font-size:13px;font-weight:800;margin-bottom:9px;">🧪 Skill Lab Telemetry (Synced across devices)</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:8px;font-size:12px;">
          <div style="padding:9px;border-radius:10px;background:rgba(99,102,241,.07);"><b>🎧 Dictation:</b> ${t.dictation.accPct !== null ? `${t.dictation.accPct}%` : '—'} (${t.dictation.correct}/${t.dictation.attempts}) · Best ${t.dictation.bestStreak}</div>
          <div style="padding:9px;border-radius:10px;background:rgba(245,158,11,.08);"><b>⚡ 60s Blitz:</b> Best ${t.blitz.bestScore} (${t.blitz.games} games)</div>
          <div style="padding:9px;border-radius:10px;background:rgba(15,118,110,.08);"><b>🎯 Verb Sniper:</b> ${t.sniper.accPct !== null ? `${t.sniper.accPct}%` : '—'} (${t.sniper.correct}/${t.sniper.attempts})</div>
          <div style="padding:9px;border-radius:10px;background:rgba(239,68,68,.07);"><b>🩺 Leeches Repaired:</b> ${t.leechRepaired}</div>
          <div style="padding:9px;border-radius:10px;background:rgba(16,185,129,.08);"><b>⚖️ Confusables:</b> ${t.confusables.accPct !== null ? `${t.confusables.accPct}%` : '—'} (${t.confusables.correct}/${t.confusables.seen})</div>
          <div style="padding:9px;border-radius:10px;background:rgba(99,102,241,.07);"><b>📖 Micro-Readers:</b> ${t.readersCompleted} done · ${t.wordsGlossed} glossed</div>
          <div style="padding:9px;border-radius:10px;background:rgba(15,118,110,.08);"><b>🎙️ Shadowing:</b> Avg ${t.shadowing.avgScore !== null ? `${t.shadowing.avgScore}%` : '—'} · Best ${t.shadowing.bestScore}%</div>
          <div style="padding:9px;border-radius:10px;background:rgba(245,158,11,.08);"><b>✍️ Essays & 🎓 Diplomas:</b> ${t.essaysCount} essays (${t.avgEssayScore ?? '—'}%) · ${t.diplomasCount} SVG</div>
        </div>
      </div>
    `;

    root.querySelector('#vkApClose').addEventListener('click', closeAnalyticsPro);
    root.querySelector('#vkApScopeBtn').addEventListener('click', () => {
      scopeLang = scopeLang === 'all' ? 'current' : 'all';
      renderModal();
    });
  }

  const api = {
    build14DayForecast,
    computeRetentionFunnel,
    build12WeekHeatmap,
    collectSkillLabTelemetry,
    collectAnalyticsSnapshot,
    openAnalyticsPro,
    closeAnalyticsPro
  };

  window.VakYatraAnalyticsPro = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('analyticsPro', api);
  }
})();
