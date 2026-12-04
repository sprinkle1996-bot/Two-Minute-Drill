:root {
  --bg: #0b0e11;
  --surface: #14191f;
  --surface-2: #1c232b;
  --border: #26303b;
  --text: #f1f5f9;
  --muted: #94a3b8;
  --accent: #22c55e;
  --accent-hover: #16a34a;
  --gold: #facc15;
  --orange: #f97316;
  --red: #ef4444;
  --blue: #38bdf8;
  --radius: 12px;
  --font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: var(--font);
  background: var(--bg);
  color: var(--text);
  line-height: 1.4;
  min-height: 100vh;
}

.hidden { display: none !important; }
.muted { color: var(--muted); font-size: 0.86rem; }

/* Broadcast Topbar */
.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(11, 14, 17, 0.94);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}
.topbar-inner {
  max-width: 720px;
  margin: 0 auto;
  padding: 0.6rem 0.9rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  flex-wrap: wrap;
}
.icon-btn {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 50%;
  width: 34px;
  height: 34px;
  cursor: pointer;
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-center { text-align: center; cursor: pointer; }
.brand-title {
  font-weight: 900;
  font-size: 1.05rem;
  letter-spacing: 0.08em;
}
.brand-sub {
  font-size: 0.68rem;
  letter-spacing: 0.12em;
  color: var(--muted);
  font-weight: 700;
  text-transform: uppercase;
}
.nav-pills { display: flex; gap: 0.25rem; flex-wrap: wrap; }
.nav-btn {
  background: transparent;
  border: 1px solid transparent;
  color: var(--muted);
  padding: 0.3rem 0.55rem;
  border-radius: 7px;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.78rem;
}
.nav-btn:hover { color: var(--text); background: var(--surface); }
.nav-btn.active { color: var(--text); background: var(--surface-2); border-color: var(--border); }

/* Main Container */
.container { max-width: 720px; margin: 0 auto; padding: 0.9rem 0.85rem 3rem; }
.view { display: none; }
.view.active { display: block; }

/* Broadcast Scoreboard (Matches 2mindrills layout) */
.broadcast-bug {
  background: #12171d;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.55rem 0.75rem;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
.bug-side { display: flex; align-items: center; gap: 0.6rem; }
.bug-right { justify-content: flex-end; }
.team-stripe {
  width: 4px;
  height: 34px;
  border-radius: 3px;
}
.stripe-user { background: #0ea5e9; }
.stripe-opp { background: #10b981; }
.team-block { display: flex; flex-direction: column; gap: 5px; }
.team-block.right { align-items: flex-end; }
.team-line { display: flex; align-items: center; gap: 0.4rem; }
.team-line.right { justify-content: flex-end; }
.bug-abbr { font-weight: 900; font-size: 1.15rem; letter-spacing: 0.04em; }
.you-tag {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--muted);
  letter-spacing: 0.06em;
}
.poss-ball { font-size: 0.75rem; }
.to-bars { display: flex; gap: 4px; }
.to-bar {
  width: 14px;
  height: 3px;
  border-radius: 2px;
  background: var(--gold);
}
.to-bar.used { background: #2d3748; }

.bug-center {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}
.bug-score {
  font-size: 1.75rem;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}
.bug-clock-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.05;
}
.bug-qtr { font-size: 0.72rem; font-weight: 800; color: var(--muted); }
.bug-clock {
  font-size: 1.25rem;
  font-weight: 900;
  color: #4ade80;
  font-variant-numeric: tabular-nums;
}

/* Compact Era Strip */
.era-strip {
  background: rgba(250, 204, 21, 0.08);
  border: 1px solid rgba(250, 204, 21, 0.25);
  border-radius: 8px;
  padding: 0.35rem 0.7rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  margin-bottom: 0.55rem;
}
.era-strip strong { color: var(--gold); margin-right: 0.4rem; }
.era-rules-drawer {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.75rem;
  margin-bottom: 0.55rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.5rem;
}
.rule-pill-box { background: var(--surface-2); padding: 0.45rem 0.6rem; border-radius: 7px; font-size: 0.78rem; }
.rule-pill-box span { display: block; font-size: 0.66rem; color: var(--muted); text-transform: uppercase; }

/* Vertical All-22 Field Stage */
.field-stage {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #2b3e33;
  background: #143d26;
  margin-bottom: 0.65rem;
}
.field-hud-top {
  position: absolute;
  top: 8px;
  left: 10px;
  right: 10px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
  z-index: 5;
}
.hud-situation {
  background: rgba(11, 14, 17, 0.78);
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
  font-size: 0.82rem;
  font-weight: 800;
  color: #f8fafc;
}
.matchup-legend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  background: rgba(11, 14, 17, 0.68);
  padding: 0.18rem 0.5rem;
  border-radius: 6px;
  font-size: 0.7rem;
  color: #cbd5e1;
  font-weight: 600;
}
.legend-grad {
  width: 42px;
  height: 6px;
  border-radius: 999px;
  background: linear-gradient(90deg, #ef4444, #facc15, #22c55e);
}
.hud-right { display: flex; gap: 5px; }
.hud-pill {
  background: rgba(11, 14, 17, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 0.22rem 0.55rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--gold);
}
.hud-wp { color: #e2e8f0; }
.hud-wp strong { color: #4ade80; }

#field-canvas {
  width: 100%;
  height: auto;
  display: block;
  cursor: pointer;
}

/* Post-Play Feedback & Critique Card (Matches 2mindrills) */
.feedback-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.85rem 1rem;
  margin-bottom: 0.75rem;
}
.fb-yd-head {
  font-size: 0.92rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  margin-bottom: 0.35rem;
}
.fb-row { display: flex; gap: 0.75rem; align-items: flex-start; }
.fb-delta-box {
  min-width: 34px;
  height: 34px;
  border-radius: 7px;
  background: #273240;
  color: #e2e8f0;
  font-weight: 900;
  font-size: 0.82rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.fb-delta-box.pos { background: rgba(34, 197, 94, 0.22); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.4); }
.fb-delta-box.neg { background: rgba(239, 68, 68, 0.22); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.4); }
.fb-delta-box.neu { background: rgba(250, 204, 21, 0.2); color: #facc15; border: 1px solid rgba(250, 204, 21, 0.35); }
.fb-desc { font-size: 0.92rem; font-weight: 700; color: var(--text); }
.fb-wp-line { font-size: 0.8rem; color: var(--muted); margin-top: 0.2rem; }

.fb-critique {
  margin-top: 0.7rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--border);
}
.crit-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.86rem;
  font-weight: 700;
  margin-bottom: 0.3rem;
}
.crit-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  font-size: 0.76rem;
  font-weight: 900;
}
.crit-green { background: #16a34a; color: #fff; }
.crit-yellow { background: #ca8a04; color: #fff; }
.crit-orange { background: #ea580c; color: #fff; }
.crit-red { background: #dc2626; color: #fff; }
.crit-body { font-size: 0.82rem; color: var(--muted); line-height: 1.45; }

/* YOUR CALL Console */
.console-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 0.85rem;
  margin-bottom: 0.85rem;
}
.your-call-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.65rem;
}
.yc-title { font-weight: 900; font-size: 0.95rem; letter-spacing: 0.05em; margin-right: 0.6rem; }
.yc-spot { font-size: 0.82rem; color: var(--muted); font-weight: 600; }
.btn-drawing {
  background: var(--surface-2);
  color: var(--muted);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 0.3rem 0.8rem;
  font-size: 0.78rem;
  font-weight: 800;
  cursor: pointer;
}
.btn-drawing.active { background: var(--gold); color: #111827; border-color: var(--gold); }

.tempo-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-bottom: 0.65rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--border);
}
.tempo-group, .clock-actions { display: flex; gap: 0.3rem; flex-wrap: wrap; }
.chip {
  background: var(--surface-2);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 0.28rem 0.58rem;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}
.chip.active { background: var(--accent); color: #052e16; border-color: var(--accent); }
.chip-warn { border-color: rgba(250, 204, 21, 0.5); color: var(--gold); }
.chip:disabled { opacity: 0.35; cursor: not-allowed; }

.cat-tabs { display: flex; gap: 0.35rem; margin-bottom: 0.65rem; flex-wrap: wrap; }
.cat-tab {
  flex: 1;
  min-width: 65px;
  background: var(--surface-2);
  color: var(--muted);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.4rem;
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
}
.cat-tab.active { background: var(--blue); color: #082f49; border-color: var(--blue); }

.route-bar {
  background: var(--surface-2);
  border-radius: 9px;
  padding: 0.55rem 0.65rem;
  margin-bottom: 0.65rem;
}
.route-bar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  font-size: 0.74rem;
  color: var(--muted);
  margin-bottom: 0.45rem;
}
.route-toggles { display: flex; gap: 0.65rem; }
.receivers-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.4rem;
}
.rec-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.42rem 0.55rem;
  cursor: pointer;
  font-size: 0.76rem;
}
.rec-card.selected { border-color: var(--gold); background: rgba(250, 204, 21, 0.08); }
.rec-name { font-weight: 700; display: flex; justify-content: space-between; align-items: center; }
.rec-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.rec-meta { color: var(--muted); font-size: 0.7rem; margin-top: 0.15rem; }

.plays-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(155px, 1fr));
  gap: 0.45rem;
}
.play-btn {
  text-align: left;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 0.55rem 0.68rem;
  color: var(--text);
  cursor: pointer;
  transition: border-color 0.12s, transform 0.1s;
}
.play-btn:hover { border-color: var(--accent); transform: translateY(-1px); }
.play-btn strong { display: block; font-size: 0.84rem; margin-bottom: 0.15rem; }
.play-btn span { display: block; font-size: 0.72rem; color: var(--muted); }

/* Shared Buttons, Pills, Home, Archive, Results & Report Card */
.pill { display: inline-flex; align-items: center; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
.pill-accent { background: rgba(34, 197, 94, 0.18); color: #4ade80; }
.pill-muted { background: var(--surface-2); color: var(--muted); }
.pill-era { background: rgba(250, 204, 21, 0.15); color: var(--gold); }

.btn { border: none; border-radius: 9px; padding: 0.6rem 1.05rem; font-weight: 700; font-size: 0.88rem; cursor: pointer; }
.btn-lg { padding: 0.8rem 1.3rem; font-size: 0.96rem; }
.btn-sm { padding: 0.4rem 0.8rem; font-size: 0.78rem; }
.btn-primary { background: var(--accent); color: #052e16; }
.btn-primary:hover { background: var(--accent-hover); }
.btn-secondary { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
.btn-accent { background: var(--blue); color: #082f49; }
.btn-link { background: none; border: none; color: var(--blue); font-size: 0.76rem; font-weight: 700; cursor: pointer; }

.hero-card { background: linear-gradient(145deg, #161d24, #101419); border: 1px solid var(--border); border-radius: 14px; padding: 1.4rem; margin-bottom: 1.25rem; }
.hero-meta { display: flex; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 0.6rem; }
.hero-title { font-size: 1.45rem; font-weight: 800; margin-bottom: 0.3rem; }
.hero-sub { color: var(--muted); font-size: 0.86rem; margin-bottom: 0.9rem; }
.hero-stats-row { display: flex; gap: 0.55rem; flex-wrap: wrap; margin-bottom: 1.1rem; }
.snap-chip { background: var(--surface-2); border: 1px solid var(--border); padding: 0.38rem 0.65rem; border-radius: 8px; font-size: 0.8rem; font-weight: 600; }
.hero-actions { display: flex; gap: 0.65rem; flex-wrap: wrap; }

.section-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); font-weight: 700; margin: 1.1rem 0 0.55rem; }
.week-strip { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.4rem; margin-bottom: 1rem; }
.day-box { background: var(--surface); border: 1px solid var(--border); border-radius: 9px; padding: 0.45rem 0.2rem; text-align: center; font-size: 0.74rem; }
.day-box.done { border-color: var(--accent); background: rgba(34, 197, 94, 0.12); }
.day-box strong { display: block; font-size: 0.84rem; margin-top: 0.12rem; }

.mode-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
.mode-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; display: flex; gap: 0.75rem; cursor: pointer; transition: 0.15s; }
.mode-card:hover { border-color: var(--accent); transform: translateY(-2px); }
.mode-icon { font-size: 1.5rem; }
.mode-body h3 { font-size: 0.95rem; margin-bottom: 0.2rem; }
.mode-body p { font-size: 0.78rem; color: var(--muted); margin-bottom: 0.4rem; }
.mode-stat { font-size: 0.75rem; color: var(--accent); font-weight: 700; }

.def-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; }
.def-footer { margin-top: 0.65rem; text-align: right; }
.pat-console { text-align: center; padding: 0.6rem 0; }
.pat-sub { color: var(--gold); font-size: 0.82rem; margin: 0.3rem 0 0.9rem; }
.pat-buttons { display: flex; justify-content: center; gap: 0.55rem; flex-wrap: wrap; }

.log-card, .results-card, .report-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 1rem; }
.log-header { display: flex; justify-content: space-between; margin-bottom: 0.55rem; font-size: 0.86rem; }
.log-list { display: flex; flex-direction: column; gap: 0.4rem; max-height: 240px; overflow-y: auto; }
.log-item { background: var(--surface-2); border-radius: 7px; padding: 0.5rem 0.68rem; font-size: 0.79rem; display: flex; justify-content: space-between; gap: 0.6rem; align-items: center; }

.results-banner { display: inline-block; font-weight: 900; font-size: 0.8rem; letter-spacing: 0.08em; padding: 0.28rem 0.7rem; border-radius: 999px; margin-bottom: 0.55rem; }
.results-banner.win { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
.results-banner.loss { background: rgba(239, 68, 68, 0.2); color: #f87171; }
.res-subtitle { color: var(--muted); margin-bottom: 1rem; font-size: 0.88rem; }
.res-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.55rem; margin: 0.85rem 0; }
.metric-box { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: 0.65rem; text-align: center; }
.metric-label { display: block; font-size: 0.7rem; color: var(--muted); text-transform: uppercase; }
.metric-val { font-size: 1.15rem; font-weight: 800; }
.emoji-grid-box { background: var(--surface-2); border-radius: 9px; padding: 0.8rem; text-align: center; margin: 0.85rem 0; }
.emoji-grid { font-size: 1.3rem; letter-spacing: 0.14rem; margin-bottom: 0.55rem; }
.history-compare { background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 9px; padding: 0.8rem; margin-bottom: 1rem; font-size: 0.84rem; }
.history-compare h4 { color: var(--blue); margin-bottom: 0.25rem; }
.results-actions, .report-actions { display: flex; gap: 0.55rem; flex-wrap: wrap; margin-top: 0.85rem; }

.archive-header { margin-bottom: 0.85rem; }
.archive-header p { color: var(--muted); margin: 0.2rem 0 0.75rem; font-size: 0.86rem; }
.filter-row { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.select-input { background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 0.42rem 0.65rem; font-size: 0.8rem; }
.archive-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0.65rem; }
.archive-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 0.9rem; cursor: pointer; }
.archive-card:hover { border-color: var(--accent); }
.archive-card h4 { font-size: 0.92rem; margin: 0.35rem 0 0.2rem; }
.archive-card p { font-size: 0.78rem; color: var(--muted); }

.report-top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.gpa-circle { width: 60px; height: 60px; border-radius: 50%; background: rgba(34, 197, 94, 0.18); border: 2px solid var(--accent); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; font-weight: 900; color: #4ade80; }
.badges-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 0.55rem; margin: 0.6rem 0 1.1rem; }
.badge-item { background: var(--surface-2); border: 1px solid var(--border); border-radius: 9px; padding: 0.68rem; opacity: 0.48; }
.badge-item.unlocked { opacity: 1; border-color: var(--gold); }
.badge-item strong { display: block; font-size: 0.84rem; }
.badge-item span { font-size: 0.74rem; color: var(--muted); }
.coach-comps { display: flex; gap: 0.45rem; flex-wrap: wrap; margin: 0.45rem 0 1.1rem; }
