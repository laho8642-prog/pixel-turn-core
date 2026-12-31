function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function createActorState({ id, homeX, homeY, baseW, baseH, isBoss = false }) {
  return {
    id,
    homeX,
    homeY,
    baseW,
    baseH,
    isBoss,
    x: homeX,
    y: homeY,
    z: 0,
    scaleX: 1,
    scaleY: 1,
    lungeTimer: 0,
    lungeDuration: 0.34,
    lungeTargetX: homeX,
    lungeTargetY: homeY,
    lungeColor: "#fb923c",
    recoilTimer: 0,
    recoilDuration: 0.28,
    recoilOffset: 0,
    phase: isBoss ? 1.7 : 0,
  };
}

export function createActorLayer(trailBuffer = null) {
  const main = createActorState({
    id: "main",
    homeX: 156,
    homeY: 184,
    baseW: 52,
    baseH: 54,
    isBoss: false,
  });

  const boss = createActorState({
    id: "boss",
    homeX: 328,
    homeY: 136,
    baseW: 60,
    baseH: 60,
    isBoss: true,
  });

  let elapsed = 0;

  function playAttack(side, color = "#fb923c") {
    const actor = side === "boss" ? boss : main;
    const target = side === "boss" ? main : boss;

    actor.lungeDuration = side === "boss" ? 0.38 : 0.32;
    actor.lungeTimer = actor.lungeDuration;
    actor.lungeTargetX = actor.homeX + (target.homeX - actor.homeX) * 0.56;
    actor.lungeTargetY = actor.homeY + (target.homeY - actor.homeY) * 0.5;
    actor.lungeColor = color;
    actor.scaleX = 1.28;
    actor.scaleY = 0.78;

    if (trailBuffer) {
      trailBuffer.addStroke({
        x1: actor.homeX,
        y1: actor.homeY - actor.baseH * 0.45,
        x2: actor.lungeTargetX,
        y2: actor.lungeTargetY - target.baseH * 0.45,
        color,
        widthPx: side === "boss" ? 7 : 5,
        life: 0.34,
      });
    }
  }

  function playHit(side, { isBroken = false, isHeavy = false } = {}) {
    const actor = side === "boss" ? boss : main;
    actor.recoilDuration = isHeavy ? 0.34 : 0.26;
    actor.recoilTimer = actor.recoilDuration;
    actor.recoilOffset = side === "boss" ? 18 : -16;
    actor.scaleX = 0.76;
    actor.scaleY = 1.26;
    actor.z = Math.max(actor.z, isHeavy ? 9 : 6);

    if (trailBuffer) {
      const hitColor = side === "boss" ? (isBroken ? "#facc15" : "#fb923c") : "#ef4444";
      trailBuffer.addBurst({
        x: actor.homeX,
        y: actor.homeY - 4,
        radius: isHeavy ? 22 : 15,
        color: hitColor,
        life: 0.28,
      });
    }
  }

  function resetActors() {
    for (const a of [main, boss]) {
      a.x = a.homeX;
      a.y = a.homeY;
      a.z = 0;
      a.scaleX = 1;
      a.scaleY = 1;
      a.lungeTimer = 0;
      a.recoilTimer = 0;
      a.recoilOffset = 0;
    }
    if (trailBuffer) trailBuffer.clear();
  }

  function updateActor(actor, dt, snap) {
    actor.phase += dt * (actor.isBoss ? 2.4 : 3.4);
    const idleBounce = Math.max(0, Math.sin(actor.phase)) * (actor.isBoss ? 1.8 : 2.6);

    let offsetX = 0;
    let offsetY = 0;
    let jumpZ = idleBounce;

    if (actor.lungeTimer > 0) {
      actor.lungeTimer = Math.max(0, actor.lungeTimer - dt);
      const t = 1 - actor.lungeTimer / actor.lungeDuration;
      const arc = Math.sin(t * Math.PI);
      offsetX += (actor.lungeTargetX - actor.homeX) * arc;
      offsetY += (actor.lungeTargetY - actor.homeY) * arc;
      jumpZ += arc * 13;

      if (trailBuffer && Math.random() < 0.85) {
        trailBuffer.addStroke({
          x1: actor.homeX + offsetX - (actor.isBoss ? 8 : -8),
          y1: actor.homeY + offsetY - actor.baseH * 0.45,
          x2: actor.homeX + offsetX,
          y2: actor.homeY + offsetY - actor.baseH * 0.45,
          color: actor.lungeColor,
          widthPx: 4,
          life: 0.18,
        });
      }
    }

    if (actor.recoilTimer > 0) {
      actor.recoilTimer = Math.max(0, actor.recoilTimer - dt);
      const rArc = Math.sin((1 - actor.recoilTimer / actor.recoilDuration) * Math.PI);
      offsetX += actor.recoilOffset * rArc;
      offsetY -= Math.abs(actor.recoilOffset) * 0.18 * rArc;
    }

    actor.x += (actor.homeX + offsetX - actor.x) * Math.min(1, dt * 18);
    actor.y += (actor.homeY + offsetY - actor.y) * Math.min(1, dt * 18);
    actor.z = actor.isBoss && snap?.boss?.isBroken ? Math.min(jumpZ, 2) : jumpZ;

    const breathSquash = Math.sin(actor.phase) * 0.04;
    const targetScaleX = 1 - breathSquash;
    const targetScaleY = 1 + breathSquash;
    actor.scaleX += (targetScaleX - actor.scaleX) * Math.min(1, dt * 11);
    actor.scaleY += (targetScaleY - actor.scaleY) * Math.min(1, dt * 11);
  }

  function update(dt, snap) {
    elapsed += dt;
    updateActor(main, dt, snap);
    updateActor(boss, dt, snap);
  }

  function drawShadow(ctx, actor) {
    const heightFactor = clamp(1 - actor.z / 26, 0.5, 1);
    const rx = actor.baseW * 0.56 * heightFactor;
    const ry = (actor.isBoss ? 8 : 10) * heightFactor;

    ctx.save();
    ctx.fillStyle = `rgba(4, 8, 15, ${(0.56 * heightFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(actor.homeX), Math.round(actor.homeY + 2), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawActorBody(ctx, actor, unitSnap, flashTimer) {
    const drawW = actor.baseW * actor.scaleX;
    const drawH = actor.baseH * actor.scaleY;
    const drawX = Math.round(actor.x - drawW / 2);
    const drawY = Math.round(actor.y - drawH - actor.z);

    ctx.save();
    ctx.fillStyle = flashTimer > 0 ? "#ffffff" : unitSnap.color;
    ctx.fillRect(drawX, drawY, Math.round(drawW), Math.round(drawH));

    ctx.fillStyle = "rgba(219, 234, 254, 0.35)";
    ctx.fillRect(drawX, drawY, 3, Math.round(drawH));

    if (actor.isBoss && unitSnap.isBroken) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX - 2, drawY - 2, Math.round(drawW) + 4, Math.round(drawH) + 4);
    } else if (actor.isBoss && unitSnap.telegraph) {
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX - 3, drawY - 3, Math.round(drawW) + 6, Math.round(drawH) + 6);
    } else if (!actor.isBoss && unitSnap.shield > 0) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX - 2, drawY - 2, Math.round(drawW) + 4, Math.round(drawH) + 4);
    }

    ctx.fillStyle = actor.isBoss ? "#0f172a" : "#fff7ed";
    const eyeX = actor.isBoss ? drawX + 12 : drawX + Math.round(drawW) - 18;
    const eyeY = drawY + 14 + Math.round(Math.sin(elapsed * 4) * 0.5);
    ctx.fillRect(eyeX, eyeY, 6, 4);
    ctx.restore();
  }

  function render(ctx, snap) {
    drawShadow(ctx, boss);
    drawShadow(ctx, main);
    drawActorBody(ctx, boss, snap.boss, snap.hitFlash.boss);
    drawActorBody(ctx, main, snap.main, snap.hitFlash.main);
  }

  return Object.freeze({ playAttack, playHit, resetActors, update, render });
}
