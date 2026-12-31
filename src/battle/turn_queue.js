export function getEffectiveSpd(actor, statusesDef) {
  const bonus =
    actor.statuses && actor.statuses.spd_up && statusesDef.spd_up
      ? statusesDef.spd_up.spdMultBonus || 0
      : 0;
  return actor.baseSpd * (1 + bonus);
}

export function calcBaseAv(spd, actionValueBase) {
  return actionValueBase / Math.max(1, spd);
}

export function adjustAvOnSpeedChange(actor, oldSpd, newSpd) {
  if (oldSpd > 0 && newSpd > 0 && actor.actionValue > 0) {
    actor.actionValue = (actor.actionValue * oldSpd) / newSpd;
  }
}

export function resetActorAv(actor, actionValueBase, statusesDef) {
  actor.actionValue = calcBaseAv(getEffectiveSpd(actor, statusesDef), actionValueBase);
}

export function advanceToNextActor(actors) {
  if (!actors.length) return null;

  let winner = actors[0];
  for (let i = 1; i < actors.length; i += 1) {
    const candidate = actors[i];
    if (candidate.actionValue < winner.actionValue) {
      winner = candidate;
    } else if (
      candidate.actionValue === winner.actionValue &&
      candidate.side === "main" &&
      winner.side !== "main"
    ) {
      winner = candidate;
    }
  }

  const elapsed = Math.max(0, winner.actionValue);
  for (const actor of actors) {
    actor.actionValue = Math.max(0, actor.actionValue - elapsed);
  }
  return winner;
}

export function peekOrder(actors, count, actionValueBase, statusesDef) {
  const clones = actors.map((actor) => ({
    id: actor.id,
    side: actor.side,
    av: actor.actionValue,
    spd: getEffectiveSpd(actor, statusesDef),
  }));

  const order = [];
  for (let i = 0; i < count; i += 1) {
    let next = clones[0];
    for (let j = 1; j < clones.length; j += 1) {
      const cand = clones[j];
      if (cand.av < next.av || (cand.av === next.av && cand.side === "main")) {
        next = cand;
      }
    }
    const elapsed = Math.max(0, next.av);
    for (const item of clones) {
      item.av = Math.max(0, item.av - elapsed);
    }
    order.push(next.side);
    next.av = calcBaseAv(next.spd, actionValueBase);
  }
  return order;
}

export function createInterruptQueue() {
  const items = [];

  function keyOf(type, id) {
    return `${type}:${id}`;
  }

  function getPosition(type, id) {
    const targetKey = keyOf(type, id);
    const idx = items.findIndex((item) => item.key === targetKey);
    return idx === -1 ? 0 : idx + 1;
  }

  function enqueue(type, id) {
    const pos = getPosition(type, id);
    if (pos > 0) {
      return { ok: false, reason: "already_queued", position: pos };
    }
    items.push({ type, id, key: keyOf(type, id) });
    return { ok: true, position: items.length };
  }

  function dequeue() {
    return items.shift() || null;
  }

  function clear() {
    items.length = 0;
  }

  function size() {
    return items.length;
  }

  function list() {
    return items.map(({ type, id }) => ({ type, id }));
  }

  return Object.freeze({ getPosition, enqueue, dequeue, clear, size, list });
}
