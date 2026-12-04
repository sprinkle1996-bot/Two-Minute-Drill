/* ==========================================================================
   TWO-MINUTE DRILL (2001–2026) — 22-PLAYER LIVE PLAY ENGINE & SNAP BUTTON
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "tmd_25yr_stats_v1";
  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => {
    const el = $(id);
    if (el) el.addEventListener(ev, fn);
  };

  // Inject sticky Snap Bar styles automatically so they work even if styles.css is cached
  function injectSnapStyles() {
    if ($("tmd-snap-styles")) return;
    const style = document.createElement("style");
    style.id = "tmd-snap-styles";
    style.textContent = `
      #view-game { padding-bottom: 90px !important; }
      .play-btn.selected {
        border-color: #facc15 !important;
        background: rgba(250, 204, 21, 0.15) !important;
        box-shadow: 0 0 0 1px #facc15 !important;
      }
      .quick-snap-bar {
        position: fixed; bottom: 0; left: 0; right: 0; z-index: 95;
        background: rgba(11, 14, 17, 0.96); backdrop-filter: blur(10px);
        border-top: 1px solid #26303b; padding: 0.65rem 0.9rem;
      }
      .quick-snap-inner {
        max-width: 720px; margin: 0 auto;
        display: flex; align-items: center; justify-content: space-between; gap: 0.65rem;
      }
      .snap-play-info { min-width: 0; flex: 1; }
      .snap-play-info small {
        display: block; font-size: 0.68rem; color: #94a3b8;
        text-transform: uppercase; letter-spacing: 0.06em;
      }
      .snap-play-info strong {
        display: block; font-size: 0.95rem; color: #facc15;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .snap-actions { display: flex; align-items: center; gap: 0.45rem; }
      .btn-snap {
        background: #22c55e; color: #052e16; border: none; border-radius: 10px;
        padding: 0.7rem 1.35rem; font-weight: 900; font-size: 0.96rem;
        letter-spacing: 0.03em; cursor: pointer;
        box-shadow: 0 4px 16px rgba(34, 197, 94, 0.38);
      }
      .btn-snap:hover { background: #16a34a; }
      .btn-snap:disabled { opacity: 0.55; cursor: not-allowed; }
      .crit-line { display: flex; align-items: flex-start; gap: 0.45rem; font-size: 0.84rem; margin-bottom: 0.32rem; }
    `;
    document.head.appendChild(style);
  }

  function showInitError(msg) {
    if ($("home-daily-title")) $("home-daily-title").textContent = "Error: " + msg;
    if ($("home-daily-sub")) $("home-daily-sub").textContent = "Verify rules.js and scenarios.js are in the root folder and hard-refresh.";
  }

  // -------------------- PERSISTENT STATS --------------------
  function defaultStats() {
    return {
      dailyCompleted: {}, streak: 0, lastDailyDate: null, survivorBest: 0,
      bossWins: 0, bossLosses: 0, totalDrives: 0, totalWins: 0,
      beatRealCoachCount: 0, scores: [], coachTallies: {}, badges: {}, history: []
    };
  }
  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...defaultStats(), ...JSON.parse(raw) } : defaultStats();
    } catch { return defaultStats(); }
  }
  let playerStats = loadStats();
  function saveStats() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(playerStats)); } catch {} }

  // -------------------- PLAYBOOK (27 PLAYS) --------------------
  const OFFENSE_PLAYS = [
    // PASS
    { id: "slants", cat: "pass", name: "Quick Slants", desc: "Fast timing · Beats Blitz", airYds: 6, yac: 4, comp: 0.71, intRate: 0.028, sackRate: 0.03, oob: 0.08, time: 5, beats: ["Zone Blitz", "Cover 0 Blitz"], weak: ["Nickel Cover 2", "Loaded Box"] },
    { id: "stick", cat: "pass", name: "Stick / Flat", desc: "High % checkdown · Sideline option", airYds: 4, yac: 3, comp: 0.76, intRate: 0.015, sackRate: 0.03, oob: 0.42, time: 5, beats: ["Cover 4 Shell", "Zone Blitz", "Prevent"], weak: ["Sideline Cloud"] },
    { id: "mesh", cat: "pass", name: "Mesh / Drag", desc: "Crossers vs Man · High YAC", airYds: 5, yac: 6, comp: 0.70, intRate: 0.02, sackRate: 0.05, oob: 0.12, time: 6, beats: ["Zone Blitz", "Cover 0 Blitz", "Cover 3"], weak: ["Nickel Cover 2"] },
    { id: "quick_out", cat: "pass", name: "Quick Out", desc: "Sideline clock-stopper", airYds: 8, yac: 2, comp: 0.65, intRate: 0.036, sackRate: 0.04, oob: 0.76, time: 5, beats: ["Cover 4 Shell", "Prevent", "Cover 3"], weak: ["Sideline Cloud", "Nickel Cover 2"] },
    { id: "curl", cat: "pass", name: "Curl / Hitch", desc: "Sit in soft zone · Reliable chains", airYds: 9, yac: 2, comp: 0.67, intRate: 0.025, sackRate: 0.06, oob: 0.24, time: 6, beats: ["Cover 4 Shell", "Prevent", "Cover 3"], weak: ["Zone Blitz"] },
    { id: "dig", cat: "pass", name: "Dig / Shallow In", desc: "Intermediate middle · 12-16 yds", airYds: 13, yac: 4, comp: 0.59, intRate: 0.035, sackRate: 0.08, oob: 0.06, time: 7, beats: ["Cover 3", "Sideline Cloud", "Cover 4 Shell"], weak: ["Cover 0 Blitz", "Zone Blitz"] },
    { id: "corner", cat: "pass", name: "Corner / Sail", desc: "Deep sideline · Great for 2-min", airYds: 17, yac: 3, comp: 0.52, intRate: 0.04, sackRate: 0.09, oob: 0.70, time: 7, beats: ["Loaded Box", "Cover 3"], weak: ["Prevent", "Sideline Cloud", "Cover 0 Blitz"] },
    { id: "seam", cat: "pass", name: "Seam / Post", desc: "Split safeties · Explosive chunk", airYds: 20, yac: 5, comp: 0.47, intRate: 0.048, sackRate: 0.10, oob: 0.08, time: 8, beats: ["Loaded Box", "Nickel Cover 2", "Sideline Cloud"], weak: ["Prevent", "Cover 0 Blitz"] },
    { id: "fade", cat: "pass", name: "Go / Fade", desc: "1-on-1 boundary shot", airYds: 26, yac: 4, comp: 0.36, intRate: 0.055, sackRate: 0.10, oob: 0.52, time: 8, beats: ["Loaded Box", "Cover 0 Blitz"], weak: ["Prevent", "Cover 4 Shell"] },
    { id: "hail_mary", cat: "pass", name: "Hail Mary", desc: "Desperation end-zone heave", airYds: 42, yac: 0, comp: 0.13, intRate: 0.16, sackRate: 0.14, oob: 0.04, time: 9, beats: ["Loaded Box"], weak: ["Prevent"] },

    // RUN
    { id: "inside_zone", cat: "run", name: "Inside Zone", desc: "Balanced interior rush", avgYds: 4.3, spread: 4, fumble: 0.011, oob: 0.04, time: 5, lane: "mid", beats: ["Cover 4 Shell", "Prevent", "Nickel Cover 2", "Sideline Cloud"], weak: ["Loaded Box", "Goal Line"] },
    { id: "power", cat: "run", name: "Power / Iso", desc: "Downhill lead blocker · Short yardage", avgYds: 3.9, spread: 3.5, fumble: 0.012, oob: 0.04, time: 5, lane: "mid", beats: ["Cover 4 Shell", "Nickel Cover 2"], weak: ["Loaded Box", "Goal Line"] },
    { id: "off_tackle", cat: "run", name: "Off-Tackle Strong", desc: "C-gap crease · Physical gain", avgYds: 4.5, spread: 5, fumble: 0.012, oob: 0.12, time: 5, lane: "right", beats: ["Cover 4 Shell", "Cover 3"], weak: ["Loaded Box", "Goal Line"] },
    { id: "outside_zone", cat: "run", name: "Outside Zone / Toss", desc: "Attack perimeter · Can get OOB", avgYds: 4.8, spread: 6.5, fumble: 0.014, oob: 0.36, time: 6, lane: "out_right", beats: ["Loaded Box", "Goal Line"], weak: ["Zone Blitz", "Sideline Cloud"] },
    { id: "draw", cat: "run", name: "Shotgun Draw", desc: "Punishes pass rush & soft shell", avgYds: 5.5, spread: 5.5, fumble: 0.012, oob: 0.06, time: 6, lane: "mid", beats: ["Prevent", "Cover 4 Shell", "Zone Blitz"], weak: ["Loaded Box"] },
    { id: "qb_sneak", cat: "run", name: "QB Sneak", desc: "82% conversion on 1 yard", avgYds: 1.8, spread: 1.4, fumble: 0.008, oob: 0.0, time: 4, lane: "qb_mid", beats: ["Cover 4 Shell", "Cover 3", "Nickel Cover 2"], weak: ["Goal Line"] },
    { id: "qb_keeper", cat: "run", name: "QB Keeper / Boot", desc: "Edge read · High upside", avgYds: 5.2, spread: 6, fumble: 0.02, oob: 0.30, time: 6, lane: "out_left", beats: ["Loaded Box", "Cover 3"], weak: ["Zone Blitz", "Cover 0 Blitz"] },

    // RPO
    { id: "rpo_slant", cat: "rpo", name: "RPO Slant", desc: "Read LB · Run or quick slant", airYds: 7, yac: 4, comp: 0.72, intRate: 0.025, sackRate: 0.02, oob: 0.10, time: 5, beats: ["Loaded Box", "Cover 3"], weak: ["Nickel Cover 2"] },
    { id: "rpo_bubble", cat: "rpo", name: "RPO Bubble Screen", desc: "Quick perimeter throw · Safe", airYds: 1, yac: 6, comp: 0.80, intRate: 0.015, sackRate: 0.01, oob: 0.40, time: 5, beats: ["Zone Blitz", "Cover 0 Blitz", "Loaded Box"], weak: ["Sideline Cloud", "Nickel Cover 2"] },
    { id: "rpo_seam", cat: "rpo", name: "RPO Peek Seam", desc: "Punishes crashing safeties", airYds: 14, yac: 5, comp: 0.58, intRate: 0.038, sackRate: 0.04, oob: 0.08, time: 6, beats: ["Loaded Box"], weak: ["Cover 4 Shell", "Prevent"] },

    // TRICK
    { id: "flea_flicker", cat: "trick", name: "Flea Flicker", desc: "High risk / huge explosive", airYds: 29, yac: 6, comp: 0.44, intRate: 0.075, sackRate: 0.14, oob: 0.22, time: 8, beats: ["Loaded Box", "Goal Line"], weak: ["Prevent", "Cover 4 Shell", "Cover 0 Blitz"] },
    { id: "jet_sweep", cat: "trick", name: "Jet Sweep", desc: "WR speed to the edge", avgYds: 5.8, spread: 7, fumble: 0.022, oob: 0.44, time: 5, lane: "out_right", beats: ["Loaded Box", "Cover 3"], weak: ["Zone Blitz", "Sideline Cloud"] },
    { id: "hb_pass", cat: "trick", name: "Halfback Pass", desc: "Surprise toss-pass · Red zone", airYds: 19, yac: 4, comp: 0.48, intRate: 0.09, sackRate: 0.09, oob: 0.18, time: 7, beats: ["Loaded Box", "Goal Line"], weak: ["Cover 4 Shell", "Prevent"] },

    // SPECIAL
    { id: "field_goal", cat: "special", name: "Field Goal", desc: "Kick distance = 100 - yd + 17", time: 5 },
    { id: "punt", cat: "special", name: "Punt", desc: "Flip field position", time: 6 },
    { id: "fake_kick", cat: "special", name: "Fake FG / Punt", desc: "Surprise 4th-down gamble", avgYds: 6.2, spread: 6.5, fumble: 0.02, oob: 0.18, time: 6, lane: "out_right", beats: ["Cover 3", "Cover 4 Shell"], weak: ["Zone Blitz"] },
    { id: "onside_kick", cat: "special", name: "Onside Kick", desc: "Uses exact era NFL recovery rules", time: 4 }
  ];

  const ROUTE_TREES = {
    WR: [
      { name: "Slant", airMod: -2, compMod: 0.06, intMod: 0.005, oobMod: -0.15 },
      { name: "Hitch", airMod: -1, compMod: 0.07, intMod: -0.005, oobMod: 0.05 },
      { name: "Out", airMod: 1, compMod: 0.01, intMod: 0.01, oobMod: 0.35 },
      { name: "Dig", airMod: 4, compMod: -0.03, intMod: 0.008, oobMod: -0.2 },
      { name: "Corner", airMod: 7, compMod: -0.06, intMod: 0.01, oobMod: 0.3 },
      { name: "Post", airMod: 8, compMod: -0.07, intMod: 0.015, oobMod: -0.2 },
      { name: "Go", airMod: 12, compMod: -0.12, intMod: 0.02, oobMod: 0.15 },
      { name: "Screen", airMod: -6, compMod: 0.14, intMod: -0.012, oobMod: 0.2 }
    ],
    TE: [
      { name: "Flat", airMod: -4, compMod: 0.11, intMod: -0.01, oobMod: 0.25 },
      { name: "Hitch", airMod: -1, compMod: 0.07, intMod: -0.005, oobMod: 0.0 },
      { name: "Out", airMod: 1, compMod: 0.02, intMod: 0.005, oobMod: 0.3 },
      { name: "Crosser", airMod: 2, compMod: 0.04, intMod: 0.005, oobMod: -0.15 },
      { name: "Dig", airMod: 4, compMod: -0.02, intMod: 0.008, oobMod: -0.15 },
      { name: "Seam", airMod: 8, compMod: -0.06, intMod: 0.015, oobMod: -0.2 }
    ],
    RB: [
      { name: "Flat", airMod: -5, compMod: 0.13, intMod: -0.012, oobMod: 0.3 },
      { name: "Angle", airMod: -2, compMod: 0.08, intMod: -0.005, oobMod: -0.1 },
      { name: "Screen", airMod: -6, compMod: 0.12, intMod: -0.01, oobMod: 0.18 },
      { name: "Wheel", airMod: 7, compMod: -0.06, intMod: 0.01, oobMod: 0.32 }
    ]
  };

  const DEFENSE_PLAYS = [
    { id: "base", name: "Cover 3 (Base)", look: "Cover 3", desc: "Balanced 4-man rush · Solid vs run & pass" },
    { id: "blitz", name: "Zone Blitz (5-Man)", look: "Zone Blitz", desc: "High sack rate · Vulnerable to quick passes" },
    { id: "zero_blitz", name: "Cover 0 Blitz", look: "Cover 0 Blitz", desc: "Max heat · Huge sack or huge TD" },
    { id: "loaded", name: "Loaded Box (8-Man)", look: "Loaded Box", desc: "Stuffs the run · Vulnerable to PA & deep shots" },
    { id: "nickel", name: "Nickel (Cover 2)", look: "Nickel Cover 2", desc: "Takes away flats & slants · Open deep middle" },
    { id: "sideline", name: "Sideline Cloud", look: "Sideline Cloud", desc: "Denies out-of-bounds catches · Soft middle" },
    { id: "dime", name: "Cover 4 (Soft Shell)", look: "Cover 4 Shell", desc: "Limits explosive plays · Gives up runs/checkdowns" },
    { id: "prevent", name: "Prevent (3-Deep)", look: "Prevent", desc: "Guards end zone & sidelines · Soft underneath" }
  ];

  const DEF_ROSTER_TEMPLATE = [
    { pos: "DE", num: 97, label: "EDGE" },
    { pos: "DT", num: 98, label: "DT" },
    { pos: "DT", num: 91, label: "NT" },
    { pos: "DE", num: 55, label: "EDGE" },
    { pos: "OLB", num: 53, label: "WLB" },
    { pos: "MLB", num: 54, label: "MLB" },
    { pos: "OLB", num: 58, label: "SLB" },
    { pos: "CB1", num: 27, label: "CB1" },
    { pos: "CB2", num: 24, label: "CB2" },
    { pos: "FS", num: 32, label: "FS" },
    { pos: "SS", num: 21, label: "SS" }
  ];

  let gameState = null;
  let liveAnim = null;
  let clickableReceivers = [];

  function createGameState(scenario, mode = "daily", extra = {}) {
    const rules = window.getRulebook(scenario.season, scenario.isPlayoffs);
    const state = {
      scenario, rules, mode,
      dhLeg: extra.dhLeg || 1, dhFirstScore: extra.dhFirstScore || 0, survivorRun: extra.survivorRun || 0,
      userScore: scenario.userScore, oppScore: scenario.oppScore,
      quarter: scenario.quarter || "Q4", clock: scenario.clock,
      clockRunning: false, twoMinWarned: scenario.clock <= 120 || scenario.quarter === "OT",
      possession: extra.startOnDefense ? "opp" : "user",
      down: scenario.down, toGo: scenario.toGo, yardLine: scenario.yardLine,
      userTO: scenario.userTO, oppTO: scenario.oppTO,
      inOT: scenario.quarter === "OT", otPossessions: scenario.quarter === "OT" ? 1 : 0,

      tempo: "huddle", activeCat: "pass", selectedPlayId: "dig", selectedDefId: "base",
      playAction: false, sidelineFocus: false, showRoutes: true,
      selectedRecIdx: 0,
      recRouteOverrides: scenario.receivers.map((_, i) => (i === 0 ? 2 : i === 1 ? 3 : 0)),
      awaitingPAT: false,

      defLook: "Cover 3", defIntentNote: "", bracketedRecIdx: -1,
      dcMemory: { passCount: 0, runCount: 0, deepCount: 0, quickCount: 0, sidelineCount: 0, targetCounts: scenario.receivers.map(() => 0), lastPlayId: null },
      snaps: [], tendencies: { pass: 0, run: 0, deep: 0, hurry: 0, fourthGo: 0, trick: 0 },
      startWP: 0.5, currentWP: 0.5, finished: false, won: false
    };
    updateDefensiveReaction(state);
    state.startWP = estimateWinProb(state);
    state.currentWP = state.startWP;
    return state;
  }

  // -------------------- DEFENSIVE COORDINATOR AI --------------------
  function updateDefensiveReaction(s) {
    const diff = s.userScore - s.oppScore;
    const mem = s.dcMemory;
    const totalPlays = mem.passCount + mem.runCount;
    const fgDist = 100 - s.yardLine + 17;

    s.bracketedRecIdx = -1;
    let maxT = 0, hotIdx = -1;
    mem.targetCounts.forEach((c, i) => { if (c > maxT) { maxT = c; hotIdx = i; } });
    if (maxT >= (s.mode === "boss" ? 2 : 3) && hotIdx >= 0) s.bracketedRecIdx = hotIdx;

    if (s.yardLine >= 96) { s.defLook = s.toGo <= 2 ? "Goal Line" : (Math.random() < 0.55 ? "Cover 0 Blitz" : "Goal Line"); s.defIntentNote = "Goal Line / press look."; return; }
    if (diff < 0 && s.clock <= 16 && fgDist > 58) { s.defLook = "Prevent"; s.defIntentNote = "Prevent shell guarding the end zone."; return; }
    if (diff <= 0 && s.clock <= 75 && s.userTO === 0 && s.yardLine < 80) { s.defLook = Math.random() < 0.72 ? "Sideline Cloud" : "Prevent"; s.defIntentNote = "Defense protects the sidelines to keep the clock running."; return; }
    if (diff > 0 && s.clock <= 150) { s.defLook = s.toGo <= 3 ? "Loaded Box" : (Math.random() < 0.75 ? "Loaded Box" : "Zone Blitz"); s.defIntentNote = "Defense stacks the box vs the run."; return; }
    if (s.down >= 3 && s.toGo <= 2) { s.defLook = Math.random() < 0.65 ? "Loaded Box" : "Cover 0 Blitz"; s.defIntentNote = "Heavy box for short yardage."; return; }
    if (s.down >= 3 && s.toGo >= 9) { const r = Math.random(); s.defLook = r < 0.45 ? "Cover 4 Shell" : r < 0.75 ? "Nickel Cover 2" : "Zone Blitz"; s.defIntentNote = "Sticks coverage protecting the first-down line."; return; }

    if (totalPlays >= 2 && Math.random() < (s.mode === "boss" ? 0.85 : 0.55)) {
      if (mem.runCount / totalPlays >= 0.58) { s.defLook = "Loaded Box"; s.defIntentNote = "DC stacks the box vs your run script."; return; }
      if (mem.deepCount >= 2) { s.defLook = "Cover 4 Shell"; s.defIntentNote = "Safeties deepen to take away deep shots."; return; }
      if (mem.sidelineCount >= 2) { s.defLook = "Sideline Cloud"; s.defIntentNote = "Corners widen to jump sideline throws."; return; }
      if (mem.quickCount >= 2 && mem.passCount / totalPlays >= 0.7) { s.defLook = "Nickel Cover 2"; s.defIntentNote = "Nickel package jumping underneath routes."; return; }
      if (mem.passCount / totalPlays >= 0.78 && s.down >= 2) { s.defLook = "Zone Blitz"; s.defIntentNote = "DC brings 5-man pressure."; return; }
    }

    const baseLooks = diff < 0 && s.clock <= 120
      ? ["Cover 4 Shell", "Nickel Cover 2", "Cover 3", "Sideline Cloud", "Zone Blitz"]
      : ["Cover 3", "Nickel Cover 2", "Cover 4 Shell", "Loaded Box", "Zone Blitz"];
    s.defLook = baseLooks[Math.floor(Math.random() * baseLooks.length)];
    s.defIntentNote = "";
  }

  function getReceiverMatchup(s, recIdx) {
    const rec = s.scenario.receivers[recIdx];
    if (!rec) return 0;
    const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
    const routes = ROUTE_TREES[posGroup] || ROUTE_TREES.WR;
    const route = routes[s.recRouteOverrides[recIdx] || 0] || routes[0];
    let score = ((rec.rating || 85) - 85) / 14;

    if (["Loaded Box", "Goal Line", "Cover 0 Blitz"].includes(s.defLook)) {
      if (["Go", "Post", "Corner", "Seam", "Slant", "Wheel"].includes(route.name)) score += 0.55;
      if (["Screen", "Flat"].includes(route.name)) score += 0.2;
    } else if (["Prevent", "Cover 4 Shell"].includes(s.defLook)) {
      if (["Go", "Post", "Corner", "Seam"].includes(route.name)) score -= 0.65;
      if (["Hitch", "Flat", "Dig", "Out", "Angle", "Crosser"].includes(route.name)) score += 0.45;
    } else if (s.defLook === "Sideline Cloud") {
      if (["Out", "Corner", "Flat", "Wheel"].includes(route.name)) score -= 0.7;
      if (["Dig", "Seam", "Post", "Slant", "Crosser"].includes(route.name)) score += 0.5;
    } else if (s.defLook === "Nickel Cover 2") {
      if (["Flat", "Screen", "Slant", "Out"].includes(route.name)) score -= 0.45;
      if (["Seam", "Post", "Corner", "Dig"].includes(route.name)) score += 0.45;
    } else if (s.defLook === "Zone Blitz") {
      if (["Slant", "Hitch", "Flat", "Screen", "Crosser"].includes(route.name)) score += 0.5;
      if (["Go", "Post", "Corner"].includes(route.name)) score -= 0.4;
    }
    if (s.bracketedRecIdx === recIdx) score -= 0.75;
    return Math.max(-1, Math.min(1, score));
  }

  function matchupColor(score) { return score >= 0.32 ? "#22c55e" : score >= -0.22 ? "#eab308" : "#ef4444"; }

  // -------------------- WIN PROB & GRADING --------------------
  function estimateWinProb(s) {
    const diff = s.userScore - s.oppScore, t = Math.max(0, s.clock);
    if (t <= 0 && !s.awaitingPAT) return diff > 0 ? 1 : diff < 0 ? 0 : 0.5;
    let z = diff / (3.8 * Math.max(0.18, Math.sqrt(t / 300)));
    const posSign = s.possession === "user" ? 1 : -1;
    const inFG = (100 - s.yardLine + 17) <= (s.scenario.kickerRange || 54);
    let fieldBonus = ((s.yardLine - 25) / 75) * 1.15;
    if (inFG && Math.abs(diff) <= 3) fieldBonus += 0.55;
    if (s.down === 4 && s.toGo > 3 && !inFG) fieldBonus -= 0.55;
    if (s.down === 3 && s.toGo >= 10) fieldBonus -= 0.25;
    const toVal = ((s.userTO - s.oppTO) * 0.14) * (t < 150 ? 1.3 : 0.6);
    if (diff === 0 && t < 30 && s.rules.otBothPossess) z += 0.05 * posSign;
    z += posSign * (0.45 + fieldBonus) + toVal;
    return Math.max(0.01, Math.min(0.99, 1 / (1 + Math.exp(-z))));
  }

  function fgMakeProbability(dist, range) {
    if (dist <= 30) return 0.98; if (dist <= 40) return 0.91; if (dist <= 48) return 0.80;
    if (dist <= range) return 0.68; if (dist <= range + 5) return 0.44; if (dist <= range + 10) return 0.18;
    return 0.04;
  }

  function getTempoRunoff(tempo) {
    if (tempo === "hurry") return Math.floor(8 + Math.random() * 5);
    if (tempo === "milk") return Math.floor(33 + Math.random() * 7);
    return Math.floor(19 + Math.random() * 8);
  }

  function evaluatePlayEV(s, play) {
    const diff = s.userScore - s.oppScore, fgDist = 100 - s.yardLine + 17, kr = s.scenario.kickerRange || 54;
    if (play.id === "field_goal") {
      const mp = fgMakeProbability(fgDist, kr);
      if (diff < -3 && s.clock < 45) return Math.max(0.01, s.currentWP - 0.25);
      if (diff > 0 && s.down < 4 && s.clock > 25) return Math.max(0.05, s.currentWP - 0.08);
      return mp * estimateWinProb({ ...s, userScore: s.userScore + 3, possession: "opp", yardLine: s.rules.touchbackSpot, clock: Math.max(0, s.clock - 6) }) +
        (1 - mp) * estimateWinProb({ ...s, possession: "opp", yardLine: Math.max(20, 100 - (s.yardLine - 7)), clock: Math.max(0, s.clock - 6) });
    }
    if (play.id === "punt") {
      if (diff < 0 && s.clock < 110) return Math.max(0.01, s.currentWP - 0.30);
      if (s.down < 4) return 0.02;
      return estimateWinProb({ ...s, possession: "opp", yardLine: Math.max(10, Math.min(80, 100 - (s.yardLine + 42))), down: 1, toGo: 10, clock: Math.max(0, s.clock - 8) });
    }
    if (play.id === "onside_kick") return s.rules.onsideProb * 0.45 + (1 - s.rules.onsideProb) * 0.05;

    const lm = (play.beats || []).includes(s.defLook) ? 1.18 : (play.weak || []).includes(s.defLook) ? 0.78 : 1.0;
    let expYds = 0, toProb = 0.02;
    if (play.cat === "run" || play.id === "jet_sweep" || play.id === "fake_kick") {
      expYds = (play.avgYds || 4) * lm; toProb = play.fumble || 0.012;
    } else {
      const cp = Math.min(0.88, Math.max(0.10, (play.comp || 0.6) * lm));
      expYds = cp * ((play.airYds || 8) + (play.yac || 3)) - (play.sackRate || 0.05) * 6;
      toProb = (play.intRate || 0.03) * (lm < 1 ? 1.35 : 0.85);
    }

    const nextClock = Math.max(0, s.clock - ((play.time || 6) + (s.clockRunning ? getTempoRunoff(s.tempo) : 0)));
    let cPen = 0;
    if (diff < 0 && s.clock < 45 && s.userTO === 0 && (play.oob || 0.1) < 0.25 && play.cat === "run") cPen = 0.12;
    if (diff > 0 && s.oppTO === 0 && s.clock <= (4 - s.down + 1) * 38 && play.cat === "pass") cPen = 0.14;

    const nextYd = Math.min(100, Math.max(1, s.yardLine + expYds));
    const conv = expYds >= s.toGo;
    let simNext;
    if (nextYd >= 100) simNext = { ...s, userScore: s.userScore + 7, possession: "opp", yardLine: s.rules.touchbackSpot, clock: nextClock };
    else if (s.down === 4 && !conv) simNext = { ...s, possession: "opp", yardLine: 100 - nextYd, down: 1, toGo: 10, clock: nextClock };
    else simNext = { ...s, yardLine: nextYd, down: conv ? 1 : s.down + 1, toGo: conv ? Math.min(10, 100 - nextYd) : Math.max(1, s.toGo - expYds), clock: nextClock };

    const simTO = { ...s, possession: "opp", yardLine: Math.max(20, 100 - nextYd), down: 1, toGo: 10, clock: nextClock };
    return Math.max(0.01, Math.min(0.99, (1 - toProb) * estimateWinProb(simNext) + toProb * estimateWinProb(simTO) - cPen));
  }

  function gradeDecision(s, chosenPlay) {
    const cands = OFFENSE_PLAYS.filter((p) => p.id !== "onside_kick" && !(p.id === "punt" && s.down < 4) && !(p.id === "field_goal" && (100 - s.yardLine + 17) > (s.scenario.kickerRange || 54) + 6));
    let bestEV = -1, bestPlay = cands[0];
    for (const c of cands) { const ev = evaluatePlayEV(s, c); if (ev > bestEV) { bestEV = ev; bestPlay = c; } }
    const wpLoss = Math.max(0, bestEV - evaluatePlayEV(s, chosenPlay));
    const nflFreq = Math.min(62, Math.max(8, Math.round(38 - wpLoss * 190)));

    let grade = "as good as any", symbol = "✓", color = "green", emoji = "🟩", pts = 100;
    if (wpLoss > 0.11) { grade = "costly"; symbol = "!"; color = "red"; emoji = "🟥"; pts = 38; }
    else if (wpLoss > 0.055) { grade = "risky"; symbol = "!"; color = "orange"; emoji = "🟧"; pts = 66; }
    else if (wpLoss > 0.022) { grade = "solid"; symbol = "≈"; color = "yellow"; emoji = "🟨"; pts = 86; }

    let preSnapNote = "the best one.";
    if (s.userScore < s.oppScore && s.clock < 90 && s.tempo === "milk") preSnapNote = "too slow — hurry-up saves clock.";
    else if (s.userScore > s.oppScore && s.clock < 130 && s.tempo === "hurry") preSnapNote = "too fast — milk the clock while ahead.";

    return { grade, symbol, color, emoji, pts, wpLoss, bestPlayName: bestPlay.name, nflFreq, preSnapNote };
  }

  // -------------------- 22-PLAYER LIVE ANIMATION LOOP --------------------
  function startLivePlayAnimation(animCfg, onComplete) {
    liveAnim = {
      ...animCfg,
      startTime: performance.now(),
      duration: animCfg.duration || 2750,
      progress: 0,
      trail: [],
      onComplete
    };
    updateQuickSnapBar();

    const tick = (now) => {
      if (!liveAnim || !gameState) return;
      const elapsed = now - liveAnim.startTime;
      liveAnim.progress = Math.min(1, elapsed / liveAnim.duration);

      if ($("sb-clock") && typeof liveAnim.clockStart === "number") {
        const curSec = Math.round(liveAnim.clockStart - (liveAnim.clockStart - liveAnim.clockEnd) * liveAnim.progress);
        $("sb-clock").textContent = formatClock(curSec);
      }

      drawField(gameState);

      if (liveAnim.progress < 1) {
        requestAnimationFrame(tick);
      } else {
        // Hold the final tackle/catch frame for 1 full second before resetting for the next down
        const done = liveAnim.onComplete;
        setTimeout(() => {
          liveAnim = null;
          if (done) done();
        }, 1050);
      }
    };
    requestAnimationFrame(tick);
  }

  // -------------------- CLOCK ACTIONS --------------------
  function handleClockAction(action) {
    const s = gameState;
    if (!s || s.finished || s.awaitingPAT || liveAnim) return;

    if (action === "timeout") {
      if (s.userTO <= 0) return;
      s.userTO -= 1; s.clockRunning = false;
      const wpBefore = s.currentWP; s.currentWP = estimateWinProb(s);
      logSnap(s, { callName: "Timeout", ydHead: "TIMEOUT", grade: "as good as any", preSnapNote: "the best one.", symbol: "✓", color: "green", emoji: "🟩", pts: 95, wpBefore, wpAfter: s.currentWP, wpLoss: 0, bestPlayName: "Timeout", nflFreq: 74, text: `${s.scenario.userTeam} calls Timeout (${s.userTO} left). Clock stops at ${formatClock(s.clock)}.` });
      renderGame();
      return;
    }
    if (action === "spike") {
      if (s.possession !== "user" || !s.clockRunning || s.down >= 4) return;
      const wpBefore = s.currentWP;
      s.clock = Math.max(0, s.clock - 3); s.down += 1; s.clockRunning = false; s.currentWP = estimateWinProb(s);
      const needed = s.userScore <= s.oppScore && s.userTO === 0 && s.clock < 45;
      logSnap(s, { callName: "Spike", ydHead: "SPIKE · 0 YDS", grade: needed ? "as good as any" : "risky", preSnapNote: "the best one.", symbol: needed ? "✓" : "!", color: needed ? "green" : "orange", emoji: needed ? "🟩" : "🟧", pts: needed ? 100 : 65, wpBefore, wpAfter: s.currentWP, wpLoss: needed ? 0 : 0.06, bestPlayName: needed ? "Spike" : "Hurry-Up Pass", nflFreq: needed ? 68 : 14, text: `${shortName(s.scenario.qb)} spikes the ball (${formatClock(s.clock)}).` });
      checkEndOrTurnover(s); renderGame();
      return;
    }
    if (action === "kneel") {
      if (s.possession !== "user") return;
      const wpBefore = s.currentWP;
      const oppTO = s.oppTO > 0 && s.userScore > s.oppScore && s.clock > 5;
      const timeLost = oppTO ? 2 : Math.min(s.clock, 38);
      const note = oppTO ? ` ${s.scenario.oppTeam} burns a timeout (${s.oppTO - 1} left).` : "";
      if (oppTO) { s.oppTO -= 1; s.clockRunning = false; } else { s.clockRunning = true; }
      s.clock = Math.max(0, s.clock - timeLost); s.yardLine = Math.max(1, s.yardLine - 1); s.down += 1; s.toGo += 1; s.currentWP = estimateWinProb(s);
      const smart = s.userScore > s.oppScore && s.clock < 130;
      logSnap(s, { callName: "QB Kneel", ydHead: "-1 YARD · KNEEL", grade: smart ? "as good as any" : "costly", preSnapNote: "the best one.", symbol: smart ? "✓" : "!", color: smart ? "green" : "red", emoji: smart ? "🟩" : "🟥", pts: smart ? 100 : 25, wpBefore, wpAfter: s.currentWP, wpLoss: smart ? 0 : 0.18, bestPlayName: smart ? "QB Kneel" : "Quick Pass", nflFreq: smart ? 96 : 2, text: `${shortName(s.scenario.qb)} kneels for -1 yd.${note}` });
      checkEndOrTurnover(s); renderGame();
    }
  }

  // -------------------- SNAP & RESOLVE PLAY --------------------
  function snapSelectedPlay() {
    const s = gameState;
    if (!s || s.finished || s.awaitingPAT || liveAnim) return;
    if (s.possession === "user") runOffensePlay(s.selectedPlayId || "dig");
    else callDefensePlay(s.selectedDefId || "base");
  }

  function runOffensePlay(playId) {
    const s = gameState;
    if (!s || s.finished || s.awaitingPAT || s.possession !== "user" || liveAnim) return;
    const play = OFFENSE_PLAYS.find((p) => p.id === playId);
    if (!play) return;

    if (play.id === "onside_kick" && s.rules.onsideRequiresDeclare && s.rules.season === 2024 && s.userScore >= s.oppScore) {
      alert("2024 NFL Rule: You can only declare an onside kick in Q4 while trailing.");
      return;
    }

    const wpBefore = s.currentWP;
    const grading = gradeDecision(s, play);

    if (play.cat === "pass" || play.cat === "rpo") {
      s.tendencies.pass++; s.dcMemory.passCount++;
      s.dcMemory.targetCounts[s.selectedRecIdx] = (s.dcMemory.targetCounts[s.selectedRecIdx] || 0) + 1;
      if ((play.airYds || 0) >= 16) { s.tendencies.deep++; s.dcMemory.deepCount++; }
      if ((play.airYds || 0) <= 8) s.dcMemory.quickCount++;
      if (s.sidelineFocus || (play.oob || 0) >= 0.6) s.dcMemory.sidelineCount++;
    } else if (play.cat === "run") { s.tendencies.run++; s.dcMemory.runCount++; }
    if (play.cat === "trick") s.tendencies.trick++;
    if (s.tempo === "hurry") s.tendencies.hurry++;
    if (s.down === 4 && play.cat !== "special") s.tendencies.fourthGo++;

    if (s.clockRunning) {
      const prev = s.clock;
      s.clock = Math.max(0, s.clock - getTempoRunoff(s.tempo));
      if (!s.twoMinWarned && prev > 120 && s.clock <= 120) { s.clock = 120; s.twoMinWarned = true; s.clockRunning = false; }
      if (s.clock === 0) {
        logSnap(s, { callName: play.name, ydHead: "TIME EXPIRED", ...grading, wpBefore, wpAfter: estimateWinProb(s), text: "Clock hit 0:00 before the snap." });
        checkEndOrTurnover(s); renderGame(); return;
      }
    }

    const startYd = s.yardLine, clockStart = s.clock;

    if (play.id === "field_goal") {
      const dist = 100 - s.yardLine + 17;
      const made = Math.random() < fgMakeProbability(dist, s.scenario.kickerRange || 54);
      const clockEnd = Math.max(0, s.clock - 5);
      startLivePlayAnimation({
        mode: "fg", startYd, endYd: 100, made, clockStart, clockEnd, duration: 2100,
        bannerText: made ? `GOOD · ${dist} YD FG!` : `NO GOOD (${dist} YD)`,
        bannerColor: made ? "#22c55e" : "#ef4444"
      }, () => {
        s.clock = clockEnd; s.clockRunning = false;
        if (made) { s.userScore += 3; handlePostScore(s, "FG", `GOOD · ${dist} YD FG`, `${dist}-yard Field Goal is GOOD!`, grading, wpBefore); }
        else { s.possession = "opp"; s.yardLine = Math.max(20, 100 - (s.yardLine - 7)); s.down = 1; s.toGo = 10; s.currentWP = estimateWinProb(s); logSnap(s, { callName: `FG (${dist} yd)`, ydHead: "MISSED FG", ...grading, wpBefore, wpAfter: s.currentWP, text: `${dist}-yd FG is NO GOOD!` }); checkEndOrTurnover(s); }
        renderGame();
      });
      return;
    }

    if (play.id === "punt") {
      const puntYds = Math.round(41 + Math.random() * 14);
      const clockEnd = Math.max(0, s.clock - 7);
      const land = Math.min(100, s.yardLine + puntYds);
      startLivePlayAnimation({
        mode: "punt", startYd, endYd: land, clockStart, clockEnd, duration: 2000,
        bannerText: `PUNT · ${puntYds} YDS`, bannerColor: "#38bdf8"
      }, () => {
        s.clock = clockEnd; s.clockRunning = false;
        const oppSpot = land >= 100 ? 20 : 100 - land;
        s.possession = "opp"; s.yardLine = oppSpot; s.down = 1; s.toGo = 10; s.currentWP = estimateWinProb(s);
        logSnap(s, { callName: "Punt", ydHead: `PUNT · ${puntYds} YDS`, ...grading, wpBefore, wpAfter: s.currentWP, text: `Punt travels ${puntYds} yds. ${s.scenario.oppTeam} starts at own ${oppSpot}.` });
        checkEndOrTurnover(s); renderGame();
      });
      return;
    }

    const lookMatch = (play.beats || []).includes(s.defLook) ? 1.15 : (play.weak || []).includes(s.defLook) ? 0.78 : 1.0;
    const repeatPen = s.dcMemory.lastPlayId === play.id ? (s.mode === "boss" ? 0.78 : 0.88) : 1.0;
    s.dcMemory.lastPlayId = play.id;

    let clockEnd = Math.max(0, s.clock - Math.min(s.clock, (play.time || 6) + Math.floor(Math.random() * 3)));
    let hitTwoMin = false;
    if (!s.twoMinWarned && clockStart > 120 && clockEnd <= 120) { clockEnd = 120; hitTwoMin = true; }

    const isRunType = play.cat === "run" || play.id === "jet_sweep" || play.id === "fake_kick";
    let text = "", ydHead = "0 YARDS", yardsGained = 0, outcome = "incomplete", wentOOB = false;

    if (isRunType) {
      const runner = (play.id === "qb_sneak" || play.id === "qb_keeper") ? s.scenario.qb : (s.scenario.receivers.find((r) => r.pos === "RB") || s.scenario.receivers[0]).name;
      if (Math.random() < (play.fumble || 0.012)) {
        outcome = "fumble"; yardsGained = Math.round(Math.random() * 3); ydHead = "FUMBLE LOST";
        text = `FUMBLE! ${shortName(runner)} loses the ball; ${s.scenario.oppTeam} recovers!`;
      } else {
        outcome = "run";
        yardsGained = Math.round((play.avgYds || 4) * lookMatch * repeatPen + (Math.random() - 0.42) * (play.spread || 4));
        if (Math.random() < 0.08 * lookMatch) yardsGained += Math.round(6 + Math.random() * 10);
        wentOOB = Math.random() < Math.max(0.02, (play.oob || 0.1) + (s.sidelineFocus ? 0.14 : 0) - (s.defLook === "Sideline Cloud" ? 0.18 : 0));
        ydHead = `${yardsGained >= 0 ? "+" : ""}${yardsGained} YARDS`;
        text = `${shortName(runner)} runs ${play.name.toLowerCase()}: ${yardsGained} yards, ${wentOOB ? "out of bounds, clock stopped" : "could not get out of bounds, clock running"}.`;
      }
    } else {
      const rec = s.scenario.receivers[s.selectedRecIdx] || s.scenario.receivers[0];
      const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
      const route = (ROUTE_TREES[posGroup] || ROUTE_TREES.WR)[s.recRouteOverrides[s.selectedRecIdx] || 0] || ROUTE_TREES.WR[0];
      const mScore = getReceiverMatchup(s, s.selectedRecIdx);

      const paBonus = s.playAction ? (s.defLook === "Loaded Box" ? 0.09 : -0.02) : 0;
      const sackProb = Math.max(0.01, (play.sackRate || 0.05) * (s.defLook.includes("Blitz") ? 1.55 : 1) * (s.playAction ? 1.2 : 1));
      const intProb = Math.max(0.008, ((play.intRate || 0.03) + route.intMod) * (mScore < -0.3 ? 1.45 : 0.85));
      const compProb = Math.min(0.90, Math.max(0.10, ((play.comp || 0.62) + route.compMod + mScore * 0.11 + paBonus) * lookMatch * repeatPen));

      const roll = Math.random();
      if (roll < sackProb) {
        outcome = "sack"; yardsGained = -Math.round(5 + Math.random() * 5); ydHead = `SACK · ${yardsGained} YDS`;
        text = `${shortName(s.scenario.qb)} sacked for ${yardsGained} yards vs ${s.defLook}, clock running.`;
      } else if (roll < sackProb + intProb) {
        outcome = "int"; yardsGained = Math.max(5, play.airYds || 10); ydHead = "INTERCEPTED";
        text = `${shortName(s.scenario.qb)} looks for ${shortName(rec.name)} on a ${route.name.toLowerCase()} — INTERCEPTED!`;
      } else if (roll < sackProb + intProb + compProb) {
        outcome = "complete";
        const air = Math.max(1, (play.airYds || 8) + route.airMod + Math.round((Math.random() - 0.45) * 6));
        const yac = Math.max(0, Math.round((play.yac || 3) * (rec.speed / 88) * (Math.random() + 0.35)));
        yardsGained = air + yac;
        wentOOB = Math.random() < Math.min(0.90, Math.max(0.04, (play.oob || 0.2) + route.oobMod + (s.sidelineFocus ? 0.22 : 0) - ((s.defLook === "Sideline Cloud" || s.defLook === "Prevent") ? 0.28 : 0)));
        ydHead = `+${yardsGained} YARDS`;
        text = `${shortName(s.scenario.qb)} looks for ${shortName(rec.name)} on a ${route.name.toLowerCase()}: ${yardsGained} yards, ${wentOOB ? "gets out of bounds, clock stopped" : "could not get out of bounds, clock running"}.`;
      } else {
        outcome = "incomplete"; yardsGained = 0; ydHead = "INCOMPLETE";
        text = `${shortName(s.scenario.qb)} pass incomplete intended for ${shortName(rec.name)} (${route.name.toLowerCase()}) vs ${s.defLook}.`;
      }
    }

    const newYd = Math.max(1, startYd + yardsGained);
    const isTD = (outcome === "run" || outcome === "complete") && newYd >= 100;
    const bannerText = isTD ? "TOUCHDOWN!" : outcome === "int" ? "INTERCEPTED!" : outcome === "fumble" ? "FUMBLE!" : outcome === "sack" ? `SACK (${yardsGained} YDS)` : outcome === "incomplete" ? "INCOMPLETE" : `${yardsGained >= 0 ? "+" : ""}${yardsGained} YDS${yardsGained >= s.toGo ? " · 1ST DOWN" : ""}`;
    const bannerColor = isTD ? "#22c55e" : (outcome === "int" || outcome === "fumble" || outcome === "sack") ? "#ef4444" : outcome === "incomplete" ? "#94a3b8" : "#facc15";

    startLivePlayAnimation({
      mode: isRunType ? "run" : "pass",
      outcome, play, playAction: s.playAction,
      targetRecIdx: s.selectedRecIdx,
      startYd, endYd: Math.min(102, newYd), yardsGained,
      wentOOB, clockStart, clockEnd,
      duration: isRunType ? 2550 : 2850,
      bannerText, bannerColor
    }, () => {
      s.clock = clockEnd;
      if (hitTwoMin) s.twoMinWarned = true;

      if (outcome === "int" || outcome === "fumble") {
        s.clockRunning = false; s.possession = "opp";
        s.yardLine = Math.max(20, 100 - Math.min(99, startYd + Math.max(0, yardsGained)));
        s.down = 1; s.toGo = 10; s.currentWP = estimateWinProb(s);
        logSnap(s, { callName: play.name, ydHead, ...grading, wpBefore, wpAfter: s.currentWP, text });
        checkEndOrTurnover(s); renderGame(); return;
      }

      if (isTD) {
        s.yardLine = 100; s.userScore += 6; s.clockRunning = false;
        const tdText = `TOUCHDOWN ${s.scenario.userTeam}! ${text}`;
        if ((s.inOT && s.userScore > s.oppScore && s.otPossessions >= 1) || (s.clock === 0 && s.userScore > s.oppScore)) {
          s.currentWP = 1; logSnap(s, { callName: play.name, ydHead: "WALK-OFF TD!", ...grading, wpBefore, wpAfter: 1, text: tdText });
          finishDrive(true); return;
        }
        s.awaitingPAT = true; s.currentWP = estimateWinProb(s);
        logSnap(s, { callName: play.name, ydHead: "TOUCHDOWN!", ...grading, wpBefore, wpAfter: s.currentWP, text: tdText });
        renderGame(); return;
      }

      s.yardLine = newYd;
      if (yardsGained >= s.toGo) { s.down = 1; s.toGo = Math.min(10, 100 - s.yardLine); ydHead += ", FIRST DOWN"; }
      else { s.down += 1; s.toGo = Math.max(1, s.toGo - yardsGained); }

      s.clockRunning = !(outcome === "incomplete" || hitTwoMin || (wentOOB && s.clock <= s.rules.oobStopsClockUnder));
      if (hitTwoMin) text += " (Two-Minute Warning)";

      if (s.down > 4) {
        s.possession = "opp"; s.yardLine = 100 - s.yardLine; s.down = 1; s.toGo = 10; s.clockRunning = false;
        ydHead = "TURNOVER ON DOWNS"; text += " Turnover on downs!";
      } else { updateDefensiveReaction(s); }

      s.currentWP = estimateWinProb(s);
      logSnap(s, { callName: play.name, ydHead, ...grading, wpBefore, wpAfter: s.currentWP, text });
      checkEndOrTurnover(s); renderGame();
    });
  }

  // -------------------- PAT / DEFENSE / OT --------------------
  function resolvePAT(choice) {
    const s = gameState;
    if (!s || !s.awaitingPAT || liveAnim) return;
    s.awaitingPAT = false;
    const wpBefore = s.currentWP;
    let text = "", ydHead = "EXTRA POINT";

    if (choice === "pat") {
      if (Math.random() < s.rules.patMakeProb) { s.userScore += 1; ydHead = "PAT GOOD (+1)"; text = `${s.rules.patKickYards}-yd Extra Point (${s.rules.season} rule) is GOOD!`; }
      else { ydHead = "PAT MISSED"; text = `${s.rules.patKickYards}-yd Extra Point is MISSED!`; }
    } else {
      if (Math.random() < (choice === "2pt_pass" ? 0.49 : 0.46)) { s.userScore += 2; ydHead = "2-PT GOOD (+2)"; text = "2-Point Conversion is GOOD!"; }
      else if (s.rules.defCanReturn2Pt && Math.random() < 0.03) { s.oppScore += 2; ydHead = "DEF 2-PT RETURN"; text = "2-Point Try returned for 2 pts!"; }
      else { ydHead = "2-PT FAILED"; text = "2-Point Conversion FAILED!"; }
    }
    const diffAfter = s.userScore - s.oppScore;
    const smart = (choice === "pat" && Math.abs(diffAfter) !== 2) || (choice !== "pat" && [0, -1, 2].includes(diffAfter));
    handlePostScore(s, "TD", ydHead, text, { grade: smart ? "as good as any" : "solid", preSnapNote: "the best one.", symbol: smart ? "✓" : "≈", color: smart ? "green" : "yellow", emoji: smart ? "🟩" : "🟨", pts: smart ? 100 : 82, wpLoss: smart ? 0 : 0.03, bestPlayName: "Extra Point", nflFreq: 80 }, wpBefore);
    renderGame();
  }

  function handlePostScore(s, scoreType, ydHead, text, grading, wpBefore) {
    if (s.clock <= 0) { s.currentWP = estimateWinProb(s); logSnap(s, { callName: scoreType, ydHead, ...grading, wpBefore, wpAfter: s.currentWP, text }); checkEndOrTurnover(s); return; }
    const ko = s.rules.simulateKickoff();
    s.possession = "opp"; s.yardLine = ko.spot; s.down = 1; s.toGo = 10; s.clockRunning = false; s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: scoreType, ydHead, ...grading, wpBefore, wpAfter: s.currentWP, text: `${text} ${ko.text}` });
  }

  function callDefensePlay(defId) {
    const s = gameState;
    if (!s || s.finished || s.possession !== "opp" || liveAnim) return;
    const def = DEFENSE_PLAYS.find((d) => d.id === defId) || DEFENSE_PLAYS[0];
    s.defLook = def.look;
    const wpBefore = s.currentWP, oppDiff = s.oppScore - s.userScore, fgDist = 100 - s.yardLine + 17;

    if (oppDiff > 0 && s.userTO === 0 && s.clock <= 110) {
      s.clock = Math.max(0, s.clock - Math.min(s.clock, 38)); s.down += 1;
      logSnap(s, { callName: `DEF: ${def.name}`, ydHead: "OPP KNEEL", grade: "solid", preSnapNote: "the best one.", symbol: "≈", color: "yellow", emoji: "🟨", pts: 85, wpBefore, wpAfter: estimateWinProb(s), wpLoss: 0, bestPlayName: def.name, nflFreq: 50, text: `${s.scenario.oppTeam} kneels (${formatClock(s.clock)}).` });
      checkEndOrTurnover(s); renderGame(); return;
    }

    if ((s.down === 4 || s.clock <= 8) && fgDist <= 54 && oppDiff <= 0 && oppDiff >= -3) {
      const made = Math.random() < fgMakeProbability(fgDist, 54);
      s.clock = Math.max(0, s.clock - 5);
      if (made) {
        s.oppScore += 3; const ko = s.rules.simulateKickoff();
        s.possession = "user"; s.yardLine = ko.spot; s.down = 1; s.toGo = 10; s.clockRunning = false; updateDefensiveReaction(s);
        logSnap(s, { callName: `DEF: ${def.name}`, ydHead: `OPP FG · ${fgDist} YDS`, grade: "solid", preSnapNote: "the best one.", symbol: "≈", color: "yellow", emoji: "🟨", pts: 85, wpBefore, wpAfter: estimateWinProb(s), wpLoss: 0, bestPlayName: def.name, nflFreq: 55, text: `${s.scenario.oppTeam} hits ${fgDist}-yd FG! ${ko.text}` });
      } else {
        s.possession = "user"; s.yardLine = Math.max(20, 100 - (s.yardLine - 7)); s.down = 1; s.toGo = 10; updateDefensiveReaction(s);
        logSnap(s, { callName: `DEF: ${def.name}`, ydHead: "OPP MISSED FG!", grade: "as good as any", preSnapNote: "the best one.", symbol: "✓", color: "green", emoji: "🟩", pts: 100, wpBefore, wpAfter: estimateWinProb(s), wpLoss: 0, bestPlayName: def.name, nflFreq: 75, text: `${s.scenario.oppTeam} MISSES ${fgDist}-yd FG! Ball back!` });
      }
      checkEndOrTurnover(s); renderGame(); return;
    }

    const oppPass = oppDiff < 0 || (s.down >= 3 && s.toGo >= 5) || s.clock < 60;
    let yds = 0, turnover = false, text = "";
    s.clock = Math.max(0, s.clock - Math.min(s.clock, oppDiff > 0 ? 28 : 9));

    if (oppPass) {
      const sackMod = def.look.includes("Blitz") ? 0.14 : 0.05;
      const intMod = ["Prevent", "Cover 4 Shell", "Sideline Cloud"].includes(def.look) ? 0.07 : 0.04;
      const bigRisk = def.look === "Cover 0 Blitz" ? 0.25 : 0.08;
      const r = Math.random();
      if (r < sackMod) { yds = -7; text = `SACK! Your ${def.name} drops ${s.scenario.oppTeam} for -7 yds!`; }
      else if (r < sackMod + intMod) { turnover = true; text = `INTERCEPTION! Your ${def.name} picks off ${s.scenario.oppTeam}!`; }
      else if (r < sackMod + intMod + bigRisk) { yds = Math.round(16 + Math.random() * 18); text = `${s.scenario.oppTeam} hits a chunk pass for +${yds} yds.`; }
      else if (r < 0.72) { yds = Math.round(5 + Math.random() * 7); text = `${s.scenario.oppTeam} completes a pass for +${yds} yds.`; }
      else { yds = 0; text = `Incomplete pass forced by ${def.name}!`; }
    } else {
      yds = Math.round(3.8 * ((def.look === "Loaded Box" || def.look === "Goal Line") ? 0.62 : 1.0) + (Math.random() - 0.4) * 5);
      text = `${s.scenario.oppTeam} runs for ${yds >= 0 ? "+" : ""}${yds} yds vs ${def.name}.`;
    }

    if (turnover) { s.possession = "user"; s.yardLine = Math.max(20, 100 - s.yardLine); s.down = 1; s.toGo = 10; s.clockRunning = false; updateDefensiveReaction(s); }
    else {
      s.yardLine = Math.max(1, s.yardLine + yds);
      if (s.yardLine >= 100) { s.oppScore += 7; const ko = s.rules.simulateKickoff(); s.possession = "user"; s.yardLine = ko.spot; s.down = 1; s.toGo = 10; updateDefensiveReaction(s); text = `TOUCHDOWN ${s.scenario.oppTeam}! ${ko.text}`; }
      else if (yds >= s.toGo) { s.down = 1; s.toGo = Math.min(10, 100 - s.yardLine); }
      else { s.down += 1; s.toGo = Math.max(1, s.toGo - yds); if (s.down > 4) { s.possession = "user"; s.yardLine = 100 - s.yardLine; s.down = 1; s.toGo = 10; updateDefensiveReaction(s); text += " TURNOVER ON DOWNS!"; } }
    }

    s.currentWP = estimateWinProb(s);
    const goodDef = (oppPass && ["Prevent", "Cover 4 Shell", "Nickel Cover 2", "Sideline Cloud", "Zone Blitz"].includes(def.look)) || (!oppPass && ["Loaded Box", "Cover 3"].includes(def.look));
    logSnap(s, { callName: `DEF: ${def.name}`, ydHead: turnover ? "TURNOVER!" : (yds >= 0 ? `OPP +${yds} YDS` : `SACK ${yds} YDS`), grade: goodDef ? "as good as any" : "solid", preSnapNote: "the best one.", symbol: goodDef ? "✓" : "≈", color: goodDef ? "green" : "yellow", emoji: goodDef ? "🟩" : "🟨", pts: goodDef ? 95 : 80, wpBefore, wpAfter: s.currentWP, wpLoss: goodDef ? 0 : 0.03, bestPlayName: def.name, nflFreq: goodDef ? 64 : 28, text, isDefense: true });
    checkEndOrTurnover(s); renderGame();
  }

  function simRestOfDefenseDrive() {
    let g = 0;
    while (gameState && !gameState.finished && gameState.possession === "opp" && g < 12) {
      callDefensePlay(gameState.clock < 35 ? "prevent" : gameState.toGo <= 2 ? "loaded" : "base");
      g++;
    }
  }

  function checkEndOrTurnover(s) {
    if (s.finished || s.awaitingPAT) return;
    if (s.clock <= 0) {
      if (s.userScore > s.oppScore) finishDrive(true);
      else if (s.userScore < s.oppScore) finishDrive(false);
      else resolveEraOvertime(s);
    }
  }

  function resolveEraOvertime(s) {
    const wonToss = Math.random() < 0.5;
    let userWonOT = s.rules.otBothPossess ? Math.random() < 0.52 : s.rules.otModified ? (wonToss ? Math.random() < 0.57 : Math.random() < 0.43) : (wonToss ? Math.random() < 0.62 : Math.random() < 0.38);
    const otSummary = `OT (${s.rules.season} rule): ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} wins in overtime!`;
    if (userWonOT) s.userScore += 3; else s.oppScore += 3;
    logSnap(s, { callName: "Overtime", ydHead: userWonOT ? "OT VICTORY" : "OT LOSS", grade: "as good as any", preSnapNote: "the best one.", symbol: userWonOT ? "✓" : "!", color: userWonOT ? "green" : "red", emoji: userWonOT ? "🟩" : "🟥", pts: userWonOT ? 95 : 75, wpBefore: 0.5, wpAfter: userWonOT ? 1 : 0, wpLoss: 0, bestPlayName: "Overtime", nflFreq: 50, text: otSummary });
    finishDrive(userWonOT);
  }

  // -------------------- 22-PLAYER ALL-22 BROADCAST CANVAS --------------------
  const easeOut = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 2);
  const easeInOut = (x) => { const c = Math.max(0, Math.min(1, x)); return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2; };

  function getVerticalRouteWaypoints(sx, sy, routeName, yForYd, losYd, W) {
    const clampX = (x) => Math.max(46, Math.min(W - 46, x));
    const inSign = sx < W / 2 ? 1 : -1, outSign = -inSign;
    switch (routeName) {
      case "Slant": return [[sx, sy], [sx, yForYd(losYd + 3.5)], [clampX(sx + inSign * 85), yForYd(losYd + 10)]];
      case "Hitch": return [[sx, sy], [sx, yForYd(losYd + 8)], [clampX(sx + inSign * 14), yForYd(losYd + 6.5)]];
      case "Out": return [[sx, sy], [sx, yForYd(losYd + 8.5)], [clampX(sx + outSign * 85), yForYd(losYd + 9)]];
      case "Dig": return [[sx, sy], [sx, yForYd(losYd + 11)], [clampX(sx + inSign * 115), yForYd(losYd + 11.5)]];
      case "Corner": return [[sx, sy], [sx, yForYd(losYd + 9)], [clampX(sx + outSign * 90), yForYd(losYd + 18)]];
      case "Post": return [[sx, sy], [sx, yForYd(losYd + 10)], [clampX(sx + inSign * 95), yForYd(losYd + 19)]];
      case "Go": return [[sx, sy], [clampX(sx + outSign * 10), yForYd(losYd + 22)]];
      case "Seam": return [[sx, sy], [clampX(sx + inSign * 16), yForYd(losYd + 5)], [clampX(sx + inSign * 22), yForYd(losYd + 19)]];
      case "Crosser": return [[sx, sy], [sx, yForYd(losYd + 4.5)], [clampX(W / 2 + inSign * 70), yForYd(losYd + 11)]];
      case "Flat": return [[sx, sy], [clampX(sx + outSign * 70), yForYd(losYd + 1.5)], [clampX(sx + outSign * 105), yForYd(losYd + 5)]];
      case "Screen": return [[sx, sy], [clampX(sx + outSign * 55), yForYd(losYd - 2.5)], [clampX(sx + outSign * 75), yForYd(losYd + 4)]];
      case "Angle": return [[sx, sy], [clampX(sx + outSign * 48), yForYd(losYd + 2.5)], [clampX(sx + inSign * 36), yForYd(losYd + 8)]];
      case "Wheel": return [[sx, sy], [clampX(sx + outSign * 85), yForYd(losYd + 1.5)], [clampX(sx + outSign * 95), yForYd(losYd + 16)]];
      default: return [[sx, sy], [sx, yForYd(losYd + 10)]];
    }
  }

  function pointAlongPath(pts, t) {
    if (!pts.length) return [0, 0];
    if (t <= 0) return pts[0];
    if (t >= 1) return pts[pts.length - 1];
    let total = 0; const segs = [];
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); total += l; }
    if (!total) return pts[0];
    let target = t * total;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const r = segs[i] ? target / segs[i] : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
      }
      target -= segs[i];
    }
    return pts[pts.length - 1];
  }

  function drawRouteArrow(ctx, pts, color, width, dashed) {
    if (pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.setLineDash([]);
    const p1 = pts[pts.length - 2], p2 = pts[pts.length - 1];
    const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
    ctx.beginPath(); ctx.moveTo(p2[0], p2[1]);
    ctx.lineTo(p2[0] - 8 * Math.cos(ang - 0.45), p2[1] - 8 * Math.sin(ang - 0.45));
    ctx.lineTo(p2[0] - 8 * Math.cos(ang + 0.45), p2[1] - 8 * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function drawPlayerPad(ctx, x, y, num, fill, isOffense, nameLabel = "", isSelected = false) {
    ctx.save();
    if (isSelected) {
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, 22, 15, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = isOffense ? "rgba(15, 23, 42, 0.8)" : "rgba(11, 14, 17, 0.88)";
    ctx.strokeStyle = isOffense ? "#f8fafc" : "#1e293b";
    ctx.lineWidth = isOffense ? 2.2 : 1.8;
    ctx.beginPath(); ctx.ellipse(x, y, 17.5, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = fill; ctx.strokeStyle = isOffense ? "#ffffff" : "#0b0e11"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x, y, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#0b0e11"; ctx.font = "900 10.5px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(num), x, y + 0.5);

    if (nameLabel) {
      ctx.font = "700 10.5px sans-serif";
      const tw = ctx.measureText(nameLabel).width;
      const ly = isOffense ? y + 19 : y - 19;
      ctx.fillStyle = "rgba(11, 14, 17, 0.72)";
      ctx.fillRect(x - tw / 2 - 4, ly - 7, tw + 8, 14);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(nameLabel, x, ly + 0.5);
    }
    ctx.restore();
  }

  function buildVerticalDefense(look, losYd, yForYd, W, bracketX) {
    const mk = (xFrac, depthYds, idx, blitz = false) => {
      const t = DEF_ROSTER_TEMPLATE[idx % DEF_ROSTER_TEMPLATE.length];
      return { x: W * xFrac, y: yForYd(losYd + depthYds), num: t.num, pos: t.pos, label: t.label, blitz };
    };
    let list;
    switch (look) {
      case "Zone Blitz": list = [mk(0.37, 1.3, 0), mk(0.46, 1.2, 1), mk(0.55, 1.2, 2), mk(0.64, 1.3, 3), mk(0.28, 2.2, 4, true), mk(0.50, 4.5, 5), mk(0.72, 2.2, 6, true), mk(0.14, 5.5, 7), mk(0.86, 5.5, 8), mk(0.34, 12.5, 9), mk(0.66, 12.5, 10)]; break;
      case "Cover 0 Blitz": list = [mk(0.36, 1.2, 0), mk(0.45, 1.2, 1), mk(0.55, 1.2, 2), mk(0.64, 1.2, 3), mk(0.26, 2.0, 4, true), mk(0.50, 2.8, 5, true), mk(0.74, 2.0, 6, true), mk(0.14, 3.2, 7), mk(0.86, 3.2, 8), mk(0.30, 4.5, 9), mk(0.68, 4.5, 10)]; break;
      case "Loaded Box": list = [mk(0.36, 1.2, 0), mk(0.45, 1.2, 1), mk(0.55, 1.2, 2), mk(0.64, 1.2, 3), mk(0.33, 3.8, 4), mk(0.50, 4.0, 5), mk(0.67, 3.8, 6), mk(0.60, 5.5, 10), mk(0.14, 5.0, 7), mk(0.86, 5.0, 8), mk(0.50, 14.0, 9)]; break;
      case "Sideline Cloud": list = [mk(0.38, 1.3, 0), mk(0.47, 1.2, 1), mk(0.55, 1.2, 2), mk(0.63, 1.3, 3), mk(0.36, 5.5, 4), mk(0.64, 5.5, 5), mk(0.10, 4.5, 7), mk(0.90, 4.5, 8), mk(0.24, 12.0, 9), mk(0.76, 12.0, 10), mk(0.50, 15.0, 6)]; break;
      case "Nickel Cover 2": list = [mk(0.38, 1.3, 0), mk(0.46, 1.2, 1), mk(0.54, 1.2, 2), mk(0.62, 1.3, 3), mk(0.42, 4.8, 4), mk(0.58, 4.8, 5), mk(0.14, 4.8, 7), mk(0.28, 4.2, 6), mk(0.86, 4.8, 8), mk(0.33, 13.0, 9), mk(0.67, 13.0, 10)]; break;
      case "Cover 4 Shell": list = [mk(0.38, 1.3, 0), mk(0.46, 1.2, 1), mk(0.54, 1.2, 2), mk(0.62, 1.3, 3), mk(0.40, 6.0, 4), mk(0.60, 6.0, 5), mk(0.14, 9.5, 7), mk(0.86, 9.5, 8), mk(0.32, 14.5, 9), mk(0.50, 15.5, 6), mk(0.68, 14.5, 10)]; break;
      case "Prevent": list = [mk(0.42, 1.3, 0), mk(0.50, 1.2, 1), mk(0.58, 1.3, 2), mk(0.36, 8.5, 4), mk(0.64, 8.5, 5), mk(0.13, 13.0, 7), mk(0.50, 13.5, 6), mk(0.87, 13.0, 8), mk(0.22, 19.5, 9), mk(0.50, 21.0, 3), mk(0.78, 19.5, 10)]; break;
      case "Goal Line": list = [mk(0.30, 1.1, 0), mk(0.38, 1.1, 1), mk(0.46, 1.1, 2), mk(0.54, 1.1, 3), mk(0.62, 1.1, 4), mk(0.70, 1.1, 5), mk(0.38, 3.0, 6), mk(0.50, 3.2, 9), mk(0.62, 3.0, 10), mk(0.15, 2.2, 7), mk(0.85, 2.2, 8)]; break;
      default: list = [mk(0.37, 1.3, 0), mk(0.46, 1.2, 1), mk(0.54, 1.2, 2), mk(0.63, 1.3, 3), mk(0.34, 4.5, 4), mk(0.50, 4.8, 5), mk(0.66, 4.5, 6), mk(0.14, 6.5, 7), mk(0.86, 6.5, 8), mk(0.35, 12.5, 9), mk(0.65, 12.5, 10)];
    }
    if (bracketX !== null) {
      const fs = list.find((d) => d.pos === "FS");
      if (fs) { fs.x = fs.x * 0.35 + bracketX * 0.65; fs.label = "FS (2x)"; }
    }
    return list;
  }

  function drawField(s) {
    const canvas = $("field-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    clickableReceivers = [];

    const anim = liveAnim;
    const t = anim ? anim.progress : 0;
    const losYd = anim ? anim.startYd : s.yardLine;

    const viewSpan = 34;
    const bottomYd = Math.max(-4, Math.min(76, losYd - 9));
    const topYd = bottomYd + viewSpan;
    const pxPerYd = H / viewSpan;
    const yForYd = (yd) => H - (yd - bottomYd) * pxPerYd;

    // 1. Turf stripes & midfield watermark
    ctx.fillStyle = "#16462b"; ctx.fillRect(0, 0, W, H);
    for (let yd = Math.floor(bottomYd / 5) * 5; yd <= Math.ceil(topYd / 5) * 5; yd += 5) {
      const yTop = yForYd(yd + 5), yBot = yForYd(yd);
      ctx.fillStyle = yd >= 100 ? "#0f291e" : yd < 0 ? "#11241c" : (Math.floor(yd / 5) % 2 === 0 ? "#184d30" : "#154329");
      ctx.fillRect(0, yTop, W, yBot - yTop);
    }
    if (50 >= bottomYd && 50 <= topYd) {
      ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath(); ctx.arc(W / 2, yForYd(50), 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.font = "900 22px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s.scenario.oppTeam, W / 2, yForYd(50));
      ctx.restore();
    }
    if (topYd > 100) {
      ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.font = "900 42px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(s.possession === "user" ? s.scenario.oppTeam : s.scenario.userTeam, W / 2, yForYd(105));
      ctx.restore();
    }

    // 2. Yard lines, hashes & numbers
    for (let yd = Math.max(0, Math.floor(bottomYd)); yd <= Math.min(100, Math.ceil(topYd)); yd++) {
      const y = yForYd(yd);
      if (yd % 5 === 0) {
        ctx.strokeStyle = (yd === 0 || yd === 100) ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.34)";
        ctx.lineWidth = yd % 10 === 0 ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        if (yd > 0 && yd < 100 && yd % 10 === 0) {
          const lbl = yd <= 50 ? yd : 100 - yd;
          ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.font = "800 18px sans-serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.save(); ctx.translate(22, y); ctx.rotate(Math.PI / 2); ctx.fillText(String(lbl), 0, 0); ctx.restore();
          ctx.save(); ctx.translate(W - 22, y); ctx.rotate(-Math.PI / 2); ctx.fillText(String(lbl), 0, 0); ctx.restore();
          ctx.restore();
        }
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.24)"; ctx.lineWidth = 1.5;
        [W * 0.41, W * 0.59].forEach((hx) => { ctx.beginPath(); ctx.moveTo(hx - 4, y); ctx.lineTo(hx + 4, y); ctx.stroke(); });
      }
    }

    // 3. Shaded Yardage Gained Zone at end of live play
    const losY = yForYd(losYd);
    if (anim && t >= 0.72 && (anim.outcome === "complete" || anim.outcome === "run" || anim.outcome === "sack")) {
      const spotY = yForYd(anim.endYd);
      ctx.fillStyle = anim.yardsGained >= 0 ? "rgba(34, 197, 94, 0.16)" : "rgba(239, 68, 68, 0.18)";
      ctx.fillRect(0, Math.min(losY, spotY), W, Math.abs(losY - spotY));
    }

    // 4. Blue LOS & Yellow First Down
    const fdYd = Math.min(100, s.yardLine + s.toGo), fdY = yForYd(fdYd);
    ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, losY); ctx.lineTo(W, losY); ctx.stroke();
    if (fdYd < 100 && fdYd > bottomYd) {
      ctx.strokeStyle = "#eab308"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, fdY); ctx.lineTo(W, fdY); ctx.stroke();
    }

    // 5. Build Formations
    const olNums = [72, 68, 65, 73, 77];
    const olXs = [W * 0.40, W * 0.45, W * 0.50, W * 0.55, W * 0.60];
    const qbBaseX = W * 0.50, qbBaseY = yForYd(losYd - 4.2);
    const recAnchors = [
      { x: W * 0.14, ydOff: 1.0 },
      { x: W * 0.86, ydOff: 1.0 },
      { x: W * 0.27, ydOff: 1.7 },
      { x: W * 0.58, ydOff: 4.5 },
      { x: W * 0.34, ydOff: 1.4 }
    ];

    const recs = s.scenario.receivers || [];
    let usedRB = false, usedTE = false, bracketX = null, rbRecIdx = -1;
    const offRecs = [];
    recs.forEach((r, idx) => {
      let anc = recAnchors[idx] || recAnchors[0];
      if (r.pos === "RB" && !usedRB) { anc = recAnchors[3]; usedRB = true; rbRecIdx = idx; }
      else if (r.pos === "TE" && !usedTE) { anc = recAnchors[4]; usedTE = true; }
      const posGroup = r.pos.startsWith("WR") ? "WR" : r.pos === "TE" ? "TE" : "RB";
      const routeObj = (ROUTE_TREES[posGroup] || ROUTE_TREES.WR)[s.recRouteOverrides[idx] || 0] || ROUTE_TREES.WR[0];
      const mScore = getReceiverMatchup(s, idx);
      const num = r.pos === "TE" ? 87 : r.pos === "RB" ? 4 : (10 + idx * 3);
      if (s.bracketedRecIdx === idx) bracketX = anc.x;
      offRecs.push({ recIdx: idx, pos: r.pos, name: shortName(r.name), num, routeName: routeObj.name, fill: matchupColor(mScore), isSelected: idx === s.selectedRecIdx, x: anc.x, y: yForYd(losYd - anc.ydOff) });
    });

    const defPlayers = buildVerticalDefense(s.defLook, losYd, yForYd, W, bracketX);
    const routePaths = new Map();
    offRecs.forEach((r) => routePaths.set(r.recIdx, getVerticalRouteWaypoints(r.x, r.y, r.routeName, yForYd, losYd, W)));

    const selPlay = OFFENSE_PLAYS.find((p) => p.id === s.selectedPlayId) || OFFENSE_PLAYS[0];
    const isRunSel = selPlay.cat === "run" || selPlay.id === "jet_sweep" || selPlay.id === "fake_kick";

    // Pre-snap preview arrows (routes or run lane)
    if (s.possession === "user" && !s.awaitingPAT && s.showRoutes && !anim) {
      if (isRunSel) {
        const startPt = (selPlay.lane === "qb_mid" || selPlay.lane === "out_left") ? [qbBaseX, qbBaseY] : [recAnchors[3].x, yForYd(losYd - recAnchors[3].ydOff)];
        const lx = selPlay.lane === "out_right" ? W * 0.78 : selPlay.lane === "right" ? W * 0.64 : selPlay.lane === "out_left" ? W * 0.24 : W * 0.50;
        drawRouteArrow(ctx, [startPt, [lx, yForYd(losYd + 1.2)], [lx, yForYd(losYd + 8.5)]], "#4ade80", 3.5, true);
      } else if (["pass", "rpo", "trick"].includes(selPlay.cat)) {
        offRecs.forEach((r) => drawRouteArrow(ctx, routePaths.get(r.recIdx), r.isSelected ? "#facc15" : "rgba(255,255,255,0.38)", r.isSelected ? 3 : 1.7, true));
      }
    }

    // 6. Compute Natural 22-Player Motion During Live Play
    let qbX = qbBaseX, qbY = qbBaseY;
    let ballX = W * 0.5, ballY = losY, ballScale = 1, ballAir = false;
    let carrierPos = null, throwPt = null;

    if (anim) {
      if (anim.mode === "pass") {
        // QB smooth 5-step dropback + optional Play-Action fake
        const dropT = easeOut((t - 0.08) / 0.30);
        qbY = qbBaseY + dropT * 28;
        if (anim.playAction && t >= 0.14 && t <= 0.30) {
          qbX = qbBaseX + Math.sin(((t - 0.14) / 0.16) * Math.PI) * 18;
        }
        // Step up into throw at t=0.40..0.46
        if (t > 0.38 && anim.outcome !== "sack") {
          qbY -= easeOut((t - 0.38) / 0.10) * 10;
        }

        const targetRec = offRecs[anim.targetRecIdx] || offRecs[0];
        const targetPath = routePaths.get(targetRec.recIdx);
        const catchPt = pointAlongPath(targetPath, 0.80);
        throwPt = catchPt;
        const endY = yForYd(anim.endYd);
        const finalX = anim.wentOOB ? (catchPt[0] < W / 2 ? 32 : W - 32) : catchPt[0] + (catchPt[0] < W / 2 ? 12 : -12);

        if (t < 0.10) {
          // Shotgun snap
          const st = easeInOut(t / 0.10);
          ballX = W * 0.5; ballY = losY + (qbY - losY) * st;
        } else if (anim.outcome === "sack") {
          ballX = qbX; ballY = qbY; carrierPos = [qbX, qbY];
        } else if (t < 0.44) {
          // QB scans in pocket
          ballX = qbX + 5; ballY = qbY - 4;
        } else if (t < 0.72) {
          // Spiraling pass in the air
          const ft = (t - 0.44) / 0.28;
          ballAir = true;
          ballScale = 1 + Math.sin(ft * Math.PI) * 0.75;
          ballX = qbX + (catchPt[0] - qbX) * ft;
          ballY = qbY + (catchPt[1] - qbY) * ft - Math.sin(ft * Math.PI) * 34;
        } else if (anim.outcome === "complete") {
          // YAC run after the catch
          const yt = easeOut((t - 0.72) / 0.28);
          ballX = catchPt[0] + (finalX - catchPt[0]) * yt;
          ballY = catchPt[1] + (endY - catchPt[1]) * yt;
          carrierPos = [ballX, ballY];
        } else {
          // Incomplete or INT
          ballX = catchPt[0] + (anim.outcome === "incomplete" ? (t - 0.72) * 35 : 0);
          ballY = catchPt[1] - (anim.outcome === "incomplete" ? (t - 0.72) * 28 : 0);
        }
      } else if (anim.mode === "run") {
        const lane = anim.play.lane || "mid";
        const isQBRun = lane === "qb_mid" || lane === "out_left";
        const gapX = lane === "out_right" ? W * 0.78 : lane === "right" ? W * 0.63 : lane === "out_left" ? W * 0.22 : W * 0.50;
        const finalX = anim.wentOOB ? (lane === "out_left" ? 32 : W - 32) : gapX;
        const rbStartX = recAnchors[3].x, rbStartY = yForYd(losYd - recAnchors[3].ydOff);
        const endY = yForYd(anim.endYd);

        if (t < 0.10) {
          const st = easeInOut(t / 0.10);
          ballX = W * 0.5; ballY = losY + (qbBaseY - losY) * st;
        } else if (t < 0.26 && !isQBRun) {
          // QB pivots & hands off to RB at mesh point
          const ht = easeInOut((t - 0.10) / 0.16);
          qbX = qbBaseX + (rbStartX - qbBaseX) * 0.35 * ht;
          ballX = qbX + (rbStartX - qbX) * ht;
          ballY = qbBaseY + (rbStartY - qbBaseY) * ht;
          carrierPos = [ballX, ballY];
        } else {
          // Smooth curved run through the gap and upfield
          const rt = easeOut((t - (isQBRun ? 0.10 : 0.26)) / (isQBRun ? 0.90 : 0.74));
          const sx = isQBRun ? qbBaseX : rbStartX, sy = isQBRun ? qbBaseY : rbStartY;
          const runPath = [[sx, sy], [gapX, yForYd(losYd + 0.8)], [finalX, endY]];
          const pos = pointAlongPath(runPath, rt);
          ballX = pos[0]; ballY = pos[1];
          carrierPos = [ballX, ballY];
          if (isQBRun) { qbX = ballX; qbY = ballY; }
          else { qbX = qbBaseX - 24 * Math.min(1, rt * 1.5); qbY = qbBaseY + 12 * Math.min(1, rt); } // QB bootleg fake
        }
      } else if (anim.mode === "fg" || anim.mode === "punt") {
        ballAir = true;
        ballScale = 1 + Math.sin(t * Math.PI) * 0.85;
        ballX = W * 0.5 + (anim.made === false ? 95 * t : 0);
        ballY = qbBaseY + (yForYd(anim.endYd) - qbBaseY) * t - Math.sin(t * Math.PI) * 44;
      }

      if (carrierPos && t > 0.25) {
        anim.trail.push([carrierPos[0], carrierPos[1]]);
        if (anim.trail.length > 26) anim.trail.shift();
      }
    }

    // Draw subtle motion trail behind ball carrier
    if (anim && anim.trail.length > 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(anim.trail[0][0], anim.trail[0][1]);
      for (let i = 1; i < anim.trail.length; i++) ctx.lineTo(anim.trail[i][0], anim.trail[i][1]);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Draw 5 Offensive Linemen (Pass-pro pocket arc OR Run-blocking surge!)
    const olPositions = [];
    olXs.forEach((ox, i) => {
      let x = ox, y = yForYd(losYd - (i === 2 ? 0.9 : 1.3));
      if (anim) {
        const lt = easeOut(t * 2.2);
        if (anim.mode === "pass") {
          // Curved pass protection pocket: tackles kick-slide deeper & wider
          const depth = (i === 0 || i === 4) ? 20 : (i === 1 || i === 3) ? 13 : 9;
          const flare = i === 0 ? -12 : i === 4 ? 12 : 0;
          x += flare * lt + Math.sin(t * 28 + i) * 1.4;
          y += depth * lt;
        } else if (anim.mode === "run") {
          const lane = anim.play.lane || "mid";
          const wash = lane === "out_right" ? -10 : lane === "out_left" ? 10 : (i < 2 ? -10 : 10);
          x += wash * lt;
          y -= 16 * lt;
        }
      }
      olPositions.push([x, y]);
      const olFill = s.defLook.includes("Blitz") ? "#f97316" : (i % 2 === 0 ? "#22c55e" : "#eab308");
      drawPlayerPad(ctx, x, y, olNums[i], olFill, true);
    });

    // Extra backfield blocker / RB
    const extraAnc = usedRB ? recAnchors[4] : recAnchors[3];
    let exX = extraAnc.x, exY = yForYd(losYd - extraAnc.ydOff);
    if (anim) {
      if (anim.mode === "run" && !usedRB && anim.play.lane !== "qb_mid" && anim.play.lane !== "out_left" && carrierPos) {
        exX = carrierPos[0]; exY = carrierPos[1];
      } else if (anim.mode === "pass") {
        // Steps up to pick up pass rusher in the pocket
        exY -= 14 * easeOut(t * 2.5);
      } else {
        exY -= 18 * easeOut(t * 2);
      }
    }
    drawPlayerPad(ctx, exX, exY, usedRB ? 84 : 22, "#eab308", true);

    // QB
    drawPlayerPad(ctx, qbX, qbY, 12, "#eab308", true, shortName(s.scenario.qb));

    // 8. Draw Receivers (Running natural routes, YAC, or stalk-blocking!)
    const recLivePos = [];
    offRecs.forEach((r) => {
      let rx = r.x, ry = r.y;
      if (anim) {
        if (anim.mode === "run" && r.recIdx === rbRecIdx && anim.play.lane !== "qb_mid" && anim.play.lane !== "out_left" && carrierPos) {
          rx = carrierPos[0]; ry = carrierPos[1];
        } else if (anim.mode === "pass") {
          if (r.recIdx === anim.targetRecIdx && anim.outcome === "complete" && t >= 0.72 && carrierPos) {
            rx = carrierPos[0]; ry = carrierPos[1];
          } else {
            const rt = easeInOut(Math.min(1, t / 0.78));
            const pt = pointAlongPath(routePaths.get(r.recIdx), rt);
            rx = pt[0]; ry = pt[1];
          }
        } else {
          // Run play: WRs stalk-block upfield
          ry -= 34 * easeOut(t * 1.4);
        }
      }
      recLivePos.push([rx, ry]);
      clickableReceivers.push({ recIdx: r.recIdx, x: rx, y: ry, r: 24 });
      drawPlayerPad(ctx, rx, ry, r.num, r.fill, true, r.name, s.possession === "user" && !anim && r.isSelected);
    });

    // 9. Draw 11 Defenders (Authentic pass rush, CB trail coverage, LB scrape, Safety break & tackle!)
    defPlayers.forEach((d, idx) => {
      let dx = d.x, dy = d.y;
      if (anim) {
        if (anim.outcome === "sack" && (d.blitz || idx === 0)) {
          // Rusher beats tackle and sacks QB!
          const st = easeInOut(Math.min(1, t / 0.62));
          dx = d.x + (qbX - d.x) * st;
          dy = d.y + (qbY - d.y) * st;
        } else if (d.pos === "DE" || d.pos === "DT") {
          // Engage OL at the pocket edge
          const olTarget = olPositions[Math.min(4, idx)] || [W * 0.5, losY];
          const rt = easeOut(t * 2);
          dx = d.x + (olTarget[0] - d.x) * 0.65 * rt + Math.sin(t * 24 + idx) * 1.6;
          dy = d.y + (olTarget[1] - 14 - d.y) * 0.75 * rt;
        } else if (d.blitz) {
          const bt = easeOut(Math.min(1, t * 1.5));
          dx = d.x + (qbX - d.x) * 0.62 * bt;
          dy = d.y + (qbY - 16 - d.y) * 0.62 * bt;
        } else if (d.pos === "CB1" || d.pos === "CB2") {
          // Mirror left or right outside WR, then break on ball/carrier!
          const matchedRec = d.pos === "CB1" ? recLivePos[0] : (recLivePos[1] || recLivePos[0]);
          if (carrierPos && t > 0.68) {
            const pt = easeOut((t - 0.68) / 0.32);
            dx = d.x + (carrierPos[0] - d.x) * 0.75 * pt;
            dy = d.y + (carrierPos[1] - d.y) * 0.75 * pt;
          } else if (matchedRec && anim.mode === "pass") {
            const mt = easeOut(Math.min(1, t * 1.15));
            dx = d.x + (matchedRec[0] - d.x) * 0.62 * mt;
            dy = d.y + (matchedRec[1] - 26 - d.y) * 0.72 * mt;
          } else {
            dy = d.y - 18 * easeOut(t);
          }
        } else if (d.pos === "OLB" || d.pos === "MLB") {
          // Bite forward on Play Action or Run, otherwise drop into hook/curl zone
          if (anim.mode === "run" && carrierPos) {
            const pt = easeOut(Math.max(0, (t - 0.16) / 0.84));
            dx = d.x + (carrierPos[0] - d.x) * 0.82 * pt;
            dy = d.y + (carrierPos[1] - d.y) * 0.82 * pt;
          } else {
            const paBite = (anim.playAction && t < 0.34) ? Math.sin((t / 0.34) * Math.PI) * 18 : 0;
            dy = d.y - 24 * easeOut(t * 1.2) + paBite;
            if (carrierPos && t > 0.65) {
              const pt = easeOut((t - 0.65) / 0.35);
              dx += (carrierPos[0] - dx) * 0.6 * pt;
              dy += (carrierPos[1] - dy) * 0.6 * pt;
            }
          }
        } else {
          // Safeties: backpedal deep, then break on the throw or ball carrier
          if (throwPt && t > 0.46) {
            const focus = (carrierPos && t > 0.72) ? carrierPos : throwPt;
            const bt = easeOut((t - 0.46) / 0.54);
            dx = d.x + (focus[0] - d.x) * 0.68 * bt;
            dy = d.y - 18 + (focus[1] - (d.y - 18)) * 0.68 * bt;
          } else if (carrierPos && anim.mode === "run" && t > 0.35) {
            const bt = easeOut((t - 0.35) / 0.65);
            dx = d.x + (carrierPos[0] - d.x) * 0.65 * bt;
            dy = d.y + (carrierPos[1] - d.y) * 0.65 * bt;
          } else {
            dy = d.y - 34 * easeOut(t * 1.2);
          }
        }
      }
      const defFill = d.blitz ? "#ef4444" : (d.pos.startsWith("CB") || d.pos.endsWith("S") ? "#eab308" : "#22c55e");
      drawPlayerPad(ctx, dx, dy, d.num, defFill, false, d.label);
    });

    // 10. Football & Live Result Pill
    if (ballAir) {
      ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath(); ctx.ellipse(ballX, ballY + 22, 7.5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = "#92400e"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(ballX, ballY, 5 * ballScale, 8.2 * ballScale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    if (anim && t >= 0.80 && anim.bannerText) {
      ctx.save();
      ctx.font = "900 18px sans-serif";
      const tw = ctx.measureText(anim.bannerText).width, bx = W / 2, by = 68;
      ctx.fillStyle = "rgba(11, 14, 17, 0.92)"; ctx.strokeStyle = anim.bannerColor || "#facc15"; ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx - tw / 2 - 18, by - 19, tw + 36, 38, 10);
      else ctx.rect(bx - tw / 2 - 18, by - 19, tw + 36, 38);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = anim.bannerColor || "#facc15"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(anim.bannerText, bx, by + 1);
      ctx.restore();
    }
  }

  // -------------------- STICKY QUICK-SNAP BAR --------------------
  function ensureQuickSnapBar() {
    if ($("quick-snap-bar")) return;
    const gameView = $("view-game");
    if (!gameView) return;
    const bar = document.createElement("div");
    bar.id = "quick-snap-bar";
    bar.className = "quick-snap-bar";
    bar.innerHTML = `
      <div class="quick-snap-inner">
        <div class="snap-play-info">
          <small id="snap-bar-mode">Selected Play (Spacebar to Snap)</small>
          <strong id="snap-bar-play">Dig / Shallow In</strong>
        </div>
        <div class="snap-actions">
          <button class="chip chip-warn" id="snap-bar-to">TO (3)</button>
          <button class="btn-snap" id="btn-snap-ball">🏈 SNAP BALL</button>
        </div>
      </div>
    `;
    gameView.appendChild(bar);
    on("btn-snap-ball", "click", snapSelectedPlay);
    on("snap-bar-to", "click", () => handleClockAction("timeout"));
  }

  function updateQuickSnapBar() {
    ensureQuickSnapBar();
    const s = gameState, bar = $("quick-snap-bar");
    if (!bar || !s) return;
    bar.classList.toggle("hidden", s.awaitingPAT || s.finished);

    const toBtn = $("snap-bar-to");
    if (toBtn) { toBtn.disabled = s.userTO <= 0 || Boolean(liveAnim); toBtn.textContent = `TO (${s.userTO})`; }

    const snapBtn = $("btn-snap-ball");
    if (liveAnim) {
      if ($("snap-bar-mode")) $("snap-bar-mode").textContent = "LIVE PLAY IN PROGRESS";
      if (snapBtn) { snapBtn.disabled = true; snapBtn.textContent = "RUNNING..."; }
      return;
    }

    if (s.possession === "user") {
      const p = OFFENSE_PLAYS.find((x) => x.id === s.selectedPlayId) || OFFENSE_PLAYS[0];
      const rec = s.scenario.receivers[s.selectedRecIdx];
      const targetStr = (p.cat === "pass" || p.cat === "rpo") && rec ? ` → ${shortName(rec.name)}` : "";
      if ($("snap-bar-mode")) $("snap-bar-mode").textContent = `${s.tempo.toUpperCase()} · Tap play to change`;
      if ($("snap-bar-play")) $("snap-bar-play").textContent = `${p.name}${targetStr}`;
      if (snapBtn) { snapBtn.disabled = false; snapBtn.textContent = "🏈 SNAP BALL"; }
    } else {
      const d = DEFENSE_PLAYS.find((x) => x.id === s.selectedDefId) || DEFENSE_PLAYS[0];
      if ($("snap-bar-mode")) $("snap-bar-mode").textContent = "DEFENSE CALL";
      if ($("snap-bar-play")) $("snap-bar-play").textContent = d.name;
      if (snapBtn) { snapBtn.disabled = false; snapBtn.textContent = "🛡️ SNAP DEFENSE"; }
    }
  }

  // -------------------- RENDERERS --------------------
  function renderGame() {
    const s = gameState;
    if (!s) return;

    const modeSubs = { daily: "DAILY DRIVE", doubleheader: `DOUBLE HEADER · GAME ${s.dhLeg}`, survivor: `SURVIVOR · ${s.survivorRun} WINS`, boss: "BOSS BATTLE · THE GHOST", practice: `${s.scenario.season} ARCHIVE` };
    if ($("topbar-sub")) $("topbar-sub").textContent = modeSubs[s.mode] || "2001–2026 HISTORICAL EDITION";

    if ($("sb-away-abbr")) $("sb-away-abbr").textContent = s.scenario.userTeam;
    if ($("sb-away-score")) $("sb-away-score").textContent = s.userScore;
    if ($("sb-away-tos")) $("sb-away-tos").innerHTML = renderTimeoutBars(s.userTO);
    if ($("poss-user")) $("poss-user").classList.toggle("hidden", s.possession !== "user");

    if ($("sb-home-abbr")) $("sb-home-abbr").textContent = s.scenario.oppTeam;
    if ($("sb-home-score")) $("sb-home-score").textContent = s.oppScore;
    if ($("sb-home-tos")) $("sb-home-tos").innerHTML = renderTimeoutBars(s.oppTO);
    if ($("poss-opp")) $("poss-opp").classList.toggle("hidden", s.possession !== "opp");

    if ($("sb-qtr")) $("sb-qtr").textContent = s.quarter;
    if ($("sb-clock")) $("sb-clock").textContent = formatClock(s.clock);

    if ($("era-banner-year")) $("era-banner-year").textContent = `${s.rules.season} NFL Rules`;
    if ($("era-banner-summary")) $("era-banner-summary").textContent = s.rules.summaryLine;
    if ($("era-rules-drawer")) {
      $("era-rules-drawer").innerHTML = `
        <div class="rule-pill-box"><span>Kickoff Spot</span><strong>Own ${s.rules.kickoffSpot}${s.rules.dynamicKickoff ? " (Dynamic)" : ""}</strong></div>
        <div class="rule-pill-box"><span>Touchback Spot</span><strong>Own ${s.rules.touchbackSpot}-yd line</strong></div>
        <div class="rule-pill-box"><span>Extra Point (PAT)</span><strong>${s.rules.patKickYards} yds (${Math.round(s.rules.patMakeProb * 100)}%)</strong></div>
        <div class="rule-pill-box"><span>Onside Kick</span><strong>${s.rules.onsideRule}</strong></div>
        <div class="rule-pill-box"><span>Overtime</span><strong>${s.rules.otRule}</strong></div>
        <div class="rule-pill-box"><span>Def 2-Pt Return</span><strong>${s.rules.defCanReturn2Pt ? "Legal (2 pts)" : "Dead ball"}</strong></div>
      `;
    }

    const toGoLabel = s.yardLine + s.toGo >= 100 ? "Goal" : s.toGo;
    const spotLabel = formatSpotFriendly(s.yardLine);
    const clkLabel = s.clockRunning ? "clock running" : "clock stopped";

    if ($("sb-down")) $("sb-down").textContent = s.awaitingPAT ? `PAT / 2-PT TRY · ${s.scenario.userTeam}` : `${ordinal(s.down)} & ${toGoLabel} · ${spotLabel} · ${clkLabel}`;
    if ($("yc-spot")) $("yc-spot").textContent = `${ordinal(s.down)} & ${toGoLabel} · ${spotLabel}`;
    if ($("def-look-badge")) $("def-look-badge").textContent = s.possession === "user" ? s.defLook : `${s.scenario.oppTeam} Off`;
    if ($("wp-val")) $("wp-val").textContent = `${Math.round(s.currentWP * 100)}%`;

    const lastSnap = s.snaps[s.snaps.length - 1];
    if ($("fb-yd-head")) {
      if (lastSnap) {
        const wpB = Math.round(lastSnap.wpBefore * 100), wpA = Math.round(lastSnap.wpAfter * 100), d = wpA - wpB;
        $("fb-yd-head").textContent = lastSnap.ydHead || lastSnap.callName.toUpperCase();
        const dBox = $("fb-delta-box");
        dBox.textContent = d > 0 ? `+${d}` : String(d);
        dBox.className = `fb-delta-box ${d > 0 ? "pos" : d < 0 ? "neg" : "neu"}`;
        $("fb-desc").textContent = lastSnap.text;
        $("fb-wp-line").textContent = `Win chance ${wpB}% → ${wpA}%`;
        $("fb-critique").classList.remove("hidden");
        const lossPct = ((lastSnap.wpLoss || 0) * 100).toFixed(1);
        const preGood = (lastSnap.preSnapNote || "the best one.") === "the best one.";
        const line2 = lastSnap.color === "green"
          ? `Play call: <strong>as good as any</strong> (${lastSnap.bestPlayName} +${lossPct}%, inside simulation's margin).`
          : `Play call: <strong>${lastSnap.grade}</strong> — <strong>${lastSnap.bestPlayName}</strong> was better (+${lossPct}% win chance). NFL coaches call yours ~${lastSnap.nflFreq || 18}% here.`;
        $("fb-critique").innerHTML = `
          <div class="crit-line"><span class="crit-badge ${preGood ? "crit-green" : "crit-orange"}">${preGood ? "✓" : "!"}</span><span>Before the snap: <strong>${lastSnap.preSnapNote || "the best one."}</strong></span></div>
          <div class="crit-line"><span class="crit-badge crit-${lastSnap.color}">${lastSnap.symbol}</span><span>${line2}</span></div>
        `;
      } else {
        $("fb-yd-head").textContent = `${s.scenario.gameLabel.toUpperCase()} · ${s.scenario.season}`;
        $("fb-delta-box").textContent = `${Math.round(s.currentWP * 100)}%`;
        $("fb-delta-box").className = "fb-delta-box neu";
        $("fb-desc").textContent = s.defIntentNote || `${s.scenario.userTeam} takes over with ${formatClock(s.clock)} left. Defense shows ${s.defLook}.`;
        $("fb-wp-line").textContent = `Pick a play below, then press 🏈 SNAP BALL (or Spacebar)`;
        $("fb-critique").classList.add("hidden");
      }
    }

    const drawBtn = $("btn-toggle-drawing");
    if (drawBtn) { drawBtn.classList.toggle("active", s.showRoutes); drawBtn.textContent = s.showRoutes ? "✓ Drawing" : "Drawing"; }

    const isPAT = s.awaitingPAT, isDef = !isPAT && s.possession === "opp", isOff = !isPAT && s.possession === "user";
    if ($("tempo-row")) $("tempo-row").classList.toggle("hidden", !isOff);
    if ($("cat-tabs")) $("cat-tabs").classList.toggle("hidden", !isOff);
    if ($("route-bar")) $("route-bar").classList.toggle("hidden", !(isOff && (s.activeCat === "pass" || s.activeCat === "rpo")));
    if ($("plays-grid")) $("plays-grid").classList.toggle("hidden", !isOff);
    if ($("defense-console")) $("defense-console").classList.toggle("hidden", !isDef);
    if ($("pat-console")) $("pat-console").classList.toggle("hidden", !isPAT);

    if (isOff) renderOffenseConsole(s);
    if (isDef) renderDefenseConsole(s);
    if (isPAT) renderPATConsole(s);

    if ($("log-play-count")) $("log-play-count").textContent = `${s.snaps.length} snap${s.snaps.length === 1 ? "" : "s"}`;
    if ($("play-log-list")) {
      $("play-log-list").innerHTML = s.snaps.slice().reverse().map((sn) => `
        <div class="log-item">
          <div><span class="crit-badge crit-${sn.color}" style="margin-right:6px">${sn.symbol}</span><strong>${sn.callName}:</strong> ${sn.text}</div>
          <span class="muted">${Math.round(sn.wpAfter * 100)}%</span>
        </div>
      `).join("") || `<div class="muted">Select a play and click 🏈 SNAP BALL.</div>`;
    }

    updateQuickSnapBar();
    drawField(s);
  }

  function renderOffenseConsole(s) {
    document.querySelectorAll("#tempo-row .chip[data-tempo]").forEach((b) => b.classList.toggle("active", b.dataset.tempo === s.tempo));
    if ($("btn-timeout")) { $("btn-timeout").disabled = s.userTO <= 0; $("btn-timeout").textContent = `TO (${s.userTO})`; }
    if ($("btn-spike")) $("btn-spike").disabled = !s.clockRunning || s.down >= 4;
    document.querySelectorAll(".cat-tab").forEach((t) => t.classList.toggle("active", t.dataset.cat === s.activeCat));
    if ($("btn-pa-toggle")) $("btn-pa-toggle").textContent = `Play Action: ${s.playAction ? "ON" : "OFF"}`;
    if ($("btn-oob-toggle")) $("btn-oob-toggle").textContent = `Sideline: ${s.sidelineFocus ? "ON" : "OFF"}`;

    if ($("receivers-row")) {
      $("receivers-row").innerHTML = s.scenario.receivers.map((r, i) => {
        const posGroup = r.pos.startsWith("WR") ? "WR" : r.pos === "TE" ? "TE" : "RB";
        const route = (ROUTE_TREES[posGroup] || ROUTE_TREES.WR)[s.recRouteOverrides[i] || 0] || ROUTE_TREES.WR[0];
        const mColor = matchupColor(getReceiverMatchup(s, i));
        return `<div class="rec-card ${i === s.selectedRecIdx ? "selected" : ""}" data-rec="${i}"><div class="rec-name"><span>${shortName(r.name)}${s.bracketedRecIdx === i ? " · 2x" : ""}</span><span class="rec-dot" style="background:${mColor}"></span></div><div class="rec-meta">${r.pos} · <strong>${route.name}</strong></div></div>`;
      }).join("");
    }
    if ($("plays-grid")) {
      const plays = OFFENSE_PLAYS.filter((p) => p.cat === s.activeCat);
      const fgDist = 100 - s.yardLine + 17;
      $("plays-grid").innerHTML = plays.map((p) => {
        let sub = p.desc;
        if (p.id === "field_goal") sub = `${fgDist}-yd attempt · ~${Math.round(fgMakeProbability(fgDist, s.scenario.kickerRange || 54) * 100)}% make rate`;
        else if (p.id === "onside_kick") sub = `${s.rules.season} rule: ${Math.round(s.rules.onsideProb * 100)}% recovery`;
        return `<button class="play-btn ${p.id === s.selectedPlayId ? "selected" : ""}" data-play="${p.id}"><strong>${p.name}</strong><span>${sub}</span></button>`;
      }).join("");
    }
  }

  function renderDefenseConsole(s) {
    if ($("btn-def-timeout")) { $("btn-def-timeout").disabled = s.userTO <= 0; $("btn-def-timeout").textContent = `Timeout (${s.userTO})`; }
    if ($("def-plays-grid")) {
      $("def-plays-grid").innerHTML = DEFENSE_PLAYS.map((d) => `<button class="play-btn ${d.id === s.selectedDefId ? "selected" : ""}" data-def="${d.id}"><strong>${d.name}</strong><span>${d.desc}</span></button>`).join("");
    }
  }

  function renderPATConsole(s) {
    if ($("pat-title")) $("pat-title").textContent = `Touchdown ${s.scenario.userTeam}! (${s.userScore}–${s.oppScore})`;
    if ($("pat-era-note")) $("pat-era-note").textContent = `${s.rules.season} NFL Rule: Extra Point is a ${s.rules.patKickYards}-yard kick (${Math.round(s.rules.patMakeProb * 100)}% avg).`;
    if ($("btn-kick-pat")) $("btn-kick-pat").textContent = `Kick ${s.rules.patKickYards}-Yd PAT`;
  }

  // -------------------- DAILY, HOME, ARCHIVE & REPORT CARD --------------------
  function getTodayKey(offsetDays = 0) {
    const d = new Date(); d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function getDailyScenario(dateKey = getTodayKey()) {
    let hash = 0; for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    const dayNum = Math.max(1, Math.floor((new Date(dateKey + "T00:00:00") - new Date("2025-01-01T00:00:00")) / 86400000) + 1);
    return { scenario: window.SCENARIOS[hash % window.SCENARIOS.length], dayNum };
  }
  function getDoubleHeaderSecondScenario(firstId) {
    const pool = window.SCENARIOS.filter((sc) => sc.id !== firstId);
    const key = getTodayKey() + "-dh2";
    let hash = 0; for (let i = 0; i < key.length; i++) hash = (hash * 33 + key.charCodeAt(i)) >>> 0;
    return pool[hash % pool.length];
  }

  function switchView(viewName) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    if ($(`view-${viewName}`)) $(`view-${viewName}`).classList.add("active");
    const navBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
    if (navBtn) navBtn.classList.add("active");
    if (viewName === "home") { if ($("topbar-sub")) $("topbar-sub").textContent = "2001–2026 HISTORICAL EDITION"; renderHome(); }
    if (viewName === "practice") renderArchive();
    if (viewName === "report") renderReportCard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderHome() {
    const { scenario, dayNum } = getDailyScenario();
    const rules = window.getRulebook(scenario.season, scenario.isPlayoffs);
    const doneToday = playerStats.dailyCompleted[getTodayKey()];

    if ($("home-daily-num")) $("home-daily-num").textContent = `Today's Drive · No. ${dayNum}`;
    if ($("home-daily-type")) $("home-daily-type").textContent = scenario.gameLabel;
    if ($("home-daily-era")) $("home-daily-era").textContent = `${scenario.season} Rules`;
    if ($("home-daily-title")) $("home-daily-title").textContent = `${scenario.userTeam} vs ${scenario.oppTeam}: ${scenario.title}`;
    if ($("home-daily-sub")) $("home-daily-sub").textContent = `${scenario.date} · QB: ${scenario.qb} · Coach: ${scenario.coach} · ${rules.summaryLine}`;
    if ($("home-daily-snapshot")) {
      $("home-daily-snapshot").innerHTML = `
        <span class="snap-chip">${scenario.userTeam} ${scenario.userScore} – ${scenario.oppScore} ${scenario.oppTeam}</span>
        <span class="snap-chip">${scenario.quarter} · ${formatClock(scenario.clock)}</span>
        <span class="snap-chip">${ordinal(scenario.down)} & ${scenario.toGo} · ${formatSpotFriendly(scenario.yardLine)}</span>
        <span class="snap-chip">Timeouts: ${scenario.userTO}</span>
      `;
    }
    if ($("btn-play-daily")) $("btn-play-daily").textContent = doneToday ? `Replay Today's Drive (Best: ${doneToday.score}/100)` : "Play Today's NFL Drive";

    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let stripHtml = "";
    for (let o = -6; o <= 0; o++) {
      const k = getTodayKey(o), d = new Date(); d.setDate(d.getDate() + o);
      const rec = playerStats.dailyCompleted[k];
      stripHtml += `<div class="day-box ${rec ? "done" : ""}"><span>${o === 0 ? "Today" : dayNames[d.getDay()]}</span><strong>${rec ? (rec.won ? "✓ " + rec.score : "✗ " + rec.score) : "—"}</strong></div>`;
    }
    if ($("home-week-strip")) $("home-week-strip").innerHTML = stripHtml;
    if ($("home-survivor-best")) $("home-survivor-best").textContent = `Best streak: ${playerStats.survivorBest}`;
    if ($("home-boss-record")) $("home-boss-record").textContent = `Record: ${playerStats.bossWins}-${playerStats.bossLosses}`;
    if ($("home-archive-count")) $("home-archive-count").textContent = `${window.SCENARIOS.length} Real Scenarios (2001–2025)`;
    if ($("home-gpa-preview")) $("home-gpa-preview").textContent = `GPA: ${computeGPA(playerStats.scores)}`;
  }

  function startDaily() { launchScenario(getDailyScenario().scenario, "daily"); }
  function startDoubleHeader() { launchScenario(getDailyScenario().scenario, "doubleheader", { dhLeg: 1, dhFirstScore: 0 }); }
  function startSurvivor(run = 0) { launchScenario(window.SCENARIOS[Math.floor(Math.random() * window.SCENARIOS.length)], "survivor", { survivorRun: run }); }
  function startBoss() { const pool = window.SCENARIOS.filter((s) => s.type === "comeback" || s.type === "tied"); launchScenario(pool[Math.floor(Math.random() * pool.length)], "boss"); }

  function launchScenario(scenario, mode = "practice", extra = {}) {
    liveAnim = null;
    gameState = createGameState(scenario, mode, extra);
    if ($("era-rules-drawer")) $("era-rules-drawer").classList.add("hidden");
    switchView("game");
    renderGame();
  }

  function computeDriveScore(s) { return s.snaps.length ? Math.round(s.snaps.reduce((a, b) => a + (b.pts || 80), 0) / s.snaps.length) : 0; }
  function matchCoachStyle(s) {
    const t = s.tendencies, passPct = t.pass / Math.max(1, t.pass + t.run);
    if (t.trick >= 1 || t.fourthGo >= 2) return "Dan Campbell";
    if (t.deep >= 2 && passPct > 0.65) return "Andy Reid";
    if (passPct >= 0.72 && t.hurry >= 2) return "Sean McVay";
    if (passPct <= 0.42) return "Jim Harbaugh";
    if (s.userTO === 0 && s.won) return "Bill Belichick";
    return "Kyle Shanahan";
  }

  function finishDrive(won) {
    const s = gameState;
    if (!s || s.finished) return;
    s.finished = true; s.won = won;
    const finalScore = Math.min(100, Math.max(15, Math.round(computeDriveScore(s) * 0.8 + (won ? 20 : 0))));
    const percentile = Math.min(99, Math.max(5, Math.round(100 - finalScore * 0.88)));
    const coachMatch = matchCoachStyle(s);
    const emojiGrid = s.snaps.map((sn) => sn.emoji || "🟨").join("") || "🟩";

    playerStats.totalDrives += 1;
    if (won) playerStats.totalWins += 1;
    if (won && !s.scenario.realCoachWon) playerStats.beatRealCoachCount += 1;
    playerStats.scores.push(finalScore);
    playerStats.coachTallies[coachMatch] = (playerStats.coachTallies[coachMatch] || 0) + 1;

    const todayKey = getTodayKey();
    if (s.mode === "daily") {
      const prev = playerStats.dailyCompleted[todayKey];
      if (!prev || finalScore > prev.score) playerStats.dailyCompleted[todayKey] = { score: finalScore, won, grid: emojiGrid, scenarioId: s.scenario.id };
      if (playerStats.lastDailyDate !== todayKey) { playerStats.streak += 1; playerStats.lastDailyDate = todayKey; }
    } else if (s.mode === "survivor" && won) {
      s.survivorRun += 1;
      if (s.survivorRun > playerStats.survivorBest) playerStats.survivorBest = s.survivorRun;
    } else if (s.mode === "boss") {
      if (won) playerStats.bossWins += 1; else playerStats.bossLosses += 1;
    }

    if (won && s.startWP <= 0.25) playerStats.badges.miracle = true;
    if (won && !s.scenario.realCoachWon) playerStats.badges.rewrite = true;
    if (finalScore >= 92) playerStats.badges.mastermind = true;
    if (s.mode === "boss" && won) playerStats.badges.ghostbuster = true;
    if (playerStats.survivorBest >= 3) playerStats.badges.survivor3 = true;
    if (s.rules.season <= 2010 && won) playerStats.badges.oldschool = true;

    playerStats.history.unshift({ date: todayKey, title: `${s.scenario.season} ${s.scenario.userTeam} vs ${s.scenario.oppTeam}`, mode: s.mode, won, score: finalScore, grid: emojiGrid });
    playerStats.history = playerStats.history.slice(0, 25);
    saveStats();

    const banner = $("res-outcome-banner");
    if (banner) { banner.textContent = won ? "DRIVE VICTORY" : "DRIVE FALLS SHORT"; banner.className = `results-banner ${won ? "win" : "loss"}`; }
    if ($("res-scenario-name")) $("res-scenario-name").textContent = `${s.scenario.gameLabel} (${s.scenario.season}): ${s.scenario.title}`;
    if ($("res-final-score")) $("res-final-score").textContent = `Final: ${s.scenario.userTeam} ${s.userScore} – ${s.oppScore} ${s.scenario.oppTeam} · ${s.rules.season} Rulebook`;
    if ($("res-score-num")) $("res-score-num").textContent = `${finalScore}/100`;
    if ($("res-percentile")) $("res-percentile").textContent = `Top ${percentile}%`;
    if ($("res-coach-match")) $("res-coach-match").textContent = coachMatch;
    if ($("res-emoji-grid")) $("res-emoji-grid").textContent = emojiGrid;
    if ($("res-history-text")) $("res-history-text").textContent = s.scenario.realSummary;

    const nextBtn = $("btn-res-next");
    if (nextBtn) {
      if (s.mode === "doubleheader" && s.dhLeg === 1) {
        nextBtn.textContent = "Play Game 2 of Double Header →";
        nextBtn.onclick = () => launchScenario(getDoubleHeaderSecondScenario(s.scenario.id), "doubleheader", { dhLeg: 2, dhFirstScore: finalScore });
      } else if (s.mode === "survivor" && won) {
        nextBtn.textContent = `Next Survivor Drive (Streak: ${s.survivorRun}) →`;
        nextBtn.onclick = () => startSurvivor(s.survivorRun);
      } else {
        nextBtn.textContent = "View Season Report Card";
        nextBtn.onclick = () => switchView("report");
      }
    }
    if ($("btn-copy-share")) $("btn-copy-share").onclick = () => copyText(`Two-Minute Drill (${s.scenario.season} Rules)\n${s.scenario.gameLabel}: ${s.scenario.userTeam} ${s.userScore}-${s.oppScore} ${s.scenario.oppTeam} ${won ? "🏆" : "❌"}\n${emojiGrid} (${finalScore}/100 · Coach Match: ${coachMatch})`, $("btn-copy-share"), "Copied!");
    if ($("btn-res-replay")) $("btn-res-replay").onclick = () => launchScenario(s.scenario, s.mode);
    if ($("btn-res-home")) $("btn-res-home").onclick = () => switchView("home");
    updateQuickSnapBar();
    switchView("results");
  }

  function renderArchive() {
    const era = $("filter-era") ? $("filter-era").value : "all";
    const type = $("filter-type") ? $("filter-type").value : "all";
    const list = window.SCENARIOS.filter((sc) => {
      const r = window.getRulebook(sc.season, sc.isPlayoffs);
      return (era === "all" || r.eraBucket === era) && (type === "all" || sc.type === type);
    });
    if ($("archive-grid")) {
      $("archive-grid").innerHTML = list.map((sc) => {
        const r = window.getRulebook(sc.season, sc.isPlayoffs);
        return `<div class="archive-card" data-scid="${sc.id}"><div class="hero-meta" style="margin-bottom:0.35rem"><span class="pill pill-era">${sc.season} Rules</span><span class="pill pill-muted">${sc.gameLabel}</span></div><h4>${sc.userTeam} vs ${sc.oppTeam} · ${sc.title}</h4><p>${sc.userTeam} ${sc.userScore}–${sc.oppScore} ${sc.oppTeam} · ${sc.quarter} ${formatClock(sc.clock)} · ${r.summaryLine}</p></div>`;
      }).join("") || `<p class="muted">No scenarios match those filters.</p>`;
    }
  }

  const BADGE_DEFS = [
    { id: "miracle", title: "Miracle Worker", desc: "Win a drive starting under 25% Win Prob" },
    { id: "rewrite", title: "History Rewritten", desc: "Win a real scenario the NFL coach lost" },
    { id: "mastermind", title: "Offensive Mastermind", desc: "Score 92+ on a single drive" },
    { id: "ghostbuster", title: "Ghostbuster", desc: "Defeat The Ghost in Boss Mode" },
    { id: "survivor3", title: "Clutch Survivor", desc: "Reach a 3-game Survivor streak" },
    { id: "oldschool", title: "Old School Rules", desc: "Win a 2001–2010 era game (30-yd KO / 20-yd TB)" }
  ];

  function computeGPA(scores) {
    if (!scores.length) return "—";
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return avg >= 93 ? "A+" : avg >= 88 ? "A" : avg >= 83 ? "A-" : avg >= 78 ? "B+" : avg >= 72 ? "B" : avg >= 65 ? "C+" : "C";
  }

  function renderReportCard() {
    const st = playerStats;
    const avg = st.scores.length ? Math.round(st.scores.reduce((a, b) => a + b, 0) / st.scores.length) : 0;
    const wr = st.totalDrives ? Math.round((st.totalWins / st.totalDrives) * 100) : 0;
    if ($("rc-gpa")) $("rc-gpa").textContent = computeGPA(st.scores);
    if ($("rc-total")) $("rc-total").textContent = st.totalDrives;
    if ($("rc-winrate")) $("rc-winrate").textContent = `${wr}%`;
    if ($("rc-avg")) $("rc-avg").textContent = `${avg}/100`;
    if ($("rc-beat-coach")) $("rc-beat-coach").textContent = `${st.beatRealCoachCount}×`;
    if ($("rc-badges")) $("rc-badges").innerHTML = BADGE_DEFS.map((b) => `<div class="badge-item ${st.badges[b.id] ? "unlocked" : ""}"><strong>${st.badges[b.id] ? "🏅 " : "🔒 "}${b.title}</strong><span>${b.desc}</span></div>`).join("");
    const coaches = Object.entries(st.coachTallies).sort((a, b) => b[1] - a[1]);
    if ($("rc-coaches")) $("rc-coaches").innerHTML = coaches.length ? coaches.map(([n, c]) => `<span class="snap-chip">${n} (${c})</span>`).join("") : `<span class="muted">Complete a drive to unlock your NFL coach comp.</span>`;
    if ($("rc-history")) $("rc-history").innerHTML = st.history.map((h) => `<div class="log-item"><div><strong>${h.title}</strong> <span class="muted">(${h.mode})</span></div><div>${h.grid} · <strong>${h.won ? "W" : "L"} ${h.score}</strong></div></div>`).join("") || `<div class="muted">No completed drives yet.</div>`;
  }

  // -------------------- HELPERS --------------------
  function logSnap(s, entry) { s.snaps.push(entry); }
  function shortName(full) { if (!full) return ""; const p = full.trim().split(" "); return p.length < 2 ? full : `${p[0][0]}. ${p.slice(1).join(" ")}`; }
  function formatClock(sec) { const c = Math.max(0, Math.floor(sec)); return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, "0")}`; }
  function formatSpotFriendly(yd) { return yd === 50 ? "the 50" : yd < 50 ? `own ${yd}` : `their ${100 - yd}`; }
  function renderTimeoutBars(n) { let h = ""; for (let i = 0; i < 3; i++) h += `<span class="to-bar ${i < n ? "" : "used"}"></span>`; return h; }
  function ordinal(n) { return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : "4th"; }
  function copyText(text, btn, doneLabel) {
    navigator.clipboard?.writeText(text).then(() => { const o = btn.textContent; btn.textContent = doneLabel; setTimeout(() => (btn.textContent = o), 1800); }).catch(() => alert(text));
  }
  function selectOrCycleReceiver(idx) {
    if (!gameState || liveAnim) return;
    if (gameState.selectedRecIdx === idx) {
      const rec = gameState.scenario.receivers[idx];
      const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
      const len = (ROUTE_TREES[posGroup] || ROUTE_TREES.WR).length;
      gameState.recRouteOverrides[idx] = ((gameState.recRouteOverrides[idx] || 0) + 1) % len;
    } else { gameState.selectedRecIdx = idx; }
    renderGame();
  }

  // -------------------- INIT --------------------
  function initApp() {
    try {
      injectSnapStyles();
      if (typeof window.getRulebook !== "function") { showInitError("rules.js missing."); return; }
      if (!Array.isArray(window.SCENARIOS) || !window.SCENARIOS.length) { showInitError("scenarios.js missing."); return; }

      on("nav-home", "click", () => switchView("home"));
      on("brand-center", "click", () => switchView("home"));
      document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.dataset.view;
          if (v === "daily") startDaily(); else if (v === "survivor") startSurvivor(0); else if (v === "boss") startBoss(); else switchView(v);
        });
      });

      on("btn-play-daily", "click", startDaily);
      on("btn-play-doubleheader", "click", startDoubleHeader);
      document.querySelectorAll(".mode-card").forEach((card) => {
        card.addEventListener("click", () => {
          const m = card.dataset.launch;
          if (m === "survivor") startSurvivor(0); else if (m === "boss") startBoss(); else switchView(m);
        });
      });

      on("btn-toggle-rules", "click", () => { if ($("era-rules-drawer")) $("era-rules-drawer").classList.toggle("hidden"); });
      on("btn-toggle-drawing", "click", () => { if (!gameState) return; gameState.showRoutes = !gameState.showRoutes; renderGame(); });

      on("field-canvas", "click", (e) => {
        if (!gameState || gameState.possession !== "user" || gameState.awaitingPAT || liveAnim) return;
        const c = $("field-canvas"), r = c.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * c.width, y = ((e.clientY - r.top) / r.height) * c.height;
        for (const rec of clickableReceivers) { if (Math.hypot(x - rec.x, y - rec.y) <= rec.r) { selectOrCycleReceiver(rec.recIdx); return; } }
      });

      document.querySelectorAll("#tempo-row .chip[data-tempo]").forEach((btn) => {
        btn.addEventListener("click", () => { if (!gameState || liveAnim) return; gameState.tempo = btn.dataset.tempo; renderGame(); });
      });

      on("btn-timeout", "click", () => handleClockAction("timeout"));
      on("btn-def-timeout", "click", () => handleClockAction("timeout"));
      on("btn-spike", "click", () => handleClockAction("spike"));
      on("btn-kneel", "click", () => handleClockAction("kneel"));

      document.querySelectorAll(".cat-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          if (!gameState || liveAnim) return;
          gameState.activeCat = tab.dataset.cat;
          const first = OFFENSE_PLAYS.find((p) => p.cat === gameState.activeCat);
          if (first) gameState.selectedPlayId = first.id;
          renderGame();
        });
      });

      on("btn-pa-toggle", "click", () => { if (!gameState || liveAnim) return; gameState.playAction = !gameState.playAction; renderGame(); });
      on("btn-oob-toggle", "click", () => { if (!gameState || liveAnim) return; gameState.sidelineFocus = !gameState.sidelineFocus; renderGame(); });

      on("receivers-row", "click", (e) => { const c = e.target.closest(".rec-card"); if (c) selectOrCycleReceiver(Number(c.dataset.rec)); });

      // Single click selects & previews on field; click 🏈 SNAP BALL (or double-click) to run live!
      on("plays-grid", "click", (e) => { const b = e.target.closest(".play-btn"); if (!b || !gameState || liveAnim) return; gameState.selectedPlayId = b.dataset.play; renderGame(); });
      on("plays-grid", "dblclick", (e) => { const b = e.target.closest(".play-btn"); if (b && !liveAnim) runOffensePlay(b.dataset.play); });

      on("def-plays-grid", "click", (e) => { const b = e.target.closest(".play-btn"); if (!b || !gameState || liveAnim) return; gameState.selectedDefId = b.dataset.def; renderGame(); });
      on("def-plays-grid", "dblclick", (e) => { const b = e.target.closest(".play-btn"); if (b && !liveAnim) callDefensePlay(b.dataset.def); });
      on("btn-sim-def-drive", "click", simRestOfDefenseDrive);

      on("btn-kick-pat", "click", () => resolvePAT("pat"));
      on("btn-go-2pt-pass", "click", () => resolvePAT("2pt_pass"));
      on("btn-go-2pt-run", "click", () => resolvePAT("2pt_run"));

      document.addEventListener("keydown", (e) => {
        if (e.code === "Space" && $("view-game")?.classList.contains("active") && !e.target.matches("button, input, select")) {
          e.preventDefault();
          snapSelectedPlay();
        }
      });

      on("filter-era", "change", renderArchive);
      on("filter-type", "change", renderArchive);
      on("btn-random-scenario", "click", () => launchScenario(window.SCENARIOS[Math.floor(Math.random() * window.SCENARIOS.length)], "practice"));
      on("archive-grid", "click", (e) => { const c = e.target.closest(".archive-card"); if (!c) return; const sc = window.SCENARIOS.find((x) => x.id === c.dataset.scid); if (sc) launchScenario(sc, "practice"); });

      on("btn-share-report", "click", () => {
        const st = playerStats, avg = st.scores.length ? Math.round(st.scores.reduce((a, b) => a + b, 0) / st.scores.length) : 0;
        copyText(`Two-Minute Drill (2001–2026) Report Card\nGPA: ${computeGPA(st.scores)} · Drives: ${st.totalDrives} · Avg: ${avg}/100 · Survivor Best: ${st.survivorBest} · Boss: ${st.bossWins}-${st.bossLosses}`, $("btn-share-report"), "Copied!");
      });
      on("btn-reset-stats", "click", () => { if (confirm("Reset all local stats, streaks, and badges?")) { playerStats = defaultStats(); saveStats(); renderReportCard(); } });

      ensureQuickSnapBar();
      renderHome();
    } catch (err) {
      showInitError(err && err.message ? err.message : String(err));
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initApp);
  else initApp();
})();
