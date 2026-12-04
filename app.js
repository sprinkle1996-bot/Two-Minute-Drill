/* ==========================================================================
   TWO-MINUTE DRILL (2001–2026) — COMPLETE app.js
   Includes: 27-play offense playbook, 8 defensive looks, The Ghost Boss AI,
   Win Probability grading, 11-on-11 animated canvas + route trees, all modes,
   and Season Report Card.
   ========================================================================== */

const STORAGE_KEY = "tmd_25yr_stats_v1";
const $ = (id) => document.getElementById(id);

// -------------------- PERSISTENT PLAYER STATS --------------------
function defaultStats() {
  return {
    dailyCompleted: {}, // { "YYYY-MM-DD": { score, won, grid, scenarioId } }
    streak: 0,
    lastDailyDate: null,
    freezes: 0,
    survivorBest: 0,
    bossWins: 0,
    bossLosses: 0,
    totalDrives: 0,
    totalWins: 0,
    beatRealCoachCount: 0,
    scores: [],
    coachTallies: {},
    badges: {},
    history: []
  };
}

let playerStats = loadStats();

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultStats(), ...JSON.parse(raw) } : defaultStats();
  } catch {
    return defaultStats();
  }
}

function saveStats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(playerStats));
  } catch (e) {
    console.warn("Could not save stats:", e);
  }
}

// -------------------- PLAYBOOK (27 OFFENSIVE PLAYS) --------------------
const OFFENSE_PLAYS = [
  // PASS (10)
  { id: "slants", cat: "pass", name: "Quick Slants", desc: "Fast timing · Beats Blitz", airYds: 6, yac: 4, comp: 0.71, intRate: 0.028, sackRate: 0.03, oob: 0.10, time: 5, beats: ["Blitz", "Zero Blitz"], weak: ["Loaded Box", "Nickel"] },
  { id: "stick", cat: "pass", name: "Stick / Flat", desc: "High % checkdown · Sideline option", airYds: 4, yac: 3, comp: 0.76, intRate: 0.015, sackRate: 0.03, oob: 0.45, time: 5, beats: ["Soft Shell", "Blitz", "Prevent"], weak: ["Loaded Box"] },
  { id: "mesh", cat: "pass", name: "Mesh / Drag", desc: "Crossers vs Man · High YAC", airYds: 5, yac: 6, comp: 0.70, intRate: 0.02, sackRate: 0.05, oob: 0.15, time: 6, beats: ["Blitz", "Zero Blitz", "Base"], weak: ["Nickel"] },
  { id: "quick_out", cat: "pass", name: "Quick Out", desc: "Sideline clock-stopper", airYds: 8, yac: 2, comp: 0.66, intRate: 0.035, sackRate: 0.04, oob: 0.78, time: 5, beats: ["Soft Shell", "Prevent"], weak: ["Nickel"] },
  { id: "curl", cat: "pass", name: "Curl / Hitch", desc: "Sit in soft zone · Reliable chains", airYds: 9, yac: 2, comp: 0.67, intRate: 0.025, sackRate: 0.06, oob: 0.25, time: 6, beats: ["Soft Shell", "Prevent", "Base"], weak: ["Blitz"] },
  { id: "dig", cat: "pass", name: "Dig / Shallow In", desc: "Intermediate middle · 12-16 yds", airYds: 13, yac: 4, comp: 0.59, intRate: 0.035, sackRate: 0.08, oob: 0.08, time: 7, beats: ["Base", "Soft Shell"], weak: ["Zero Blitz", "Blitz"] },
  { id: "corner", cat: "pass", name: "Corner / Sail", desc: "Deep sideline · Great for 2-min", airYds: 17, yac: 3, comp: 0.52, intRate: 0.04, sackRate: 0.09, oob: 0.72, time: 7, beats: ["Loaded Box", "Base"], weak: ["Prevent", "Zero Blitz"] },
  { id: "seam", cat: "pass", name: "Seam / Post", desc: "Split safeties · Explosive chunk", airYds: 20, yac: 5, comp: 0.47, intRate: 0.05, sackRate: 0.10, oob: 0.10, time: 8, beats: ["Loaded Box", "Nickel"], weak: ["Prevent", "Zero Blitz"] },
  { id: "fade", cat: "pass", name: "Go / Fade", desc: "1-on-1 boundary shot", airYds: 26, yac: 4, comp: 0.36, intRate: 0.055, sackRate: 0.10, oob: 0.55, time: 8, beats: ["Loaded Box", "Zero Blitz"], weak: ["Prevent", "Soft Shell"] },
  { id: "hail_mary", cat: "pass", name: "Hail Mary", desc: "Desperation end-zone heave", airYds: 42, yac: 0, comp: 0.13, intRate: 0.16, sackRate: 0.14, oob: 0.05, time: 9, beats: ["Loaded Box"], weak: ["Prevent"] },

  // RUN (7)
  { id: "inside_zone", cat: "run", name: "Inside Zone", desc: "Balanced interior rush", avgYds: 4.3, spread: 4, fumble: 0.011, oob: 0.05, time: 5, beats: ["Soft Shell", "Prevent", "Nickel"], weak: ["Loaded Box", "Goal Line"] },
  { id: "power", cat: "run", name: "Power / Iso", desc: "Downhill lead blocker · Short yardage", avgYds: 3.9, spread: 3.5, fumble: 0.012, oob: 0.04, time: 5, beats: ["Soft Shell", "Nickel"], weak: ["Loaded Box", "Goal Line"] },
  { id: "off_tackle", cat: "run", name: "Off-Tackle Strong", desc: "C-gap crease · Physical gain", avgYds: 4.5, spread: 5, fumble: 0.012, oob: 0.14, time: 5, beats: ["Soft Shell", "Base"], weak: ["Loaded Box"] },
  { id: "outside_zone", cat: "run", name: "Outside Zone / Toss", desc: "Attack perimeter · Can get OOB", avgYds: 4.8, spread: 6.5, fumble: 0.014, oob: 0.38, time: 6, beats: ["Loaded Box", "Goal Line"], weak: ["Blitz", "Nickel"] },
  { id: "draw", cat: "run", name: "Shotgun Draw", desc: "Punishes pass rush & soft shell", avgYds: 5.4, spread: 5.5, fumble: 0.012, oob: 0.08, time: 6, beats: ["Prevent", "Soft Shell", "Blitz"], weak: ["Loaded Box"] },
  { id: "qb_sneak", cat: "run", name: "QB Sneak", desc: "82% conversion on 1 yard", avgYds: 1.8, spread: 1.4, fumble: 0.008, oob: 0.0, time: 4, beats: ["Soft Shell", "Base", "Nickel"], weak: ["Goal Line"] },
  { id: "qb_keeper", cat: "run", name: "QB Keeper / Boot", desc: "Edge read · High upside", avgYds: 5.2, spread: 6, fumble: 0.02, oob: 0.32, time: 6, beats: ["Loaded Box", "Base"], weak: ["Blitz", "Zero Blitz"] },

  // RPO (3)
  { id: "rpo_slant", cat: "rpo", name: "RPO Slant", desc: "Read LB · Run or quick slant", airYds: 7, yac: 4, comp: 0.72, intRate: 0.025, sackRate: 0.02, oob: 0.12, time: 5, beats: ["Loaded Box", "Base"], weak: ["Nickel"] },
  { id: "rpo_bubble", cat: "rpo", name: "RPO Bubble Screen", desc: "Quick perimeter throw · Safe", airYds: 1, yac: 6, comp: 0.80, intRate: 0.015, sackRate: 0.01, oob: 0.42, time: 5, beats: ["Blitz", "Zero Blitz", "Loaded Box"], weak: ["Nickel"] },
  { id: "rpo_seam", cat: "rpo", name: "RPO Peek Seam", desc: "Punishes crashing safeties", airYds: 14, yac: 5, comp: 0.58, intRate: 0.038, sackRate: 0.04, oob: 0.10, time: 6, beats: ["Loaded Box"], weak: ["Soft Shell", "Prevent"] },

  // TRICK (3)
  { id: "flea_flicker", cat: "trick", name: "Flea Flicker", desc: "High risk / huge explosive", airYds: 29, yac: 6, comp: 0.44, intRate: 0.075, sackRate: 0.14, oob: 0.25, time: 8, beats: ["Loaded Box", "Goal Line"], weak: ["Prevent", "Soft Shell", "Zero Blitz"] },
  { id: "jet_sweep", cat: "trick", name: "Jet Sweep", desc: "WR speed to the edge", avgYds: 5.8, spread: 7, fumble: 0.022, oob: 0.45, time: 5, beats: ["Loaded Box", "Base"], weak: ["Blitz"] },
  { id: "hb_pass", cat: "trick", name: "Halfback Pass", desc: "Surprise toss-pass · Red zone", airYds: 19, yac: 4, comp: 0.48, intRate: 0.09, sackRate: 0.09, oob: 0.20, time: 7, beats: ["Loaded Box", "Goal Line"], weak: ["Soft Shell", "Prevent"] },

  // SPECIAL / KICK / 4TH (4)
  { id: "field_goal", cat: "special", name: "Field Goal", desc: "Kick distance = 100 - yd + 17", time: 5 },
  { id: "punt", cat: "special", name: "Punt", desc: "Flip field position", time: 6 },
  { id: "fake_kick", cat: "special", name: "Fake FG / Punt", desc: "Surprise 4th-down gamble", avgYds: 6.2, spread: 6.5, fumble: 0.02, oob: 0.20, time: 6, beats: ["Base", "Soft Shell"], weak: ["Blitz"] },
  { id: "onside_kick", cat: "special", name: "Onside Kick", desc: "Uses exact era NFL recovery rules", time: 4 }
];

// Position-specific route tree for interactive receiver overrides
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

// -------------------- DEFENSIVE CALLS (8) --------------------
const DEFENSE_PLAYS = [
  { id: "base", name: "Base (Cover 3)", look: "Base", desc: "Balanced 4-man rush · Solid vs run & pass" },
  { id: "blitz", name: "Zone Blitz (5-Man)", look: "Blitz", desc: "High sack rate · Vulnerable to quick passes" },
  { id: "zero_blitz", name: "Cover 0 Blitz", look: "Zero Blitz", desc: "Max heat · Huge sack or huge TD" },
  { id: "loaded", name: "Loaded Box (8-Man)", look: "Loaded Box", desc: "Stuffs the run · Vulnerable to PA & deep shots" },
  { id: "nickel", name: "Nickel (Cover 2)", look: "Nickel", desc: "Takes away flats & slants · Open deep middle" },
  { id: "dime", name: "Soft Shell (Cover 4)", look: "Soft Shell", desc: "Limits explosive plays · Gives up runs/checkdowns" },
  { id: "prevent", name: "Prevent (3-Deep)", look: "Prevent", desc: "Guards end zone & sidelines · Soft underneath" },
  { id: "goalline", name: "Goal Line", look: "Goal Line", desc: "Heavy front for 1-3 yard stands" }
];

// -------------------- ACTIVE GAME STATE --------------------
let gameState = null;

function createGameState(scenario, mode = "daily", extra = {}) {
  const rules = window.getRulebook(scenario.season, scenario.isPlayoffs);
  const state = {
    scenario,
    rules,
    mode, // "daily" | "doubleheader" | "survivor" | "boss" | "practice"
    dhLeg: extra.dhLeg || 1,
    dhFirstScore: extra.dhFirstScore || 0,
    survivorRun: extra.survivorRun || 0,

    // Live scoreboard
    userScore: scenario.userScore,
    oppScore: scenario.oppScore,
    quarter: scenario.quarter || "Q4",
    clock: scenario.clock,
    clockRunning: false,
    twoMinWarned: scenario.clock <= 120 || scenario.quarter === "OT",

    // Field & possession
    possession: extra.startOnDefense ? "opp" : "user",
    down: scenario.down,
    toGo: scenario.toGo,
    yardLine: scenario.yardLine, // 1..99 from offense's OWN goal line
    userTO: scenario.userTO,
    oppTO: scenario.oppTO,

    // Overtime tracking
    inOT: scenario.quarter === "OT",
    otPossessions: scenario.quarter === "OT" ? 1 : 0,
    otFirstDrivePoints: scenario.quarter === "OT" ? (scenario.oppScore - scenario.userScore) : 0,

    // UI & Play-calling selections
    tempo: "huddle",
    activeCat: "pass",
    playAction: false,
    sidelineFocus: false,
    selectedRecIdx: 0,
    recRouteOverrides: scenario.receivers.map(() => 0),
    awaitingPAT: false,
    awaitingKickoffChoice: false,

    // Defensive look shown pre-snap
    defLook: "Base",

    // Adaptive Boss ("The Ghost") tendency tracker
    ghost: {
      passCount: 0,
      runCount: 0,
      deepCount: 0,
      quickCount: 0,
      sidelineCount: 0,
      lastPlayId: null,
      adaptationNote: ""
    },

    // Analytics & grading log
    snaps: [],
    tendencies: { pass: 0, run: 0, deep: 0, hurry: 0, fourthGo: 0, trick: 0 },
    startWP: 0.5,
    currentWP: 0.5,
    finished: false,
    won: false
  };

  state.defLook = pickDefensiveLook(state);
  state.startWP = estimateWinProb(state);
  state.currentWP = state.startWP;
  return state;
}

// -------------------- WIN PROBABILITY MODEL --------------------
function estimateWinProb(s) {
  const diff = s.userScore - s.oppScore;
  const t = Math.max(0, s.clock);

  if (t <= 0 && !s.awaitingPAT) {
    if (diff > 0) return 1;
    if (diff < 0) return 0;
    return 0.5;
  }

  const timeWeight = Math.max(0.18, Math.sqrt(t / 300));
  let z = diff / (3.8 * timeWeight);

  const posSign = s.possession === "user" ? 1 : -1;
  const fgDist = 100 - s.yardLine + 17;
  const inFGRange = fgDist <= (s.scenario.kickerRange || 54);

  let fieldBonus = ((s.yardLine - 25) / 75) * 1.15;
  if (inFGRange && Math.abs(diff) <= 3) fieldBonus += 0.55;
  if (s.down === 4 && s.toGo > 3 && !inFGRange) fieldBonus -= 0.55;
  if (s.down === 3 && s.toGo >= 10) fieldBonus -= 0.25;

  const toVal = ((s.userTO - s.oppTO) * 0.14) * (t < 150 ? 1.3 : 0.6);

  if (diff === 0 && t < 30 && s.rules.otBothPossess) {
    z += 0.05 * posSign;
  }

  z += posSign * (0.45 + fieldBonus) + toVal;

  const wp = 1 / (1 + Math.exp(-z));
  return Math.max(0.01, Math.min(0.99, wp));
}

// -------------------- DEFENSIVE LOOK & "THE GHOST" BOSS AI --------------------
function pickDefensiveLook(s) {
  const looks = ["Base", "Blitz", "Loaded Box", "Soft Shell", "Nickel"];

  if (s.yardLine >= 95 && Math.random() < 0.55) return "Goal Line";
  if (s.clock <= 20 && s.yardLine < 75 && s.userScore < s.oppScore) return "Prevent";
  if (s.down === 3 && s.toGo >= 10) return Math.random() < 0.5 ? "Soft Shell" : "Blitz";
  if (s.toGo <= 2) return Math.random() < 0.6 ? "Loaded Box" : "Blitz";

  if (s.mode === "boss") {
    const g = s.ghost;
    const total = g.passCount + g.runCount;
    if (total >= 2) {
      if (g.runCount / total >= 0.62) {
        g.adaptationNote = "The Ghost is stacking the box against your run-heavy script.";
        return Math.random() < 0.75 ? "Loaded Box" : "Goal Line";
      }
      if (g.deepCount >= 2) {
        g.adaptationNote = "The Ghost is dropping into a deep shell to take away explosives.";
        return Math.random() < 0.75 ? "Prevent" : "Soft Shell";
      }
      if (g.quickCount >= 2) {
        g.adaptationNote = "The Ghost is jumping your quick underneath routes in Nickel.";
        return "Nickel";
      }
      if (g.passCount / total >= 0.75) {
        g.adaptationNote = "The Ghost is dialing up heat on your pass-heavy attack.";
        return Math.random() < 0.65 ? "Blitz" : "Zero Blitz";
      }
    }
  }

  return looks[Math.floor(Math.random() * looks.length)];
}

// -------------------- EXPECTED WP GRADING ENGINE --------------------
function evaluatePlayEV(s, play) {
  const diff = s.userScore - s.oppScore;
  const fgDist = 100 - s.yardLine + 17;
  const kickerRange = s.scenario.kickerRange || 54;

  if (play.id === "field_goal") {
    const makeProb = fgMakeProbability(fgDist, kickerRange);
    if (diff < -3 && s.clock < 45) return Math.max(0.01, s.currentWP - 0.25);
    if (diff > 0 && s.down < 4 && s.clock > 25) return Math.max(0.05, s.currentWP - 0.08);
    const simMake = { ...s, userScore: s.userScore + 3, possession: "opp", yardLine: s.rules.touchbackSpot, clock: Math.max(0, s.clock - 6) };
    const simMiss = { ...s, possession: "opp", yardLine: Math.max(20, 100 - (s.yardLine - 7)), clock: Math.max(0, s.clock - 6) };
    return makeProb * estimateWinProb(simMake) + (1 - makeProb) * estimateWinProb(simMiss);
  }

  if (play.id === "punt") {
    if (diff < 0 && s.clock < 110) return Math.max(0.01, s.currentWP - 0.30);
    if (s.down < 4) return 0.02;
    const oppSpot = Math.max(10, Math.min(80, 100 - (s.yardLine + 42)));
    const simPunt = { ...s, possession: "opp", yardLine: oppSpot, down: 1, toGo: 10, clock: Math.max(0, s.clock - 8) };
    return estimateWinProb(simPunt);
  }

  if (play.id === "onside_kick") {
    return s.rules.onsideProb * 0.45 + (1 - s.rules.onsideProb) * 0.05;
  }

  let expectedYds = 0;
  let turnoverProb = 0.02;
  const oobProb = play.oob || 0.1;
  const lookMatch = (play.beats || []).includes(s.defLook) ? 1.18 : (play.weak || []).includes(s.defLook) ? 0.78 : 1.0;

  if (play.cat === "run" || play.id === "jet_sweep" || play.id === "fake_kick") {
    expectedYds = (play.avgYds || 4) * lookMatch;
    turnoverProb = play.fumble || 0.012;
  } else {
    const comp = Math.min(0.88, Math.max(0.10, (play.comp || 0.6) * lookMatch));
    expectedYds = comp * ((play.airYds || 8) + (play.yac || 3)) - (play.sackRate || 0.05) * 6;
    turnoverProb = (play.intRate || 0.03) * (lookMatch < 1 ? 1.3 : 0.85);
  }

  const runoff = s.clockRunning ? getTempoRunoff(s.tempo) : 0;
  const playTime = (play.time || 6) + runoff;
  const nextClock = Math.max(0, s.clock - playTime);

  let clockPenalty = 0;
  if (diff < 0 && s.clock < 45 && s.userTO === 0 && oobProb < 0.25 && play.cat === "run") {
    clockPenalty = 0.12;
  }
  if (diff > 0 && s.oppTO === 0 && s.clock <= (4 - s.down + 1) * 38 && play.cat === "pass") {
    clockPenalty = 0.14;
  }

  const nextYd = Math.min(100, Math.max(1, s.yardLine + expectedYds));
  const converted = expectedYds >= s.toGo;
  let simNext;

  if (nextYd >= 100) {
    simNext = { ...s, userScore: s.userScore + 7, possession: "opp", yardLine: s.rules.touchbackSpot, clock: nextClock };
  } else if (s.down === 4 && !converted) {
    simNext = { ...s, possession: "opp", yardLine: 100 - nextYd, down: 1, toGo: 10, clock: nextClock };
  } else {
    simNext = {
      ...s,
      yardLine: nextYd,
      down: converted ? 1 : s.down + 1,
      toGo: converted ? Math.min(10, 100 - nextYd) : Math.max(1, s.toGo - expectedYds),
      clock: nextClock
    };
  }

  const simTO = { ...s, possession: "opp", yardLine: Math.max(20, 100 - nextYd), down: 1, toGo: 10, clock: nextClock };
  const ev = (1 - turnoverProb) * estimateWinProb(simNext) + turnoverProb * estimateWinProb(simTO) - clockPenalty;
  return Math.max(0.01, Math.min(0.99, ev));
}

function gradeDecision(s, chosenPlay) {
  const candidates = OFFENSE_PLAYS.filter((p) => {
    if (p.id === "onside_kick") return false;
    if (p.id === "punt" && s.down < 4) return false;
    if (p.id === "field_goal" && (100 - s.yardLine + 17) > (s.scenario.kickerRange || 54) + 6) return false;
    return true;
  });

  let bestEV = -1;
  let bestPlay = candidates[0];
  for (const c of candidates) {
    const ev = evaluatePlayEV(s, c);
    if (ev > bestEV) {
      bestEV = ev;
      bestPlay = c;
    }
  }

  const chosenEV = evaluatePlayEV(s, chosenPlay);
  const wpLoss = Math.max(0, bestEV - chosenEV);

  let grade = "Optimal", symbol = "✓", color = "green", emoji = "🟩", pts = 100;
  if (wpLoss > 0.12) {
    grade = "Costly"; symbol = "✗"; color = "red"; emoji = "🟥"; pts = 35;
  } else if (wpLoss > 0.065) {
    grade = "Risky"; symbol = "!"; color = "orange"; emoji = "🟧"; pts = 65;
  } else if (wpLoss > 0.025) {
    grade = "Solid"; symbol = "≈"; color = "yellow"; emoji = "🟨"; pts = 85;
  }

  return { grade, symbol, color, emoji, pts, wpLoss, bestPlayName: bestPlay.name };
}

function fgMakeProbability(dist, range) {
  if (dist <= 30) return 0.98;
  if (dist <= 40) return 0.91;
  if (dist <= 48) return 0.80;
  if (dist <= range) return 0.68;
  if (dist <= range + 5) return 0.44;
  if (dist <= range + 10) return 0.18;
  return 0.04;
}

function getTempoRunoff(tempo) {
  if (tempo === "hurry") return Math.floor(8 + Math.random() * 6);
  if (tempo === "milk") return Math.floor(33 + Math.random() * 7);
  return Math.floor(20 + Math.random() * 8);
}

// -------------------- CLOCK ACTIONS (TIMEOUT / SPIKE / KNEEL) --------------------
function handleClockAction(action) {
  const s = gameState;
  if (!s || s.finished || s.awaitingPAT) return;

  if (action === "timeout") {
    if (s.userTO <= 0) return;
    s.userTO -= 1;
    s.clockRunning = false;
    const wpBefore = s.currentWP;
    s.currentWP = estimateWinProb(s);
    logSnap(s, {
      callName: "Timeout",
      grade: "Clock Mgmt",
      symbol: "✓",
      color: "green",
      emoji: "🟩",
      pts: 95,
      wpBefore,
      wpAfter: s.currentWP,
      text: `${s.scenario.userTeam} calls Timeout (${s.userTO} left). Clock stops at ${formatClock(s.clock)}.`
    });
    renderGame();
    return;
  }

  if (action === "spike") {
    if (s.possession !== "user" || !s.clockRunning || s.down >= 4) return;
    const wpBefore = s.currentWP;
    s.clock = Math.max(0, s.clock - 3);
    s.down += 1;
    s.clockRunning = false;
    s.currentWP = estimateWinProb(s);
    const neededSpike = s.userScore <= s.oppScore && s.userTO === 0 && s.clock < 45;
    logSnap(s, {
      callName: "Spike",
      grade: neededSpike ? "Optimal" : "Risky",
      symbol: neededSpike ? "✓" : "!",
      color: neededSpike ? "green" : "orange",
      emoji: neededSpike ? "🟩" : "🟧",
      pts: neededSpike ? 100 : 65,
      wpBefore,
      wpAfter: s.currentWP,
      text: `${s.scenario.qb} spikes the ball to stop the clock (${formatClock(s.clock)}).`
    });
    checkEndOrTurnover(s);
    renderGame();
    return;
  }

  if (action === "kneel") {
    if (s.possession !== "user") return;
    const wpBefore = s.currentWP;
    const oppUsesTO = s.oppTO > 0 && s.userScore > s.oppScore && s.clock > 5;
    let timeLost = 2;
    let note = "";
    if (oppUsesTO) {
      s.oppTO -= 1;
      s.clockRunning = false;
      note = ` ${s.scenario.oppTeam} burns a timeout (${s.oppTO} left).`;
    } else {
      timeLost = Math.min(s.clock, 38);
      s.clockRunning = true;
    }
    s.clock = Math.max(0, s.clock - timeLost);
    s.yardLine = Math.max(1, s.yardLine - 1);
    s.down += 1;
    s.toGo += 1;
    s.currentWP = estimateWinProb(s);

    const smartKneel = s.userScore > s.oppScore && s.clock < 130;
    logSnap(s, {
      callName: "QB Kneel",
      grade: smartKneel ? "Optimal" : "Costly",
      symbol: smartKneel ? "✓" : "✗",
      color: smartKneel ? "green" : "red",
      emoji: smartKneel ? "🟩" : "🟥",
      pts: smartKneel ? 100 : 25,
      wpBefore,
      wpAfter: s.currentWP,
      text: `${s.scenario.qb} kneels for -1 yd.${note}`
    });
    checkEndOrTurnover(s);
    renderGame();
  }
}

// -------------------- OFFENSIVE SNAP RESOLUTION --------------------
function callOffensePlay(playId) {
  const s = gameState;
  if (!s || s.finished || s.awaitingPAT || s.possession !== "user") return;

  const play = OFFENSE_PLAYS.find((p) => p.id === playId);
  if (!play) return;

  if (play.id === "onside_kick") {
    if (s.rules.onsideRequiresDeclare && s.rules.season === 2024 && s.userScore >= s.oppScore) {
      alert("2024 NFL Rule: You can only declare an onside kick in the 4th quarter while trailing.");
      return;
    }
  }

  const wpBefore = s.currentWP;
  const grading = gradeDecision(s, play);

  if (play.cat === "pass" || play.cat === "rpo") {
    s.tendencies.pass++;
    s.ghost.passCount++;
    if ((play.airYds || 0) >= 16) { s.tendencies.deep++; s.ghost.deepCount++; }
    if ((play.airYds || 0) <= 8) s.ghost.quickCount++;
  } else if (play.cat === "run") {
    s.tendencies.run++;
    s.ghost.runCount++;
  }
  if (play.cat === "trick") s.tendencies.trick++;
  if (s.tempo === "hurry") s.tendencies.hurry++;
  if (s.down === 4 && play.cat !== "special") s.tendencies.fourthGo++;

  // Clock runoff prior to snap if clock was running
  if (s.clockRunning) {
    const runoff = getTempoRunoff(s.tempo);
    const prevClock = s.clock;
    s.clock = Math.max(0, s.clock - runoff);

    if (!s.twoMinWarned && prevClock > 120 && s.clock <= 120) {
      s.clock = 120;
      s.twoMinWarned = true;
      s.clockRunning = false;
    }
    if (s.clock === 0) {
      logSnap(s, {
        callName: play.name,
        ...grading,
        wpBefore,
        wpAfter: estimateWinProb(s),
        text: "Clock hit 0:00 before the ball could be snapped!"
      });
      checkEndOrTurnover(s);
      renderGame();
      return;
    }
  }

  // Handle Field Goal
  if (play.id === "field_goal") {
    const dist = 100 - s.yardLine + 17;
    const made = Math.random() < fgMakeProbability(dist, s.scenario.kickerRange || 54);
    s.clock = Math.max(0, s.clock - 5);
    s.clockRunning = false;

    if (made) {
      s.userScore += 3;
      const text = `${dist}-yard Field Goal is GOOD! (${s.scenario.userTeam} ${s.userScore}, ${s.scenario.oppTeam} ${s.oppScore})`;
      animateFieldPlay({ type: "fg", made: true, startYd: s.yardLine, endYd: 100 });
      handlePostScore(s, "FG", text, grading, wpBefore);
    } else {
      const text = `${dist}-yard Field Goal is NO GOOD! Turnover on downs.`;
      animateFieldPlay({ type: "fg", made: false, startYd: s.yardLine, endYd: 100 });
      s.possession = "opp";
      s.yardLine = Math.max(20, 100 - (s.yardLine - 7));
      s.down = 1;
      s.toGo = 10;
      s.currentWP = estimateWinProb(s);
      logSnap(s, { callName: `FG (${dist} yd)`, ...grading, wpBefore, wpAfter: s.currentWP, text });
      checkEndOrTurnover(s);
    }
    renderGame();
    return;
  }

  // Handle Punt
  if (play.id === "punt") {
    const startYd = s.yardLine;
    const puntYds = Math.round(41 + Math.random() * 14);
    s.clock = Math.max(0, s.clock - 7);
    s.clockRunning = false;
    const land = s.yardLine + puntYds;
    const oppSpot = land >= 100 ? 20 : 100 - land;
    s.possession = "opp";
    s.yardLine = oppSpot;
    s.down = 1;
    s.toGo = 10;
    s.currentWP = estimateWinProb(s);
    logSnap(s, {
      callName: "Punt",
      ...grading,
      wpBefore,
      wpAfter: s.currentWP,
      text: `Punt travels ${puntYds} yds. ${s.scenario.oppTeam} takes over at their own ${oppSpot}.`
    });
    animateFieldPlay({ type: "punt", startYd, endYd: Math.min(100, land) });
    checkEndOrTurnover(s);
    renderGame();
    return;
  }

  // Scrimmage play simulation
  const lookMatch = (play.beats || []).includes(s.defLook) ? 1.16 : (play.weak || []).includes(s.defLook) ? 0.80 : 1.0;
  const repeatPenalty = (s.mode === "boss" && s.ghost.lastPlayId === play.id) ? 0.82 : 1.0;
  s.ghost.lastPlayId = play.id;

  const startYd = s.yardLine;
  const playDuration = Math.min(s.clock, (play.time || 6) + Math.floor(Math.random() * 3));
  const prevClock = s.clock;
  s.clock = Math.max(0, s.clock - playDuration);

  let hitTwoMin = false;
  if (!s.twoMinWarned && prevClock > 120 && s.clock <= 120) {
    s.clock = 120;
    s.twoMinWarned = true;
    hitTwoMin = true;
  }

  let text = "";
  let yardsGained = 0;
  let isComplete = false;
  let isTurnover = false;
  let wentOOB = false;

  if (play.cat === "run" || play.id === "jet_sweep" || play.id === "fake_kick") {
    const runner = play.id === "qb_sneak" || play.id === "qb_keeper"
      ? s.scenario.qb
      : (s.scenario.receivers.find((r) => r.pos === "RB") || s.scenario.receivers[0]).name;

    if (Math.random() < (play.fumble || 0.012)) {
      isTurnover = true;
      text = `FUMBLE! ${runner} loses the ball; ${s.scenario.oppTeam} recovers!`;
    } else {
      const raw = (play.avgYds || 4) * lookMatch * repeatPenalty + (Math.random() - 0.42) * (play.spread || 4);
      yardsGained = Math.round(raw);
      if (Math.random() < 0.08 * lookMatch) yardsGained += Math.round(6 + Math.random() * 10);
      wentOOB = Math.random() < ((play.oob || 0.1) + (s.sidelineFocus ? 0.15 : 0));
      text = `${runner} rushes on ${play.name} for ${yardsGained >= 0 ? "+" : ""}${yardsGained} yds${wentOOB ? " (out of bounds)" : ""}.`;
    }
  } else {
    const rec = s.scenario.receivers[s.selectedRecIdx] || s.scenario.receivers[0];
    const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
    const routeList = ROUTE_TREES[posGroup] || ROUTE_TREES.WR;
    const route = routeList[s.recRouteOverrides[s.selectedRecIdx] || 0] || routeList[0];

    const ratingBonus = ((rec.rating || 85) - 84) * 0.008;
    const paBonus = s.playAction ? (s.defLook === "Loaded Box" ? 0.09 : -0.02) : 0;
    const sackProb = Math.max(0.01, (play.sackRate || 0.05) * (s.defLook.includes("Blitz") ? 1.55 : 1) * (s.playAction ? 1.25 : 1));
    const intProb = Math.max(0.008, ((play.intRate || 0.03) + route.intMod) * (lookMatch < 1 ? 1.35 : 0.85));
    const compProb = Math.min(0.90, Math.max(0.10, ((play.comp || 0.62) + route.compMod + ratingBonus + paBonus) * lookMatch * repeatPenalty));

    const roll = Math.random();
    if (roll < sackProb) {
      yardsGained = -Math.round(5 + Math.random() * 5);
      text = `SACKED! ${s.scenario.qb} dropped for ${yardsGained} yds against ${s.defLook}.`;
    } else if (roll < sackProb + intProb) {
      isTurnover = true;
      text = `INTERCEPTED! ${s.scenario.qb}'s throw to ${rec.name} (${route.name}) is picked off!`;
    } else if (roll < sackProb + intProb + compProb) {
      isComplete = true;
      const air = Math.max(1, (play.airYds || 8) + route.airMod + Math.round((Math.random() - 0.45) * 6));
      const yac = Math.max(0, Math.round((play.yac || 3) * (rec.speed / 88) * (Math.random() + 0.35)));
      yardsGained = air + yac;
      wentOOB = Math.random() < Math.min(0.92, Math.max(0.02, (play.oob || 0.2) + route.oobMod + (s.sidelineFocus ? 0.25 : 0)));
      text = `${s.scenario.qb} hits ${rec.name} (${route.name}) for +${yardsGained} yds${wentOOB ? " (OOB)" : ""}!`;
    } else {
      yardsGained = 0;
      text = `Incomplete pass intended for ${rec.name} on ${play.name} (${route.name}).`;
    }
  }

  if (isTurnover) {
    s.clockRunning = false;
    s.possession = "opp";
    s.yardLine = Math.max(20, 100 - Math.min(99, startYd + Math.max(0, yardsGained)));
    s.down = 1;
    s.toGo = 10;
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: s.currentWP, text });
    animateFieldPlay({ type: "turnover", startYd, endYd: Math.min(99, startYd + 8) });
    checkEndOrTurnover(s);
    renderGame();
    return;
  }

  const newYd = Math.max(1, startYd + yardsGained);

  // Touchdown!
  if (newYd >= 100) {
    s.yardLine = 100;
    s.userScore += 6;
    s.clockRunning = false;
    const tdText = `TOUCHDOWN ${s.scenario.userTeam}! ${text}`;
    animateFieldPlay({ type: "td", startYd, endYd: 100 });

    if ((s.inOT && s.userScore > s.oppScore && s.otPossessions >= 1) || (s.clock === 0 && s.userScore > s.oppScore)) {
      s.currentWP = 1;
      logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: 1, text: tdText + " WALK-OFF!" });
      finishDrive(true);
      return;
    }

    s.awaitingPAT = true;
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: s.currentWP, text: tdText });
    renderGame();
    return;
  }

  // Normal yardage update
  s.yardLine = newYd;
  if (yardsGained >= s.toGo) {
    s.down = 1;
    s.toGo = Math.min(10, 100 - s.yardLine);
    text += " FIRST DOWN!";
  } else {
    s.down += 1;
    s.toGo = Math.max(1, s.toGo - yardsGained);
  }

  const incompletion = play.cat !== "run" && play.id !== "jet_sweep" && play.id !== "fake_kick" && !isComplete && yardsGained === 0;
  if (incompletion || hitTwoMin || (wentOOB && s.clock <= s.rules.oobStopsClockUnder)) {
    s.clockRunning = false;
  } else {
    s.clockRunning = true;
  }
  if (hitTwoMin) text += " (Two-Minute Warning)";

  if (s.down > 4) {
    s.possession = "opp";
    s.yardLine = 100 - s.yardLine;
    s.down = 1;
    s.toGo = 10;
    s.clockRunning = false;
    text += " Turnover on downs!";
  } else {
    s.defLook = pickDefensiveLook(s);
  }

  s.currentWP = estimateWinProb(s);
  logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: s.currentWP, text });
  animateFieldPlay({ type: play.cat, startYd, endYd: newYd });

  checkEndOrTurnover(s);
  renderGame();
}

// -------------------- PAT / 2-POINT CONVERSION --------------------
function resolvePAT(choice) {
  const s = gameState;
  if (!s || !s.awaitingPAT) return;
  s.awaitingPAT = false;

  const wpBefore = s.currentWP;
  let text = "";

  if (choice === "pat") {
    const made = Math.random() < s.rules.patMakeProb;
    if (made) {
      s.userScore += 1;
      text = `${s.rules.patKickYards}-yard Extra Point (${s.rules.season} rule) is GOOD!`;
    } else {
      text = `${s.rules.patKickYards}-yard Extra Point is MISSED!`;
    }
  } else {
    const prob = choice === "2pt_pass" ? 0.49 : 0.46;
    if (Math.random() < prob) {
      s.userScore += 2;
      text = `2-Point Conversion (${choice === "2pt_pass" ? "Pass" : "Run"}) is GOOD!`;
    } else if (s.rules.defCanReturn2Pt && Math.random() < 0.03) {
      s.oppScore += 2;
      text = `2-Point Try INTERCEPTED & returned for 2 points (${s.rules.season} rule)!`;
    } else {
      text = "2-Point Conversion FAILED!";
    }
  }

  const diffAfterPAT = s.userScore - s.oppScore;
  const smartChoice = (choice === "pat" && Math.abs(diffAfterPAT) !== 2) ||
    (choice !== "pat" && (diffAfterPAT === 0 || diffAfterPAT === -1 || diffAfterPAT === 2));

  const grading = {
    grade: smartChoice ? "Optimal" : "Solid",
    symbol: smartChoice ? "✓" : "≈",
    color: smartChoice ? "green" : "yellow",
    emoji: smartChoice ? "🟩" : "🟨",
    pts: smartChoice ? 100 : 82
  };

  handlePostScore(s, "TD", text, grading, wpBefore);
  renderGame();
}

function handlePostScore(s, scoreType, text, grading, wpBefore) {
  if (s.clock <= 0) {
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: scoreType, ...grading, wpBefore, wpAfter: s.currentWP, text });
    checkEndOrTurnover(s);
    return;
  }

  const ko = s.rules.simulateKickoff();
  s.possession = "opp";
  s.yardLine = ko.spot;
  s.down = 1;
  s.toGo = 10;
  s.clockRunning = false;
  s.currentWP = estimateWinProb(s);

  logSnap(s, {
    callName: scoreType,
    ...grading,
    wpBefore,
    wpAfter: s.currentWP,
    text: `${text} ${ko.text}`
  });
}

// -------------------- DEFENSE PLAY CALLING --------------------
function callDefensePlay(defId) {
  const s = gameState;
  if (!s || s.finished || s.possession !== "opp") return;

  const def = DEFENSE_PLAYS.find((d) => d.id === defId) || DEFENSE_PLAYS[0];
  const wpBefore = s.currentWP;

  const oppDiff = s.oppScore - s.userScore;
  const fgDist = 100 - s.yardLine + 17;

  if (oppDiff > 0 && s.userTO === 0 && s.clock <= 110) {
    s.clock = Math.max(0, s.clock - Math.min(s.clock, 38));
    s.down += 1;
    logSnap(s, {
      callName: `DEF: ${def.name}`,
      grade: "Defense",
      symbol: "≈",
      color: "yellow",
      emoji: "🟨",
      pts: 85,
      wpBefore,
      wpAfter: estimateWinProb(s),
      text: `${s.scenario.oppTeam} kneels to drain the clock (${formatClock(s.clock)}).`
    });
    checkEndOrTurnover(s);
    renderGame();
    return;
  }

  if ((s.down === 4 || s.clock <= 8) && fgDist <= 54 && oppDiff <= 0 && oppDiff >= -3) {
    const made = Math.random() < fgMakeProbability(fgDist, 54);
    s.clock = Math.max(0, s.clock - 5);
    if (made) {
      s.oppScore += 3;
      const ko = s.rules.simulateKickoff();
      s.possession = "user";
      s.yardLine = ko.spot;
      s.down = 1;
      s.toGo = 10;
      s.clockRunning = false;
      logSnap(s, {
        callName: `DEF: ${def.name}`,
        grade: "Defense",
        symbol: "≈",
        color: "yellow",
        emoji: "🟨",
        pts: 85,
        wpBefore,
        wpAfter: estimateWinProb(s),
        text: `${s.scenario.oppTeam} hits a ${fgDist}-yd FG! ${ko.text}`
      });
    } else {
      s.possession = "user";
      s.yardLine = Math.max(20, 100 - (s.yardLine - 7));
      s.down = 1;
      s.toGo = 10;
      logSnap(s, {
        callName: `DEF: ${def.name}`,
        grade: "Clutch Stop",
        symbol: "✓",
        color: "green",
        emoji: "🟩",
        pts: 100,
        wpBefore,
        wpAfter: estimateWinProb(s),
        text: `${s.scenario.oppTeam} MISSES the ${fgDist}-yd FG! Ball back to ${s.scenario.userTeam}!`
      });
    }
    checkEndOrTurnover(s);
    renderGame();
    return;
  }

  const oppWantsPass = oppDiff < 0 || (s.down >= 3 && s.toGo >= 5) || s.clock < 60;
  let yds = 0;
  let turnover = false;
  let text = "";

  const playTime = Math.min(s.clock, oppDiff > 0 ? 28 : 9);
  s.clock = Math.max(0, s.clock - playTime);

  if (oppWantsPass) {
    const sackMod = def.look.includes("Blitz") ? 0.14 : 0.05;
    const intMod = def.look === "Prevent" || def.look === "Soft Shell" ? 0.07 : 0.04;
    const bigPlayRisk = def.look === "Zero Blitz" ? 0.25 : 0.08;
    const r = Math.random();
    if (r < sackMod) {
      yds = -7;
      text = `SACK! Your ${def.name} drops ${s.scenario.oppTeam} for -7 yds!`;
    } else if (r < sackMod + intMod) {
      turnover = true;
      text = `INTERCEPTION! Your ${def.name} picks off ${s.scenario.oppTeam}!`;
    } else if (r < sackMod + intMod + bigPlayRisk) {
      yds = Math.round(16 + Math.random() * 18);
      text = `${s.scenario.oppTeam} hits a chunk pass for +${yds} yds vs ${def.name}.`;
    } else if (r < 0.72) {
      yds = Math.round(5 + Math.random() * 7);
      text = `${s.scenario.oppTeam} completes a pass for +${yds} yds.`;
    } else {
      yds = 0;
      text = `Incomplete pass forced by your ${def.name}!`;
    }
  } else {
    const runStop = def.look === "Loaded Box" || def.look === "Goal Line" ? 0.65 : 1.0;
    yds = Math.round((3.8 * runStop) + (Math.random() - 0.4) * 5);
    text = `${s.scenario.oppTeam} runs for ${yds >= 0 ? "+" : ""}${yds} yds vs ${def.name}.`;
  }

  if (turnover) {
    s.possession = "user";
    s.yardLine = Math.max(20, 100 - s.yardLine);
    s.down = 1;
    s.toGo = 10;
    s.clockRunning = false;
  } else {
    s.yardLine = Math.max(1, s.yardLine + yds);
    if (s.yardLine >= 100) {
      s.oppScore += 7;
      const ko = s.rules.simulateKickoff();
      s.possession = "user";
      s.yardLine = ko.spot;
      s.down = 1;
      s.toGo = 10;
      text = `TOUCHDOWN ${s.scenario.oppTeam}! ${ko.text}`;
    } else if (yds >= s.toGo) {
      s.down = 1;
      s.toGo = Math.min(10, 100 - s.yardLine);
    } else {
      s.down += 1;
      s.toGo = Math.max(1, s.toGo - yds);
      if (s.down > 4) {
        s.possession = "user";
        s.yardLine = 100 - s.yardLine;
        s.down = 1;
        s.toGo = 10;
        text += " TURNOVER ON DOWNS!";
      }
    }
  }

  s.currentWP = estimateWinProb(s);
  const goodDef = (oppWantsPass && (def.look === "Prevent" || def.look === "Soft Shell" || def.look === "Nickel" || def.look === "Blitz")) ||
    (!oppWantsPass && (def.look === "Loaded Box" || def.look === "Base"));
  logSnap(s, {
    callName: `DEF: ${def.name}`,
    grade: goodDef ? "Optimal" : "Solid",
    symbol: goodDef ? "✓" : "≈",
    color: goodDef ? "green" : "yellow",
    emoji: goodDef ? "🟩" : "🟨",
    pts: goodDef ? 95 : 80,
    wpBefore,
    wpAfter: s.currentWP,
    text,
    isDefense: true
  });

  checkEndOrTurnover(s);
  renderGame();
}

function simRestOfDefenseDrive() {
  const s = gameState;
  let guard = 0;
  while (s && !s.finished && s.possession === "opp" && guard < 12) {
    const autoDef = s.clock < 35 ? "prevent" : s.toGo <= 2 ? "loaded" : "base";
    callDefensePlay(autoDef);
    guard++;
  }
}

// -------------------- END-OF-GAME & ERA OVERTIME HANDLER --------------------
function checkEndOrTurnover(s) {
  if (s.finished || s.awaitingPAT) return;

  if (s.clock <= 0) {
    if (s.userScore > s.oppScore) {
      finishDrive(true);
    } else if (s.userScore < s.oppScore) {
      finishDrive(false);
    } else {
      resolveEraOvertime(s);
    }
  }
}

function resolveEraOvertime(s) {
  const wonToss = Math.random() < 0.5;
  let userWonOT = false;
  let otSummary = "";

  if (s.rules.otBothPossess) {
    userWonOT = Math.random() < 0.52;
    otSummary = `OT (${s.rules.season} rule — both teams possess): ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} wins in overtime!`;
  } else if (s.rules.otModified) {
    userWonOT = wonToss ? Math.random() < 0.57 : Math.random() < 0.43;
    otSummary = `OT (${s.rules.season} Modified Sudden Death): ${wonToss ? s.scenario.userTeam : s.scenario.oppTeam} won the toss; ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} prevailed!`;
  } else {
    userWonOT = wonToss ? Math.random() < 0.62 : Math.random() < 0.38;
    otSummary = `OT (${s.rules.season} Sudden Death): ${wonToss ? s.scenario.userTeam : s.scenario.oppTeam} won the toss; ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} hit the walk-off score!`;
  }

  if (userWonOT) s.userScore += 3;
  else s.oppScore += 3;

  logSnap(s, {
    callName: "Overtime",
    grade: "OT",
    symbol: userWonOT ? "✓" : "✗",
    color: userWonOT ? "green" : "red",
    emoji: userWonOT ? "🟩" : "🟥",
    pts: userWonOT ? 95 : 75,
    wpBefore: 0.5,
    wpAfter: userWonOT ? 1 : 0,
    text: otSummary
  });

  finishDrive(userWonOT);
}

// -------------------- DAILY SEED & NAVIGATION --------------------
function getTodayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDailyScenario(dateKey = getTodayKey()) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const idx = hash % window.SCENARIOS.length;
  const epoch = new Date("2025-01-01T00:00:00").getTime();
  const cur = new Date(dateKey + "T00:00:00").getTime();
  const dayNum = Math.max(1, Math.floor((cur - epoch) / 86400000) + 1);
  return { scenario: window.SCENARIOS[idx], dayNum, idx };
}

function getDoubleHeaderSecondScenario(firstId) {
  const pool = window.SCENARIOS.filter((sc) => sc.id !== firstId);
  const key = getTodayKey() + "-dh2";
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 33 + key.charCodeAt(i)) >>> 0;
  return pool[hash % pool.length];
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));

  const target = $(`view-${viewName}`);
  if (target) target.classList.add("active");

  const navBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
  if (navBtn) navBtn.classList.add("active");

  if (viewName === "home") renderHome();
  if (viewName === "practice") renderArchive();
  if (viewName === "report") renderReportCard();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// -------------------- HOME VIEW --------------------
function renderHome() {
  const { scenario, dayNum } = getDailyScenario();
  const rules = window.getRulebook(scenario.season, scenario.isPlayoffs);
  const todayKey = getTodayKey();
  const doneToday = playerStats.dailyCompleted[todayKey];

  $("home-daily-num").textContent = `Today's Drive · No. ${dayNum}`;
  $("home-daily-type").textContent = scenario.gameLabel;
  $("home-daily-era").textContent = `${scenario.season} Rules`;
  $("home-daily-title").textContent = `${scenario.userTeam} vs ${scenario.oppTeam}: ${scenario.title}`;
  $("home-daily-sub").textContent = `${scenario.date} · QB: ${scenario.qb} · Coach: ${scenario.coach} · ${rules.summaryLine}`;

  const downStr = `${ordinal(scenario.down)} & ${scenario.toGo} at ${formatSpot(scenario.yardLine, scenario.userTeam, scenario.oppTeam)}`;
  $("home-daily-snapshot").innerHTML = `
    <span class="snap-chip">${scenario.userTeam} ${scenario.userScore} – ${scenario.oppScore} ${scenario.oppTeam}</span>
    <span class="snap-chip">${scenario.quarter} · ${formatClock(scenario.clock)}</span>
    <span class="snap-chip">${downStr}</span>
    <span class="snap-chip">Timeouts: ${scenario.userTO}</span>
  `;

  $("btn-play-daily").textContent = doneToday
    ? `Replay Today's Drive (Best: ${doneToday.score}/100)`
    : "Play Today's NFL Drive";

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let stripHtml = "";
  for (let offset = -6; offset <= 0; offset++) {
    const k = getTodayKey(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const rec = playerStats.dailyCompleted[k];
    stripHtml += `
      <div class="day-box ${rec ? "done" : ""}">
        <span>${offset === 0 ? "Today" : dayNames[d.getDay()]}</span>
        <strong>${rec ? (rec.won ? "✓ " + rec.score : "✗ " + rec.score) : "—"}</strong>
      </div>
    `;
  }
  $("home-week-strip").innerHTML = stripHtml;

  $("home-survivor-best").textContent = `Best streak: ${playerStats.survivorBest}`;
  $("home-boss-record").textContent = `Record: ${playerStats.bossWins}-${playerStats.bossLosses}`;
  $("home-archive-count").textContent = `${window.SCENARIOS.length} Real Scenarios (2001–2025)`;
  $("home-gpa-preview").textContent = `GPA: ${computeGPA(playerStats.scores)}`;
}

// -------------------- LAUNCH MODES --------------------
function startDaily() {
  const { scenario } = getDailyScenario();
  launchScenario(scenario, "daily");
}

function startDoubleHeader() {
  const { scenario } = getDailyScenario();
  launchScenario(scenario, "doubleheader", { dhLeg: 1, dhFirstScore: 0 });
}

function startSurvivor(currentRun = 0) {
  const sc = window.SCENARIOS[Math.floor(Math.random() * window.SCENARIOS.length)];
  launchScenario(sc, "survivor", { survivorRun: currentRun });
}

function startBoss() {
  const pool = window.SCENARIOS.filter((s) => s.type === "comeback" || s.type === "tied");
  const sc = pool[Math.floor(Math.random() * pool.length)];
  launchScenario(sc, "boss");
}

function launchScenario(scenario, mode = "practice", extra = {}) {
  if (animResetTimer) {
    clearTimeout(animResetTimer);
    animResetTimer = null;
  }
  lastFieldAnim = null;
  gameState = createGameState(scenario, mode, extra);
  $("play-result-banner").classList.add("hidden");
  $("era-rules-drawer").classList.add("hidden");
  switchView("game");
  renderGame();
}

// -------------------- GAMEPLAY RENDERER --------------------
function renderGame() {
  const s = gameState;
  if (!s) return;

  $("era-banner-year").textContent = `${s.rules.season} NFL Rulebook`;
  $("era-banner-summary").textContent = s.rules.summaryLine;
  $("era-rules-drawer").innerHTML = `
    <div class="rule-pill-box"><span>Kickoff Spot</span><strong>Own ${s.rules.kickoffSpot}${s.rules.dynamicKickoff ? " (Dynamic)" : ""}</strong></div>
    <div class="rule-pill-box"><span>Touchback Spot</span><strong>Own ${s.rules.touchbackSpot}-yard line</strong></div>
    <div class="rule-pill-box"><span>Extra Point (PAT)</span><strong>${s.rules.patKickYards} yds (${Math.round(s.rules.patMakeProb * 100)}% avg)</strong></div>
    <div class="rule-pill-box"><span>Onside Kick</span><strong>${s.rules.onsideRule}</strong></div>
    <div class="rule-pill-box"><span>Overtime Rule</span><strong>${s.rules.otRule}</strong></div>
    <div class="rule-pill-box"><span>Def 2-Pt Return</span><strong>${s.rules.defCanReturn2Pt ? "Legal (2 pts)" : "Dead ball (pre-2015)"}</strong></div>
  `;

  $("sb-away-abbr").textContent = s.scenario.userTeam;
  $("sb-away-score").textContent = s.userScore;
  $("sb-away-tos").innerHTML = renderTimeoutDots(s.userTO);

  $("sb-home-abbr").textContent = s.scenario.oppTeam;
  $("sb-home-score").textContent = s.oppScore;
  $("sb-home-tos").innerHTML = renderTimeoutDots(s.oppTO);

  $("sb-qtr").textContent = s.quarter;
  $("sb-clock").textContent = formatClock(s.clock);

  const offTeam = s.possession === "user" ? s.scenario.userTeam : s.scenario.oppTeam;
  const defTeam = s.possession === "user" ? s.scenario.oppTeam : s.scenario.userTeam;
  const toGoLabel = s.yardLine + s.toGo >= 100 ? "Goal" : s.toGo;
  $("sb-down").textContent = s.awaitingPAT
    ? `PAT / 2-PT TRY · ${s.scenario.userTeam}`
    : `${ordinal(s.down)} & ${toGoLabel} · ${formatSpot(s.yardLine, offTeam, defTeam)}`;

  const wpPct = Math.round(s.currentWP * 100);
  $("wp-val").textContent = `${wpPct}%`;
  $("wp-fill").style.width = `${wpPct}%`;

  const lastSnap = s.snaps[s.snaps.length - 1];
  const deltaEl = $("wp-delta");
  if (lastSnap) {
    const dPct = Math.round((lastSnap.wpAfter - lastSnap.wpBefore) * 100);
    deltaEl.textContent = dPct === 0 ? "" : (dPct > 0 ? `(+${dPct}%)` : `(${dPct}%)`);
    deltaEl.className = `wp-delta ${dPct >= 0 ? "pos" : "neg"}`;
  } else {
    deltaEl.textContent = "";
  }

  const modeLabels = {
    daily: "Daily Drive",
    doubleheader: `Double Header (${s.dhLeg}/2)`,
    survivor: `Survivor · Streak ${s.survivorRun}`,
    boss: "👻 Boss: The Ghost",
    practice: "Archive Practice"
  };
  $("game-mode-badge").textContent = modeLabels[s.mode] || "Practice";
  $("drive-score-live").textContent = s.snaps.length ? `${computeDriveScore(s)}/100` : "—";

  $("def-look-badge").textContent = s.possession === "user"
    ? (s.mode === "boss" && s.ghost.adaptationNote ? `${s.defLook} 👻` : s.defLook)
    : `${s.scenario.oppTeam} Offense`;
  $("off-personnel-badge").textContent = s.mode === "boss" && s.ghost.adaptationNote
    ? s.ghost.adaptationNote
    : `QB: ${s.scenario.qb} · ${s.clockRunning ? "Clock Running" : "Clock Stopped"}`;
  $("scenario-title-mini").textContent = `${s.scenario.gameLabel} (${s.scenario.season})`;

  if (lastSnap) {
    const banner = $("play-result-banner");
    banner.classList.remove("hidden");
    const pill = $("result-grade-pill");
    pill.textContent = `${lastSnap.symbol} ${lastSnap.grade}`;
    pill.className = `grade-pill grade-${lastSnap.color}`;
    $("result-play-text").textContent = lastSnap.text;
    $("result-play-sub").textContent = lastSnap.bestPlayName && lastSnap.color !== "green"
      ? `Top EV: ${lastSnap.bestPlayName}`
      : lastSnap.callName;
  }

  const isPAT = s.awaitingPAT;
  const isDef = !isPAT && s.possession === "opp";
  const isOff = !isPAT && s.possession === "user";

  $("tempo-row").classList.toggle("hidden", !isOff);
  $("cat-tabs").classList.toggle("hidden", !isOff);
  $("route-bar").classList.toggle("hidden", !(isOff && (s.activeCat === "pass" || s.activeCat === "rpo")));
  $("plays-grid").classList.toggle("hidden", !isOff);
  $("defense-console").classList.toggle("hidden", !isDef);
  $("pat-console").classList.toggle("hidden", !isPAT);

  if (isOff) renderOffenseConsole(s);
  if (isDef) renderDefenseConsole(s);
  if (isPAT) renderPATConsole(s);

  $("log-play-count").textContent = `${s.snaps.length} snap${s.snaps.length === 1 ? "" : "s"}`;
  $("play-log-list").innerHTML = s.snaps.slice().reverse().map((sn) => `
    <div class="log-item">
      <div>
        <span class="grade-pill grade-${sn.color}" style="margin-right:6px">${sn.symbol}</span>
        <strong>${sn.callName}:</strong> ${sn.text}
      </div>
      <span class="muted">${Math.round(sn.wpAfter * 100)}% WP</span>
    </div>
  `).join("") || `<div class="muted">Select a play to begin the drive.</div>`;

  drawField(s);
}

function renderOffenseConsole(s) {
  document.querySelectorAll("#tempo-row .chip[data-tempo]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tempo === s.tempo);
  });
  $("btn-timeout").disabled = s.userTO <= 0;
  $("btn-timeout").textContent = `Timeout (${s.userTO})`;
  $("btn-spike").disabled = !s.clockRunning || s.down >= 4;

  document.querySelectorAll(".cat-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.cat === s.activeCat);
  });

  $("btn-pa-toggle").textContent = `Play Action: ${s.playAction ? "ON" : "OFF"}`;
  $("btn-oob-toggle").textContent = `Sideline Focus: ${s.sidelineFocus ? "ON" : "OFF"}`;

  $("receivers-row").innerHTML = s.scenario.receivers.map((r, i) => {
    const posGroup = r.pos.startsWith("WR") ? "WR" : r.pos === "TE" ? "TE" : "RB";
    const routes = ROUTE_TREES[posGroup] || ROUTE_TREES.WR;
    const rIdx = s.recRouteOverrides[i] || 0;
    const activeRoute = routes[rIdx] || routes[0];
    return `
      <div class="rec-card ${i === s.selectedRecIdx ? "selected" : ""}" data-rec="${i}">
        <div class="rec-name">
          <span>${r.name}</span>
          <span class="muted">${r.pos} · ${r.rating}</span>
        </div>
        <div class="rec-meta">Route: <strong>${activeRoute.name}</strong> (tap to cycle)</div>
      </div>
    `;
  }).join("");

  const plays = OFFENSE_PLAYS.filter((p) => p.cat === s.activeCat);
  const fgDist = 100 - s.yardLine + 17;
  $("plays-grid").innerHTML = plays.map((p) => {
    let sub = p.desc;
    if (p.id === "field_goal") {
      const pct = Math.round(fgMakeProbability(fgDist, s.scenario.kickerRange || 54) * 100);
      sub = `${fgDist}-yd attempt · ~${pct}% make rate`;
    } else if (p.id === "onside_kick") {
      sub = `${s.rules.season} rule: ${Math.round(s.rules.onsideProb * 100)}% recovery`;
    }
    return `
      <button class="play-btn" data-play="${p.id}">
        <strong>${p.name}</strong>
        <span>${sub}</span>
      </button>
    `;
  }).join("");
}

function renderDefenseConsole(s) {
  $("btn-def-timeout").disabled = s.userTO <= 0;
  $("btn-def-timeout").textContent = `Call Timeout (${s.userTO})`;
  $("def-plays-grid").innerHTML = DEFENSE_PLAYS.map((d) => `
    <button class="play-btn" data-def="${d.id}">
      <strong>${d.name}</strong>
      <span>${d.desc}</span>
    </button>
  `).join("");
}

function renderPATConsole(s) {
  $("pat-title").textContent = `Touchdown ${s.scenario.userTeam}! (${s.userScore}–${s.oppScore})`;
  $("pat-era-note").textContent = `${s.rules.season} NFL Rule: Extra Point is a ${s.rules.patKickYards}-yard kick (${Math.round(s.rules.patMakeProb * 100)}% make rate).`;
  $("btn-kick-pat").textContent = `Kick ${s.rules.patKickYards}-Yd PAT`;
}

// -------------------- ANIMATED FIELD CANVAS (11-on-11 + ROUTES) --------------------
let lastFieldAnim = null;
let animResetTimer = null;

function animateFieldPlay(anim) {
  if (animResetTimer) {
    clearTimeout(animResetTimer);
    animResetTimer = null;
  }
  lastFieldAnim = { ...anim, progress: 0 };

  const step = () => {
    if (!lastFieldAnim || !gameState) return;
    lastFieldAnim.progress = Math.min(1, lastFieldAnim.progress + 0.032);
    drawField(gameState);

    if (lastFieldAnim.progress < 1) {
      requestAnimationFrame(step);
    } else {
      animResetTimer = setTimeout(() => {
        lastFieldAnim = null;
        if (gameState) drawField(gameState);
      }, 650);
    }
  };
  requestAnimationFrame(step);
}

function getRouteWaypoints(sx, sy, routeName, dir, yardPx, H) {
  const clampY = (y) => Math.max(24, Math.min(H - 24, y));
  const midY = H / 2;
  const inSign = sy < midY ? 1 : -1;
  const outSign = -inSign;
  const dy = (yards) => yards * 5.2;
  const dx = (yards) => yards * yardPx * dir;

  switch (routeName) {
    case "Slant":
      return [[sx, sy], [sx + dx(4), sy], [sx + dx(11), clampY(sy + inSign * dy(10))]];
    case "Hitch":
      return [[sx, sy], [sx + dx(8), sy], [sx + dx(6.5), clampY(sy + inSign * dy(1.5))]];
    case "Out":
      return [[sx, sy], [sx + dx(9), sy], [sx + dx(10), clampY(sy + outSign * dy(11))]];
    case "Dig":
      return [[sx, sy], [sx + dx(12), sy], [sx + dx(13), clampY(sy + inSign * dy(14))]];
    case "Corner":
      return [[sx, sy], [sx + dx(10), sy], [sx + dx(20), clampY(sy + outSign * dy(13))]];
    case "Post":
      return [[sx, sy], [sx + dx(11), sy], [sx + dx(22), clampY(sy + inSign * dy(12))]];
    case "Go":
      return [[sx, sy], [sx + dx(26), clampY(sy + outSign * dy(2))]];
    case "Seam":
      return [[sx, sy], [sx + dx(6), clampY(sy + inSign * dy(2))], [sx + dx(21), clampY(sy + inSign * dy(3))]];
    case "Crosser":
      return [[sx, sy], [sx + dx(5), sy], [sx + dx(14), clampY(midY + inSign * dy(8))]];
    case "Flat":
      return [[sx, sy], [sx + dx(2), clampY(sy + outSign * dy(8))], [sx + dx(6), clampY(sy + outSign * dy(11))]];
    case "Screen":
      return [[sx, sy], [sx - dx(2), clampY(sy + outSign * dy(5))], [sx + dx(5), clampY(sy + outSign * dy(7))]];
    case "Angle":
      return [[sx, sy], [sx + dx(3), clampY(sy + outSign * dy(6))], [sx + dx(9), clampY(sy + inSign * dy(6))]];
    case "Wheel":
      return [[sx, sy], [sx + dx(2), clampY(sy + outSign * dy(10))], [sx + dx(18), clampY(sy + outSign * dy(11))]];
    default:
      return [[sx, sy], [sx + dx(10), sy]];
  }
}

function pointAlongPath(pts, t) {
  if (!pts.length) return [0, 0];
  if (t <= 0) return pts[0];
  if (t >= 1) return pts[pts.length - 1];

  let total = 0;
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segs.push(len);
    total += len;
  }
  if (total === 0) return pts[0];

  let target = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const ratio = segs[i] ? target / segs[i] : 0;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * ratio,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * ratio
      ];
    }
    target -= segs[i];
  }
  return pts[pts.length - 1];
}

function drawRouteArrow(ctx, pts, color, width, dashed) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  if (dashed) ctx.setLineDash([5, 4]);

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.setLineDash([]);

  const p1 = pts[pts.length - 2];
  const p2 = pts[pts.length - 1];
  const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
  const head = 7;
  ctx.beginPath();
  ctx.moveTo(p2[0], p2[1]);
  ctx.lineTo(p2[0] - head * Math.cos(ang - 0.45), p2[1] - head * Math.sin(ang - 0.45));
  ctx.lineTo(p2[0] - head * Math.cos(ang + 0.45), p2[1] - head * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function buildOffenseFormation(s, losYd, dir, xForYd, H) {
  const midY = H / 2;
  const players = [];

  [-26, -13, 0, 13, 26].forEach((offsetY, i) => {
    players.push({
      role: "OL",
      x: xForYd(losYd - (i === 2 ? 0.9 : 1.3) * dir),
      y: midY + offsetY
    });
  });

  players.push({
    role: "QB",
    x: xForYd(losYd - 4.8 * dir),
    y: midY
  });

  const slotAnchors = [
    { ydOff: 1.1, y: H * 0.14 },
    { ydOff: 1.1, y: H * 0.86 },
    { ydOff: 1.9, y: H * 0.30 },
    { ydOff: 5.4, y: H * 0.59 },
    { ydOff: 1.4, y: H * 0.68 }
  ];

  const recs = s.scenario.receivers || [];
  let usedTE = false;
  let usedRB = false;

  recs.forEach((rec, idx) => {
    let anchor = slotAnchors[idx];
    if (rec.pos === "RB" && !usedRB) {
      anchor = slotAnchors[3];
      usedRB = true;
    } else if (rec.pos === "TE" && !usedTE) {
      anchor = slotAnchors[4];
      usedTE = true;
    }
    const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
    const routeList = ROUTE_TREES[posGroup] || ROUTE_TREES.WR;
    const routeObj = routeList[s.recRouteOverrides[idx] || 0] || routeList[0];

    players.push({
      role: "REC",
      recIdx: idx,
      label: rec.pos,
      routeName: routeObj.name,
      isSelected: idx === s.selectedRecIdx,
      x: xForYd(losYd - anchor.ydOff * dir),
      y: anchor.y
    });
  });

  const extraAnchor = usedRB ? slotAnchors[4] : slotAnchors[3];
  players.push({
    role: "EXTRA",
    x: xForYd(losYd - extraAnchor.ydOff * dir),
    y: extraAnchor.y
  });

  return players;
}

function buildDefenseFormation(look, losYd, dir, xForYd, H) {
  const clampYd = (yd) => Math.max(-6, Math.min(106, yd));
  const mk = (depthYds, yFrac, role = "DEF", blitz = false) => ({
    role,
    blitz,
    x: xForYd(clampYd(losYd + depthYds * dir)),
    y: H * yFrac
  });

  switch (look) {
    case "Blitz":
      return [
        mk(1.2, 0.40, "DL"), mk(1.2, 0.47, "DL"), mk(1.2, 0.53, "DL"), mk(1.2, 0.60, "DL"),
        mk(2.4, 0.31, "LB", true), mk(4.2, 0.50, "LB"), mk(2.4, 0.69, "LB", true),
        mk(5.0, 0.14, "CB"), mk(5.0, 0.86, "CB"),
        mk(11.5, 0.36, "S"), mk(11.5, 0.64, "S")
      ];
    case "Zero Blitz":
      return [
        mk(1.2, 0.38, "DL"), mk(1.2, 0.46, "DL"), mk(1.2, 0.54, "DL"), mk(1.2, 0.62, "DL"),
        mk(1.8, 0.28, "LB", true), mk(1.8, 0.72, "LB", true), mk(3.0, 0.50, "LB", true),
        mk(3.2, 0.14, "CB"), mk(3.2, 0.86, "CB"),
        mk(4.2, 0.32, "S"), mk(4.2, 0.66, "S")
      ];
    case "Loaded Box":
      return [
        mk(1.2, 0.38, "DL"), mk(1.2, 0.46, "DL"), mk(1.2, 0.54, "DL"), mk(1.2, 0.62, "DL"),
        mk(3.6, 0.34, "LB"), mk(3.8, 0.50, "LB"), mk(3.6, 0.66, "LB"),
        mk(5.0, 0.60, "S"),
        mk(4.5, 0.14, "CB"), mk(4.5, 0.86, "CB"),
        mk(13.5, 0.50, "S")
      ];
    case "Nickel":
      return [
        mk(1.2, 0.40, "DL"), mk(1.2, 0.47, "DL"), mk(1.2, 0.53, "DL"), mk(1.2, 0.60, "DL"),
        mk(4.5, 0.42, "LB"), mk(4.5, 0.58, "LB"),
        mk(5.5, 0.14, "CB"), mk(4.5, 0.30, "CB"), mk(5.5, 0.86, "CB"),
        mk(12.5, 0.34, "S"), mk(12.5, 0.66, "S")
      ];
    case "Soft Shell":
      return [
        mk(1.2, 0.41, "DL"), mk(1.2, 0.47, "DL"), mk(1.2, 0.53, "DL"), mk(1.2, 0.59, "DL"),
        mk(6.0, 0.40, "LB"), mk(6.0, 0.60, "LB"),
        mk(9.0, 0.14, "CB"), mk(9.0, 0.86, "CB"),
        mk(14.5, 0.30, "S"), mk(15.5, 0.50, "S"), mk(14.5, 0.70, "S")
      ];
    case "Prevent":
      return [
        mk(1.2, 0.44, "DL"), mk(1.2, 0.50, "DL"), mk(1.2, 0.56, "DL"),
        mk(8.5, 0.36, "LB"), mk(8.5, 0.64, "LB"),
        mk(13.0, 0.13, "CB"), mk(13.0, 0.87, "CB"), mk(14.0, 0.50, "CB"),
        mk(21.0, 0.22, "S"), mk(23.0, 0.50, "S"), mk(21.0, 0.78, "S")
      ];
    case "Goal Line":
      return [
        mk(1.0, 0.34, "DL"), mk(1.0, 0.41, "DL"), mk(1.0, 0.47, "DL"),
        mk(1.0, 0.53, "DL"), mk(1.0, 0.59, "DL"), mk(1.0, 0.66, "DL"),
        mk(2.8, 0.38, "LB"), mk(2.8, 0.50, "LB"), mk(2.8, 0.62, "LB"),
        mk(2.2, 0.15, "CB"), mk(2.2, 0.85, "CB")
      ];
    default:
      return [
        mk(1.2, 0.39, "DL"), mk(1.2, 0.46, "DL"), mk(1.2, 0.54, "DL"), mk(1.2, 0.61, "DL"),
        mk(4.2, 0.33, "LB"), mk(4.5, 0.50, "LB"), mk(4.2, 0.67, "LB"),
        mk(6.0, 0.14, "CB"), mk(6.0, 0.86, "CB"),
        mk(12.5, 0.35, "S"), mk(12.5, 0.65, "S")
      ];
  }
}

function drawPlayerDot(ctx, x, y, fill, stroke, radius = 6.5, label = "") {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (label) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y + 0.5);
  }
  ctx.restore();
}

function drawField(s) {
  const canvas = $("field-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const ezW = W / 12;
  const yardPx = (W - 2 * ezW) / 100;
  const xForYd = (yd) => ezW + yd * yardPx;

  // 1. Turf stripes
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#14532d" : "#166534";
    ctx.fillRect(ezW + i * 10 * yardPx, 0, 10 * yardPx, H);
  }

  // 2. End Zones
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, ezW, H);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(W - ezW, 0, ezW, H);

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.font = "900 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(ezW / 2, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(s.scenario.userTeam, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.font = "900 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(W - ezW / 2, H / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText(s.scenario.oppTeam, 0, 0);
  ctx.restore();

  // 3. Yard lines & numbers
  ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.lineWidth = 1.5;
  for (let yd = 0; yd <= 100; yd += 5) {
    const x = xForYd(yd);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();

    if (yd > 0 && yd < 100 && yd % 10 === 0) {
      const label = yd <= 50 ? yd : 100 - yd;
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.font = "700 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(label), x, 20);
      ctx.fillText(String(label), x, H - 10);
    }
  }

  // 4. Era Touchback marker
  const tbX = xForYd(s.rules.touchbackSpot);
  ctx.strokeStyle = "rgba(234, 179, 8, 0.5)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(tbX, 28);
  ctx.lineTo(tbX, H - 28);
  ctx.stroke();
  ctx.setLineDash([]);

  // 5. LOS & First Down lines
  const isAnim = Boolean(lastFieldAnim);
  const animT = isAnim ? lastFieldAnim.progress : 0;
  const userHasBall = s.possession === "user";
  const dir = userHasBall ? 1 : -1;

  const losYd = isAnim
    ? lastFieldAnim.startYd
    : (userHasBall ? s.yardLine : 100 - s.yardLine);

  const fdYd = userHasBall
    ? Math.min(100, s.yardLine + s.toGo)
    : Math.max(0, 100 - (s.yardLine + s.toGo));

  const losX = xForYd(losYd);
  const fdX = xForYd(fdYd);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(losX, 0);
  ctx.lineTo(losX, H);
  ctx.stroke();

  if (fdYd > 0 && fdYd < 100) {
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fdX, 0);
    ctx.lineTo(fdX, H);
    ctx.stroke();
  }

  // 6. 11-on-11 formations
  const offPlayers = buildOffenseFormation(s, losYd, dir, xForYd, H);
  const defPlayers = buildDefenseFormation(s.defLook, losYd, dir, xForYd, H);
  const offFill = userHasBall ? "#2563eb" : "#dc2626";
  const defFill = userHasBall ? "#dc2626" : "#2563eb";
  const showRoutes = userHasBall && !s.awaitingPAT && (s.activeCat === "pass" || s.activeCat === "rpo");

  // 7. Receiver route lines
  const routePaths = new Map();
  offPlayers.forEach((p) => {
    if (p.role !== "REC") return;
    const pts = getRouteWaypoints(p.x, p.y, p.routeName, dir, yardPx, H);
    routePaths.set(p.recIdx, pts);

    if (showRoutes || (isAnim && (lastFieldAnim.type === "pass" || lastFieldAnim.type === "rpo" || lastFieldAnim.type === "td"))) {
      const color = p.isSelected ? "#4ade80" : "rgba(255,255,255,0.42)";
      const width = p.isSelected ? 2.8 : 1.5;
      drawRouteArrow(ctx, pts, color, width, !isAnim);
    }
  });

  // 8. Offensive 11 dots
  let qbPos = [losX - 4.8 * yardPx * dir, H / 2];
  offPlayers.forEach((p) => {
    let px = p.x;
    let py = p.y;

    if (p.role === "QB") {
      if (isAnim) px -= 1.8 * yardPx * dir * Math.min(1, animT * 2);
      qbPos = [px, py];
    } else if (isAnim && p.role === "REC" && routePaths.has(p.recIdx)) {
      const moved = pointAlongPath(routePaths.get(p.recIdx), Math.min(1, animT * 1.1));
      px = moved[0];
      py = moved[1];
    } else if (isAnim && p.role === "OL") {
      px -= 0.7 * yardPx * dir * Math.min(1, animT * 2);
    }

    const isTarget = userHasBall && p.role === "REC" && p.isSelected;
    drawPlayerDot(
      ctx,
      px,
      py,
      isTarget ? "#16a34a" : offFill,
      isTarget ? "#fef08a" : "#ffffff",
      p.role === "QB" ? 7 : 6,
      p.role === "QB" ? "Q" : (isTarget ? "★" : "")
    );
  });

  // 9. Defensive 11 dots
  defPlayers.forEach((d) => {
    let dx = d.x;
    let dy = d.y;

    if (isAnim) {
      if (d.role === "DL" || d.blitz) {
        const rushT = Math.min(1, animT * 0.9);
        dx = d.x + (qbPos[0] - d.x) * rushT * 0.45;
        dy = d.y + (qbPos[1] - d.y) * rushT * 0.35;
      } else if (d.role === "CB" || d.role === "S") {
        dx = d.x + 5.5 * yardPx * dir * animT;
      } else {
        dx = d.x + 2.5 * yardPx * dir * animT;
      }
    } else if (d.blitz && userHasBall) {
      ctx.save();
      ctx.strokeStyle = "rgba(248, 113, 113, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3 * yardPx * dir, d.y);
      ctx.stroke();
      ctx.restore();
    }

    drawPlayerDot(ctx, dx, dy, defFill, "#0f172a", 6, d.blitz ? "!" : "");
  });

  // 10. Ball / Play Arc
  if (isAnim) {
    const a = lastFieldAnim;
    const isAerial = a.type === "pass" || a.type === "rpo" || a.type === "fg" || a.type === "punt" || a.type === "td";
    const sx = isAerial ? qbPos[0] : xForYd(a.startYd);
    const sy = isAerial ? qbPos[1] : H / 2;
    const ex = xForYd(a.endYd);
    const ey = H / 2;

    const cx = sx + (ex - sx) * animT;
    const arcLift = isAerial ? Math.sin(animT * Math.PI) * 56 : Math.sin(animT * Math.PI) * 12;
    const cy = sy + (ey - sy) * animT - arcLift;

    ctx.save();
    ctx.strokeStyle = a.type === "turnover" ? "#ef4444" : "#facc15";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 - (isAerial ? 68 : 16), cx, cy);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#92400e";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = "#92400e";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(losX, H / 2, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// -------------------- FINISH DRIVE, SCORING & COACH MATCH --------------------
function computeDriveScore(s) {
  if (!s.snaps.length) return 0;
  const avg = s.snaps.reduce((sum, sn) => sum + (sn.pts || 80), 0) / s.snaps.length;
  return Math.round(avg);
}

function matchCoachStyle(s) {
  const t = s.tendencies;
  const total = Math.max(1, t.pass + t.run);
  const passPct = t.pass / total;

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
  s.finished = true;
  s.won = won;

  const baseScore = computeDriveScore(s);
  const finalScore = Math.min(100, Math.max(15, Math.round(baseScore * 0.8 + (won ? 20 : 0))));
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
    if (!prev || finalScore > prev.score) {
      playerStats.dailyCompleted[todayKey] = { score: finalScore, won, grid: emojiGrid, scenarioId: s.scenario.id };
    }
    if (playerStats.lastDailyDate !== todayKey) {
      playerStats.streak += 1;
      playerStats.lastDailyDate = todayKey;
      if (playerStats.streak % 5 === 0) playerStats.freezes += 1;
    }
  } else if (s.mode === "survivor") {
    if (won) {
      s.survivorRun += 1;
      if (s.survivorRun > playerStats.survivorBest) playerStats.survivorBest = s.survivorRun;
    }
  } else if (s.mode === "boss") {
    if (won) playerStats.bossWins += 1;
    else playerStats.bossLosses += 1;
  }

  if (won && s.startWP <= 0.25) playerStats.badges.miracle = true;
  if (won && !s.scenario.realCoachWon) playerStats.badges.rewrite = true;
  if (finalScore >= 92) playerStats.badges.mastermind = true;
  if (s.mode === "boss" && won) playerStats.badges.ghostbuster = true;
  if (playerStats.survivorBest >= 3) playerStats.badges.survivor3 = true;
  if (s.rules.season <= 2010 && won) playerStats.badges.oldschool = true;

  playerStats.history.unshift({
    date: todayKey,
    title: `${s.scenario.season} ${s.scenario.userTeam} vs ${s.scenario.oppTeam}`,
    mode: s.mode,
    won,
    score: finalScore,
    grid: emojiGrid
  });
  playerStats.history = playerStats.history.slice(0, 25);
  saveStats();

  const banner = $("res-outcome-banner");
  banner.textContent = won ? "DRIVE VICTORY" : "DRIVE FALLS SHORT";
  banner.className = `results-banner ${won ? "win" : "loss"}`;

  $("res-scenario-name").textContent = `${s.scenario.gameLabel} (${s.scenario.season}): ${s.scenario.title}`;
  $("res-final-score").textContent = `Final: ${s.scenario.userTeam} ${s.userScore} – ${s.oppScore} ${s.scenario.oppTeam} · ${s.rules.season} Rulebook`;
  $("res-score-num").textContent = `${finalScore}/100`;
  $("res-percentile").textContent = `Top ${percentile}%`;
  $("res-coach-match").textContent = coachMatch;
  $("res-emoji-grid").textContent = emojiGrid;
  $("res-history-text").textContent = s.scenario.realSummary;

  const nextBtn = $("btn-res-next");
  if (s.mode === "doubleheader" && s.dhLeg === 1) {
    nextBtn.textContent = "Play Game 2 of Double Header →";
    nextBtn.onclick = () => {
      const sc2 = getDoubleHeaderSecondScenario(s.scenario.id);
      launchScenario(sc2, "doubleheader", { dhLeg: 2, dhFirstScore: finalScore });
    };
  } else if (s.mode === "survivor" && won) {
    nextBtn.textContent = `Next Survivor Drive (Streak: ${s.survivorRun}) →`;
    nextBtn.onclick = () => startSurvivor(s.survivorRun);
  } else {
    nextBtn.textContent = "View Season Report Card";
    nextBtn.onclick = () => switchView("report");
  }

  $("btn-copy-share").onclick = () => {
    const shareText = [
      `Two-Minute Drill (${s.scenario.season} Rules)`,
      `${s.scenario.gameLabel}: ${s.scenario.userTeam} ${s.userScore}-${s.oppScore} ${s.scenario.oppTeam} ${won ? "🏆" : "❌"}`,
      `${emojiGrid} (${finalScore}/100 · Coach Match: ${coachMatch})`
    ].join("\n");
    copyText(shareText, $("btn-copy-share"), "Copied!");
  };

  $("btn-res-replay").onclick = () => launchScenario(s.scenario, s.mode);
  $("btn-res-home").onclick = () => switchView("home");

  switchView("results");
}

// -------------------- ARCHIVE / PRACTICE VIEW --------------------
function renderArchive() {
  const eraFilter = $("filter-era").value;
  const typeFilter = $("filter-type").value;

  const list = window.SCENARIOS.filter((sc) => {
    const r = window.getRulebook(sc.season, sc.isPlayoffs);
    if (eraFilter !== "all" && r.eraBucket !== eraFilter) return false;
    if (typeFilter !== "all" && sc.type !== typeFilter) return false;
    return true;
  });

  $("archive-grid").innerHTML = list.map((sc) => {
    const r = window.getRulebook(sc.season, sc.isPlayoffs);
    return `
      <div class="archive-card" data-scid="${sc.id}">
        <div class="hero-meta" style="margin-bottom:0.35rem">
          <span class="pill pill-era">${sc.season} Rules</span>
          <span class="pill pill-muted">${sc.gameLabel}</span>
        </div>
        <h4>${sc.userTeam} vs ${sc.oppTeam} · ${sc.title}</h4>
        <p>${sc.userTeam} ${sc.userScore}–${sc.oppScore} ${sc.oppTeam} · ${sc.quarter} ${formatClock(sc.clock)} · ${r.summaryLine}</p>
      </div>
    `;
  }).join("") || `<p class="muted">No scenarios match those filters.</p>`;
}

// -------------------- SEASON REPORT CARD --------------------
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
  if (avg >= 93) return "A+";
  if (avg >= 88) return "A";
  if (avg >= 83) return "A-";
  if (avg >= 78) return "B+";
  if (avg >= 72) return "B";
  if (avg >= 65) return "C+";
  return "C";
}

function renderReportCard() {
  const st = playerStats;
  const avg = st.scores.length ? Math.round(st.scores.reduce((a, b) => a + b, 0) / st.scores.length) : 0;
  const winRate = st.totalDrives ? Math.round((st.totalWins / st.totalDrives) * 100) : 0;

  $("rc-gpa").textContent = computeGPA(st.scores);
  $("rc-total").textContent = st.totalDrives;
  $("rc-winrate").textContent = `${winRate}%`;
  $("rc-avg").textContent = `${avg}/100`;
  $("rc-beat-coach").textContent = `${st.beatRealCoachCount}×`;

  $("rc-badges").innerHTML = BADGE_DEFS.map((b) => `
    <div class="badge-item ${st.badges[b.id] ? "unlocked" : ""}">
      <strong>${st.badges[b.id] ? "🏅 " : "🔒 "}${b.title}</strong>
      <span>${b.desc}</span>
    </div>
  `).join("");

  const coaches = Object.entries(st.coachTallies).sort((a, b) => b[1] - a[1]);
  $("rc-coaches").innerHTML = coaches.length
    ? coaches.map(([name, cnt]) => `<span class="snap-chip">${name} (${cnt})</span>`).join("")
    : `<span class="muted">Complete a drive to unlock your NFL coach comp.</span>`;

  $("rc-history").innerHTML = st.history.map((h) => `
    <div class="log-item">
      <div><strong>${h.title}</strong> <span class="muted">(${h.mode})</span></div>
      <div>${h.grid} · <strong>${h.won ? "W" : "L"} ${h.score}</strong></div>
    </div>
  `).join("") || `<div class="muted">No completed drives yet.</div>`;
}

// -------------------- UTILITIES --------------------
function logSnap(s, entry) {
  s.snaps.push(entry);
}

function formatClock(sec) {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const sc = clamped % 60;
  return `${m}:${sc < 10 ? "0" : ""}${sc}`;
}

function formatSpot(yd, offTeam, defTeam) {
  if (yd === 50) return "50";
  if (yd < 50) return `${offTeam} ${yd}`;
  return `${defTeam} ${100 - yd}`;
}

function renderTimeoutDots(count) {
  let html = "";
  for (let i = 0; i < 3; i++) {
    html += `<span class="to-dot ${i < count ? "" : "used"}"></span>`;
  }
  return html;
}

function ordinal(n) {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : "4th";
}

function copyText(text, btn, doneLabel) {
  navigator.clipboard?.writeText(text).then(() => {
    const orig = btn.textContent;
    btn.textContent = doneLabel;
    setTimeout(() => (btn.textContent = orig), 1800);
  }).catch(() => alert(text));
}

// -------------------- EVENT WIRING & INIT --------------------
document.addEventListener("DOMContentLoaded", () => {
  $("nav-home").addEventListener("click", () => switchView("home"));
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.view;
      if (v === "daily") startDaily();
      else if (v === "survivor") startSurvivor(0);
      else if (v === "boss") startBoss();
      else switchView(v);
    });
  });

  $("btn-play-daily").addEventListener("click", startDaily);
  $("btn-play-doubleheader").addEventListener("click", startDoubleHeader);
  document.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      const m = card.dataset.launch;
      if (m === "survivor") startSurvivor(0);
      else if (m === "boss") startBoss();
      else switchView(m);
    });
  });

  $("btn-toggle-rules").addEventListener("click", () => {
    $("era-rules-drawer").classList.toggle("hidden");
  });

  document.querySelectorAll("#tempo-row .chip[data-tempo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!gameState) return;
      gameState.tempo = btn.dataset.tempo;
      renderGame();
    });
  });
  $("btn-timeout").addEventListener("click", () => handleClockAction("timeout"));
  $("btn-def-timeout").addEventListener("click", () => handleClockAction("timeout"));
  $("btn-spike").addEventListener("click", () => handleClockAction("spike"));
  $("btn-kneel").addEventListener("click", () => handleClockAction("kneel"));

  document.querySelectorAll(".cat-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!gameState) return;
      gameState.activeCat = tab.dataset.cat;
      renderGame();
    });
  });

  $("btn-pa-toggle").addEventListener("click", () => {
    if (!gameState) return;
    gameState.playAction = !gameState.playAction;
    renderGame();
  });
  $("btn-oob-toggle").addEventListener("click", () => {
    if (!gameState) return;
    gameState.sidelineFocus = !gameState.sidelineFocus;
    renderGame();
  });

  $("receivers-row").addEventListener("click", (e) => {
    const card = e.target.closest(".rec-card");
    if (!card || !gameState) return;
    const idx = Number(card.dataset.rec);
    if (gameState.selectedRecIdx === idx) {
      const rec = gameState.scenario.receivers[idx];
      const posGroup = rec.pos.startsWith("WR") ? "WR" : rec.pos === "TE" ? "TE" : "RB";
      const len = (ROUTE_TREES[posGroup] || ROUTE_TREES.WR).length;
      gameState.recRouteOverrides[idx] = ((gameState.recRouteOverrides[idx] || 0) + 1) % len;
    } else {
      gameState.selectedRecIdx = idx;
    }
    renderGame();
  });

  $("plays-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".play-btn");
    if (btn) callOffensePlay(btn.dataset.play);
  });
  $("def-plays-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".play-btn");
    if (btn) callDefensePlay(btn.dataset.def);
  });
  $("btn-sim-def-drive").addEventListener("click", simRestOfDefenseDrive);

  $("btn-kick-pat").addEventListener("click", () => resolvePAT("pat"));
  $("btn-go-2pt-pass").addEventListener("click", () => resolvePAT("2pt_pass"));
  $("btn-go-2pt-run").addEventListener("click", () => resolvePAT("2pt_run"));

  $("filter-era").addEventListener("change", renderArchive);
  $("filter-type").addEventListener("change", renderArchive);
  $("btn-random-scenario").addEventListener("click", () => {
    const sc = window.SCENARIOS[Math.floor(Math.random() * window.SCENARIOS.length)];
    launchScenario(sc, "practice");
  });
  $("archive-grid").addEventListener("click", (e) => {
    const card = e.target.closest(".archive-card");
    if (!card) return;
    const sc = window.SCENARIOS.find((x) => x.id === card.dataset.scid);
    if (sc) launchScenario(sc, "practice");
  });

  $("btn-share-report").addEventListener("click", () => {
    const st = playerStats;
    const avg = st.scores.length ? Math.round(st.scores.reduce((a, b) => a + b, 0) / st.scores.length) : 0;
    const txt = `Two-Minute Drill (2001–2026) Report Card\nGPA: ${computeGPA(st.scores)} · Drives: ${st.totalDrives} · Avg: ${avg}/100 · Survivor Best: ${st.survivorBest} · Boss: ${st.bossWins}-${st.bossLosses}`;
    copyText(txt, $("btn-share-report"), "Copied!");
  });
  $("btn-reset-stats").addEventListener("click", () => {
    if (confirm("Reset all local stats, streaks, and badges?")) {
      playerStats = defaultStats();
      saveStats();
      renderReportCard();
    }
  });

  renderHome();
});
