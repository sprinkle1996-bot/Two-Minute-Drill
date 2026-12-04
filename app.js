/* ==========================================================================
   TWO-MINUTE DRILL (2001–2026) — app.js (PART A: CORE ENGINE)
   Paste Part B directly below this block to complete app.js.
   ========================================================================== */

const STORAGE_KEY = "tmd_25yr_stats_v1";

// -------------------- PERSISTENT PLAYER STATS --------------------
function defaultStats() {
  return {
    dailyCompleted: {}, // { "YYYY-MM-DD": { score, won, grid, scenarioId, doubleHeaderScore } }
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
    history: [] // recent 25 drives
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
    otPossessions: scenario.quarter === "OT" ? 1 : 0, // if starting in OT, opp already kicked FG (e.g. SB LVIII)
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
    snaps: [], // { callName, grade, symbol, color, wpBefore, wpAfter, wpLoss, text, isDefense }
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

  // Game already expired
  if (t <= 0 && !s.awaitingPAT) {
    if (diff > 0) return 1;
    if (diff < 0) return 0;
    return 0.5;
  }

  // Base logistic curve from score differential & time remaining
  const timeWeight = Math.max(0.18, Math.sqrt(t / 300));
  let z = (diff / (3.8 * timeWeight));

  // Possession & field position adjustment
  const posSign = s.possession === "user" ? 1 : -1;
  const fgDist = 100 - s.yardLine + 17;
  const inFGRange = fgDist <= (s.scenario.kickerRange || 54);

  let fieldBonus = ((s.yardLine - 25) / 75) * 1.15;
  if (inFGRange && Math.abs(diff) <= 3) fieldBonus += 0.55;
  if (s.down === 4 && s.toGo > 3 && !inFGRange) fieldBonus -= 0.55;
  if (s.down === 3 && s.toGo >= 10) fieldBonus -= 0.25;

  // Timeout value late in game
  const toVal = ((s.userTO - s.oppTO) * 0.14) * (t < 150 ? 1.3 : 0.6);

  // Era OT adjustment when tied late
  if (diff === 0 && t < 30 && s.rules.otBothPossess) {
    z += 0.05 * posSign;
  }

  z += posSign * (0.45 + fieldBonus) + toVal;

  // Clamped sigmoid
  const wp = 1 / (1 + Math.exp(-z));
  return Math.max(0.01, Math.min(0.99, wp));
}

// -------------------- DEFENSIVE LOOK & "THE GHOST" BOSS AI --------------------
function pickDefensiveLook(s) {
  const looks = ["Base", "Blitz", "Loaded Box", "Soft Shell", "Nickel"];

  // Situational baseline
  if (s.yardLine >= 95) {
    if (Math.random() < 0.55) return "Goal Line";
  }
  if (s.clock <= 20 && s.yardLine < 75 && s.userScore < s.oppScore) {
    return "Prevent";
  }
  if (s.down === 3 && s.toGo >= 10) {
    return Math.random() < 0.5 ? "Soft Shell" : "Blitz";
  }
  if (s.toGo <= 2) {
    return Math.random() < 0.6 ? "Loaded Box" : "Blitz";
  }

  // Boss Mode: The Ghost adapts to your play-calling tendencies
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
  // Fast analytical expected-WP estimate for a given play in the current situation
  const diff = s.userScore - s.oppScore;
  const fgDist = 100 - s.yardLine + 17;
  const kickerRange = s.scenario.kickerRange || 54;

  // Special teams EV
  if (play.id === "field_goal") {
    const makeProb = fgMakeProbability(fgDist, kickerRange);
    if (diff < -3 && s.clock < 45) return Math.max(0.01, s.currentWP - 0.25); // Down 4+ late, FG doesn't tie
    if (diff > 0 && s.down < 4 && s.clock > 25) return Math.max(0.05, s.currentWP - 0.08); // Early kick while ahead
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

  // Offensive scrimmage plays EV
  let expectedYds = 0;
  let turnoverProb = 0.02;
  let oobProb = play.oob || 0.1;

  const lookMatch = (play.beats || []).includes(s.defLook) ? 1.18 : (play.weak || []).includes(s.defLook) ? 0.78 : 1.0;

  if (play.cat === "run" || play.id === "jet_sweep" || play.id === "fake_kick") {
    expectedYds = (play.avgYds || 4) * lookMatch;
    turnoverProb = play.fumble || 0.012;
  } else {
    const comp = Math.min(0.88, Math.max(0.10, (play.comp || 0.6) * lookMatch));
    expectedYds = comp * ((play.airYds || 8) + (play.yac || 3)) - (play.sackRate || 0.05) * 6;
    turnoverProb = (play.intRate || 0.03) * (lookMatch < 1 ? 1.3 : 0.85);
  }

  // Time cost
  const runoff = s.clockRunning ? getTempoRunoff(s.tempo) : 0;
  const playTime = (play.time || 6) + runoff;
  const nextClock = Math.max(0, s.clock - playTime);

  // Penalize burning clock when trailing late with no TOs
  let clockPenalty = 0;
  if (diff < 0 && s.clock < 45 && s.userTO === 0 && oobProb < 0.25 && play.cat === "run") {
    clockPenalty = 0.12;
  }
  // Penalize throwing when you can kneel out the game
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
  // Compare chosen play's EV against the best available play in this exact spot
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
    if (typeof renderGame === "function") renderGame();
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
    if (typeof renderGame === "function") renderGame();
    return;
  }

  if (action === "kneel") {
    if (s.possession !== "user") return;
    const wpBefore = s.currentWP;
    const runoff = s.clockRunning ? 38 : 38;
    const oppUsesTO = s.oppTO > 0 && s.userScore > s.oppScore && s.clock > 5;
    let timeLost = 2;
    let note = "";
    if (oppUsesTO) {
      s.oppTO -= 1;
      s.clockRunning = false;
      note = ` ${s.scenario.oppTeam} burns a timeout (${s.oppTO} left).`;
    } else {
      timeLost = Math.min(s.clock, runoff);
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
    if (typeof renderGame === "function") renderGame();
  }
}

// -------------------- OFFENSIVE SNAP RESOLUTION --------------------
function callOffensePlay(playId) {
  const s = gameState;
  if (!s || s.finished || s.awaitingPAT || s.possession !== "user") return;

  const play = OFFENSE_PLAYS.find((p) => p.id === playId);
  if (!play) return;

  // Enforce era-specific Onside Kick rule
  if (play.id === "onside_kick") {
    if (s.rules.onsideRequiresDeclare && s.rules.season === 2024 && s.userScore >= s.oppScore) {
      alert("2024 NFL Rule: You can only declare an onside kick in the 4th quarter while trailing.");
      return;
    }
  }

  const wpBefore = s.currentWP;
  const grading = gradeDecision(s, play);

  // Track user tendencies (for Coach Match & The Ghost Boss AI)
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

    // Automatic Two-Minute Warning check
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
      if (typeof renderGame === "function") renderGame();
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
      if (typeof animateFieldPlay === "function") animateFieldPlay({ type: "fg", made: true, startYd: s.yardLine, endYd: 100 });
      handlePostScore(s, "FG", text, grading, wpBefore);
    } else {
      const text = `${dist}-yard Field Goal is NO GOOD! Turnover on downs.`;
      if (typeof animateFieldPlay === "function") animateFieldPlay({ type: "fg", made: false, startYd: s.yardLine, endYd: 100 });
      s.possession = "opp";
      s.yardLine = Math.max(20, 100 - (s.yardLine - 7));
      s.down = 1;
      s.toGo = 10;
      s.currentWP = estimateWinProb(s);
      logSnap(s, { callName: `FG (${dist} yd)`, ...grading, wpBefore, wpAfter: s.currentWP, text });
      checkEndOrTurnover(s);
    }
    if (typeof renderGame === "function") renderGame();
    return;
  }

  // Handle Punt
  if (play.id === "punt") {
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
    if (typeof animateFieldPlay === "function") animateFieldPlay({ type: "punt", startYd: 100 - oppSpot, endYd: oppSpot });
    checkEndOrTurnover(s);
    if (typeof renderGame === "function") renderGame();
    return;
  }

  // Scrimmage play simulation
  const lookMatch = (play.beats || []).includes(s.defLook) ? 1.16 : (play.weak || []).includes(s.defLook) ? 0.80 : 1.0;
  // Ghost repeat-play penalty
  const repeatPenalty = (s.mode === "boss" && s.ghost.lastPlayId === play.id) ? 0.82 : 1.0;
  s.ghost.lastPlayId = play.id;

  const startYd = s.yardLine;
  const playDuration = Math.min(s.clock, (play.time || 6) + Math.floor(Math.random() * 3));
  const prevClock = s.clock;
  s.clock = Math.max(0, s.clock - playDuration);

  // Two-Minute Warning check after play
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
    // Run resolution
    const runner = play.id === "qb_sneak" || play.id === "qb_keeper"
      ? s.scenario.qb
      : (s.scenario.receivers.find((r) => r.pos === "RB") || s.scenario.receivers[0]).name;

    if (Math.random() < (play.fumble || 0.012)) {
      isTurnover = true;
      text = `FUMBLE! ${runner} loses the ball; ${s.scenario.oppTeam} recovers!`;
    } else {
      const raw = (play.avgYds || 4) * lookMatch * repeatPenalty + (Math.random() - 0.42) * (play.spread || 4);
      yardsGained = Math.round(raw);
      if (Math.random() < 0.08 * lookMatch) yardsGained += Math.round(6 + Math.random() * 10); // broken tackle!
      wentOOB = Math.random() < ((play.oob || 0.1) + (s.sidelineFocus ? 0.15 : 0));
      text = `${runner} rushes on ${play.name} for ${yardsGained >= 0 ? "+" : ""}${yardsGained} yds${wentOOB ? " (out of bounds)" : ""}.`;
    }
  } else {
    // Pass / RPO / Trick pass resolution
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

  // Apply outcome
  if (isTurnover) {
    s.clockRunning = false;
    s.possession = "opp";
    s.yardLine = Math.max(20, 100 - Math.min(99, startYd + Math.max(0, yardsGained)));
    s.down = 1;
    s.toGo = 10;
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: s.currentWP, text });
    if (typeof animateFieldPlay === "function") animateFieldPlay({ type: "turnover", startYd, endYd: Math.min(99, startYd + 8) });
    checkEndOrTurnover(s);
    if (typeof renderGame === "function") renderGame();
    return;
  }

  const newYd = Math.max(1, startYd + yardsGained);

  // Touchdown!
  if (newYd >= 100) {
    s.yardLine = 100;
    s.userScore += 6;
    s.clockRunning = false;
    const tdText = `TOUCHDOWN ${s.scenario.userTeam}! ${text}`;
    if (typeof animateFieldPlay === "function") animateFieldPlay({ type: "td", startYd, endYd: 100 });

    // Walk-off TD in OT or at 0:00 if already ahead!
    if ((s.inOT && s.userScore > s.oppScore && s.otPossessions >= 1) || (s.clock === 0 && s.userScore > s.oppScore)) {
      s.currentWP = 1;
      logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: 1, text: tdText + " WALK-OFF!" });
      if (typeof finishDrive === "function") finishDrive(true);
      return;
    }

    s.awaitingPAT = true;
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: play.name, ...grading, wpBefore, wpAfter: s.currentWP, text: tdText });
    if (typeof renderGame === "function") renderGame();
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

  // Clock state after play (NFL rules: stops on incomplete, OOB in last 5 min of Q4, or 2-min warning)
  const incompletion = play.cat !== "run" && play.id !== "jet_sweep" && play.id !== "fake_kick" && !isComplete && yardsGained === 0;
  if (incompletion || hitTwoMin || (wentOOB && s.clock <= s.rules.oobStopsClockUnder)) {
    s.clockRunning = false;
  } else {
    s.clockRunning = true;
  }
  if (hitTwoMin) text += " (Two-Minute Warning)";

  // Turnover on downs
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
  if (typeof animateFieldPlay === "function") animateFieldPlay({ type: play.cat, startYd, endYd: s.yardLine });

  checkEndOrTurnover(s);
  if (typeof renderGame === "function") renderGame();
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
    } else {
      // 2015+ rule: rare defensive 2-pt return
      if (s.rules.defCanReturn2Pt && Math.random() < 0.03) {
        s.oppScore += 2;
        text = `2-Point Try INTERCEPTED & returned for 2 points (${s.rules.season} rule)!`;
      } else {
        text = `2-Point Conversion FAILED!`;
      }
    }
  }

  const diffBeforePAT = (s.userScore - s.oppScore);
  const smartChoice = (choice === "pat" && Math.abs(diffBeforePAT) !== 2) || (choice !== "pat" && (diffBeforePAT === 0 || diffBeforePAT === -1 || diffBeforePAT === 2));
  const grading = {
    grade: smartChoice ? "Optimal" : "Solid",
    symbol: smartChoice ? "✓" : "≈",
    color: smartChoice ? "green" : "yellow",
    emoji: smartChoice ? "🟩" : "🟨",
    pts: smartChoice ? 100 : 82
  };

  handlePostScore(s, "TD", text, grading, wpBefore);
  if (typeof renderGame === "function") renderGame();
}

function handlePostScore(s, scoreType, text, grading, wpBefore) {
  // Check if game ended on 0:00
  if (s.clock <= 0) {
    s.currentWP = estimateWinProb(s);
    logSnap(s, { callName: scoreType, ...grading, wpBefore, wpAfter: s.currentWP, text });
    checkEndOrTurnover(s);
    return;
  }

  // Era-specific Kickoff to opponent!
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

  // Opponent AI decides run, pass, kneel, or FG
  const oppDiff = s.oppScore - s.userScore;
  const fgDist = 100 - s.yardLine + 17;

  // Opponent kneels if ahead & user has no timeouts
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
    if (typeof renderGame === "function") renderGame();
    return;
  }

  // Opponent kicks FG on 4th down or with < 8 sec left if in range and trailing/tied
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
    if (typeof renderGame === "function") renderGame();
    return;
  }

  // Opponent scrimmage play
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
  const goodDef = (oppWantsPass && (def.look === "Prevent" || def.look === "Soft Shell" || def.look === "Nickel" || def.look === "Blitz")) || (!oppWantsPass && (def.look === "Loaded Box" || def.look === "Base"));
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
  if (typeof renderGame === "function") renderGame();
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
      if (typeof finishDrive === "function") finishDrive(true);
    } else if (s.userScore < s.oppScore) {
      if (typeof finishDrive === "function") finishDrive(false);
    } else {
      // TIED AT 0:00 — RESOLVE USING EXACT HISTORICAL ERA OVERTIME RULES!
      resolveEraOvertime(s);
    }
  }
}

function resolveEraOvertime(s) {
  const wonToss = Math.random() < 0.5;
  let userWonOT = false;
  let otSummary = "";

  if (s.rules.otBothPossess) {
    // 2022+ Playoffs / 2025+ All Games: Both teams possess
    userWonOT = Math.random() < 0.52;
    otSummary = `OT (${s.rules.season} rule — both teams possess): ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} wins in overtime!`;
  } else if (s.rules.otModified) {
    // 2012-2024: Opening TD wins
    userWonOT = wonToss ? Math.random() < 0.57 : Math.random() < 0.43;
    otSummary = `OT (${s.rules.season} Modified Sudden Death): ${wonToss ? s.scenario.userTeam : s.scenario.oppTeam} won the toss; ${userWonOT ? s.scenario.userTeam : s.scenario.oppTeam} prevailed!`;
  } else {
    // 2001-2011: True Sudden Death (first score wins!)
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

  if (typeof finishDrive === "function") finishDrive(userWonOT);
}

// -------------------- HELPERS --------------------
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

// === END OF PART A (Paste Part B directly below this line) ===
