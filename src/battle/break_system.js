export function isWeakTo(boss, element) {
  return Boolean(boss && Array.isArray(boss.weaknesses) && boss.weaknesses.includes(element));
}

export function applyBreakDamage(
  boss,
  element,
  breakValue,
  {
    pushbackRatio = 0.85,
    actionValueBase = 10000,
    toughnessPerBar = 1,
    bus = null,
    events = null,
  } = {}
) {
  if (!boss || boss.hp <= 0 || boss.isBroken || breakValue <= 0) {
    return { applied: 0, brokenNow: false, pushback: 0, canceledCharge: false };
  }
  if (!isWeakTo(boss, element)) {
    return { applied: 0, brokenNow: false, pushback: 0, canceledCharge: false };
  }

  const scale = Number.isFinite(toughnessPerBar) && toughnessPerBar > 0 ? toughnessPerBar : 1;
  const scaledBreak = breakValue * scale;
  const before = boss.toughness;
  boss.toughness = Math.max(0, boss.toughness - scaledBreak);
  const applied = before - boss.toughness;

  if (boss.toughness > 0) {
    return { applied, brokenNow: false, pushback: 0, canceledCharge: false };
  }

  boss.isBroken = true;
  if (!boss.statuses) boss.statuses = {};
  boss.statuses.broken = { remaining: 1, justApplied: true };

  let canceledCharge = false;
  if (boss.statuses.charged) {
    canceledCharge = true;
    delete boss.statuses.charged;
    boss.telegraph = null;
    boss.patternIndex = 0;
  }

  const bossBaseAv = actionValueBase / Math.max(1, boss.baseSpd || 100);
  const pushback = Math.round(bossBaseAv * pushbackRatio);
  boss.actionValue += pushback;

  if (bus && events) {
    bus.emit(events.ARMOR_BREAK, { unitId: boss.id, applied, pushback, canceledCharge });
  }

  return { applied, brokenNow: true, pushback, canceledCharge };
}

export function recoverBreakIfNeeded(
  boss,
  { recoverControlImmuneTurns = 1, bus = null, events = null } = {}
) {
  if (!boss || !boss.isBroken) return false;

  const targetToughness =
    Number.isFinite(boss.recoverToughness) && boss.recoverToughness > 0
      ? Math.min(boss.maxToughness, boss.recoverToughness)
      : boss.maxToughness;

  boss.isBroken = false;
  boss.toughness = targetToughness;
  if (!boss.statuses) boss.statuses = {};
  delete boss.statuses.broken;
  boss.statuses.control_immune = {
    remaining: recoverControlImmuneTurns,
    justApplied: true,
  };

  if (bus && events) {
    bus.emit(events.BREAK_RECOVER, {
      unitId: boss.id,
      immuneTurns: recoverControlImmuneTurns,
      toughness: boss.toughness,
    });
  }

  return true;
}

export function canApplyControl(target) {
  return Boolean(target && !target.statuses?.control_immune);
}
