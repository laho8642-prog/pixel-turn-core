export function isWeakTo(boss, element) {
  return Boolean(boss && Array.isArray(boss.weaknesses) && boss.weaknesses.includes(element));
}

export function applyBreakDamage(
  boss,
  element,
  breakValue,
  { pushbackRatio = 0.85, actionValueBase = 10000, bus = null, events = null } = {}
) {
  if (!boss || boss.hp <= 0 || boss.isBroken || breakValue <= 0) {
    return { applied: 0, brokenNow: false, pushback: 0, canceledCharge: false };
  }
  if (!isWeakTo(boss, element)) {
    return { applied: 0, brokenNow: false, pushback: 0, canceledCharge: false };
  }

  const before = boss.toughness;
  boss.toughness = Math.max(0, boss.toughness - breakValue);
  const applied = before - boss.toughness;

  if (boss.toughness > 0) {
    return { applied, brokenNow: false, pushback: 0, canceledCharge: false };
  }

  boss.isBroken = true;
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
    bus.emit(events.ARMOR_BREAK, { unitId: boss.id, pushback, canceledCharge });
  }

  return { applied, brokenNow: true, pushback, canceledCharge };
}

export function recoverBreakIfNeeded(
  boss,
  { recoverControlImmuneTurns = 1, bus = null, events = null } = {}
) {
  if (!boss || !boss.isBroken) return false;

  boss.isBroken = false;
  boss.toughness = boss.maxToughness;
  delete boss.statuses.broken;
  boss.statuses.control_immune = {
    remaining: recoverControlImmuneTurns,
    justApplied: true,
  };

  if (bus && events) {
    bus.emit(events.BREAK_RECOVER, {
      unitId: boss.id,
      immuneTurns: recoverControlImmuneTurns,
    });
  }

  return true;
}

export function canApplyControl(target) {
  return Boolean(target && !target.statuses.control_immune);
}
