/**
 * Historical NFL Rulebook Engine (2001–2026)
 * Automatically configures kickoff spot, touchback yard line, PAT distance,
 * onside kick mechanics, and overtime rules based on the scenario's NFL season.
 */

window.getRulebook = function getRulebook(season, isPlayoffs = false) {
  const yr = Number(season) || 2025;

  // 1. Kickoff Spot
  // 1994-2010: Own 30 | 2011-2026: Own 35 (2024+ Dynamic Kickoff)
  const kickoffSpot = yr <= 2010 ? 30 : 35;
  const dynamicKickoff = yr >= 2024;

  // 2. Kickoff Touchback Spot
  // 2001-2015: 20 | 2016-2023: 25 | 2024: 30 | 2025-2026: 35
  let touchbackSpot = 20;
  if (yr >= 2025) touchbackSpot = 35;
  else if (yr === 2024) touchbackSpot = 30;
  else if (yr >= 2016) touchbackSpot = 25;

  // 3. Extra Point (PAT) Distance & Base Make Probability
  // 2001-2014: 2-yard line (20-yd kick, ~99%) | 2015-2026: 15-yard line (33-yd kick, ~94%)
  const patLine = yr <= 2014 ? 2 : 15;
  const patKickYards = patLine + 18;
  const patMakeProb = yr <= 2014 ? 0.99 : 0.94;
  const defCanReturn2Pt = yr >= 2015; // Defense scoring 2 pts on turnover started in 2015

  // 4. Onside Kick Rules & Recovery Probability
  let onsideRule = "Surprise allowed; running start legal";
  let onsideProb = 0.17;
  let onsideRequiresDeclare = false;

  if (yr >= 2026) {
    onsideRule = "Must declare (any time, trailing or not); no surprise";
    onsideProb = 0.08;
    onsideRequiresDeclare = true;
  } else if (yr === 2025) {
    onsideRule = "Must declare (any quarter if trailing); no surprise";
    onsideProb = 0.075;
    onsideRequiresDeclare = true;
  } else if (yr === 2024) {
    onsideRule = "Must declare in Q4 only while trailing; no surprise";
    onsideProb = 0.07;
    onsideRequiresDeclare = true;
  } else if (yr >= 2018) {
    onsideRule = "No running start (1-yd max); 5-on-each-side alignment";
    onsideProb = 0.065;
  }

  // 5. Overtime Rules
  let otRule = "Sudden Death (first score of any kind wins)";
  let otBothPossess = false;
  let otModified = false;

  if (yr >= 2025) {
    otRule = "Both teams guaranteed a possession (Reg & Playoffs)";
    otBothPossess = true;
  } else if (yr >= 2022 && isPlayoffs) {
    otRule = "Playoff OT: Both teams guaranteed a possession";
    otBothPossess = true;
  } else if (yr >= 2012 || (yr >= 2010 && isPlayoffs)) {
    otRule = "Modified Sudden Death (opening TD wins; FG gives opp a drive)";
    otModified = true;
  }

  // 6. Clock / Out-of-Bounds Rule
  // Modern NFL stops clock on OOB in last 2 min of 1st half and last 5 min of 4th quarter
  const oobStopsClockUnder = 300; // 5:00 in Q4

  // 7. Kickoff Return Simulation Helper using Era Rules
  function simulateKickoff() {
    const r = Math.random();
    if (yr <= 2010) {
      // Kicked from 30 -> far fewer touchbacks (~18%), more returns
      if (r < 0.18) {
        return { spot: touchbackSpot, text: `Touchback (${yr} rule: ball placed at the ${touchbackSpot}).` };
      }
      const spot = Math.min(48, Math.max(14, Math.round(23 + (Math.random() - 0.35) * 18)));
      return { spot, text: `Kickoff from the ${kickoffSpot} returned to the ${spot}-yard line.` };
    }
    if (yr <= 2015) {
      // Kicked from 35, TB at 20 -> ~48% touchbacks
      if (r < 0.48) {
        return { spot: touchbackSpot, text: `Touchback (${yr} rule: ball placed at the ${touchbackSpot}).` };
      }
      const spot = Math.min(45, Math.max(15, Math.round(22 + (Math.random() - 0.4) * 16)));
      return { spot, text: `Kickoff from the ${kickoffSpot} returned to the ${spot}-yard line.` };
    }
    if (yr <= 2023) {
      // Kicked from 35, TB at 25 -> ~65% touchbacks
      if (r < 0.65) {
        return { spot: touchbackSpot, text: `Touchback (${yr} rule: ball placed at the ${touchbackSpot}).` };
      }
      const spot = Math.min(45, Math.max(17, Math.round(24 + (Math.random() - 0.4) * 15)));
      return { spot, text: `Kickoff from the ${kickoffSpot} returned to the ${spot}-yard line.` };
    }
    // 2024-2026 Dynamic Kickoff
    if (r < 0.38) {
      return {
        spot: touchbackSpot,
        text: `Dynamic Kickoff touchback (${yr} rule: ball placed at the ${touchbackSpot}).`
      };
    }
    const spot = Math.min(52, Math.max(22, Math.round(29 + (Math.random() - 0.35) * 16)));
    return { spot, text: `Dynamic Kickoff fielded in the landing zone and returned to the ${spot}.` };
  }

  // Era bucket for Archive filtering
  let eraBucket = "2024-2026";
  if (yr <= 2010) eraBucket = "2001-2010";
  else if (yr <= 2014) eraBucket = "2011-2014";
  else if (yr <= 2023) eraBucket = "2015-2023";

  return {
    season: yr,
    eraBucket,
    kickoffSpot,
    dynamicKickoff,
    touchbackSpot,
    patLine,
    patKickYards,
    patMakeProb,
    defCanReturn2Pt,
    onsideRule,
    onsideProb,
    onsideRequiresDeclare,
    otRule,
    otBothPossess,
    otModified,
    oobStopsClockUnder,
    simulateKickoff,
    summaryLine: `KO: ${kickoffSpot} · TB: ${touchbackSpot} · PAT: ${patKickYards} yd · ${
      otBothPossess ? "OT: Both Possess" : otModified ? "OT: Mod. Sudden Death" : "OT: Sudden Death"
    }`
  };
};
