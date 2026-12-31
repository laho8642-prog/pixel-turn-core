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
    vx: 0,
    vy: 0,
    scaleX: 1,
    scaleY: 1,
    lungeTimer: 0,
    lungeDuration: 0.24,
    lungeTargetX: homeX,
    lungeTargetY: homeY,
    lungeColor: "#fb923c",
    recoilTimer: 0,
    phase: isBoss ? 1.7 : 0,
    lastPhase: "",
    lastTurn: -1,
    lastHp: -1,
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

  function triggerLunge(actor, targetActor, color, emitTrail = true) {
    actor.lungeDuration = actor.isBoss ? 0.28 : 0.22;
    actor.lungeTimer = actor.lungeDuration;
    actor.lungeTargetX = actor.homeX + (targetActor.homeX - actor.homeX) * 0.46;
    actor.lungeTargetY = actor.homeY + (targetActor.homeY - actor.homeY) * 0.42;
    actor.lungeColor = color;
    actor.scaleX = 1.24;
    actor.scaleY = 0.82;

    if (emitTrail && trailBuffer) {
      trailBuffer.addStroke({
        x1: actor.homeX,
        y1: actor.homeY - actor.baseH * 0.45,
        x2: actor.lungeTargetX,
        y2: actor.lungeTargetY - targetActor.baseH * 0.45,
        color,
        widthPx: actor.isBoss ? 6 : 4,
        life: 0.28,
      });
    }
  }

  function triggerRecoil(actor, snap) {
    actor.recoilTimer = 0.2;
    actor.scaleX = 0.8;
    actor.scaleY = 1.22;
    actor.z = 5;

    if (trailBuffer) {
      const hitColor = actor.isBoss
        ? snap.boss.isBroken
          ? "#facc15"
          : "#fb923c"
        : "#ef4444";
      trailBuffer.addBurst({
        x: actor.homeX,
        y: actor.homeY - 4,
        radius: actor.isBoss ? 18 : 13,
        color: hitColor,
        life: 0.24,
      });
    }
  }

  function syncFromSnapshot(snap) {
    if (!snap) return;

    if (snap.turnCount < main.lastTurn || (snap.turnCount === 1 && snap.boss.hp === snap.boss.maxHp && main.lastHp === 0)) {
      main.x = main.homeX;
      main.y = main.homeY;
      main.z = 0;
      main.lungeTimer = 0;
      main.recoilTimer = 0;
      if (trailBuffer) trailBuffer.clear();
    }

    if (main.lastHp >= 0 && snap.main.hp < main.lastHp) {
      triggerRecoil(main, snap);
    }
    if (boss.lastHp >= 0 && snap.boss.hp < boss.lastHp) {
      triggerRecoil(boss, snap);
    }

    if (snap.phase === "player_resolve" && main.lastPhase !== "player_resolve") {
      triggerLunge(main, boss, "#fb923c", true);
    }
    if (snap.phase === "enemy_resolve" && boss.lastPhase !== "enemy_resolve") {
      triggerLunge(boss, main, snap.boss.telegraph ? "#ef4444" : "#94a3b8", true);
    }

    main.lastPhase = snap.phase;
    boss.lastPhase = snap.phase;
    main.lastTurn = snap.turnCount;
    boss.lastTurn = snap.turnCount;
    main.lastHp = snap.main.hp;
    boss.lastHp = snap.boss.hp;
  }

  function updateActor(actor, dt, snap) {
    actor.phase += dt * (actor.isBoss ? 2.4 : 3.4);

    // Nhịp thở + độ nảy nhẹ z
    const idleBounce = Math.max(0, Math.sin(actor.phase)) * (actor.isBoss ? 1.8 : 2.6);

    if (actor.lungeTimer > 0) {
      actor.lungeTimer = Math.max(0, actor.lungeTimer - dt);
      const t = 1 - actor.lungeTimer / actor.lungeDuration;
      const arc = Math.sin(t * Math.PI);
      actor.x = actor.homeX + (actor.lungeTargetX - actor.homeX) * arc;
      actor.y = actor.homeY + (actor.lungeTargetY - actor.homeY) * arc;
      actor.z = idleBounce + arc * 10;

      if (trailBuffer && Math.random() < 0.75) {
        trailBuffer.addStroke({
          x1: actor.x - (actor.isBoss ? 6 : -6),
          y1: actor.y - actor.baseH * 0.45,
          x2: actor.x,
          y2: actor.y - actor.baseH * 0.45,
          color: actor.lungeColor,
          widthPx: 3,
          life: 0.14,
        });
      }
    } else {
      actor.x += (actor.homeX - actor.x) * Math.min(1, dt * 14);
      actor.y += (actor.homeY - actor.y) * Math.min(1, dt * 14);
      actor.z = idleBounce;
    }

    if (actor.recoilTimer > 0) {
      actor.recoilTimer = Math.max(0, actor.recoilTimer - dt);
      const pushDir = actor.isBoss ? 1 : -1;
      actor.x += pushDir * dt * 36;
    }

    // Hồi squash & stretch về (1, 1)
    const breathSquash = Math.sin(actor.phase) * 0.04;
    const targetScaleX = 1 - breathSquash;
    const targetScaleY = 1 + breathSquash;
    actor.scaleX += (targetScaleX - actor.scaleX) * Math.min(1, dt * 12);
    actor.scaleY += (targetScaleY - actor.scaleY) * Math.min(1, dt * 12);

    // Giữ tham chiếu trạng thái mới nhất nếu cần
    if (actor.isBoss && snap?.boss?.isBroken) {
      actor.z = Math.min(actor.z, 1);
    }
  }

  function update(dt, snap) {
    elapsed += dt;
    syncFromSnapshot(snap);
    updateActor(main, dt, snap);
    updateActor(boss, dt, snap);
  }

  function drawShadow(ctx, actor) {
    const heightFactor = clamp(1 - actor.z / 24, 0.52, 1);
    const rx = (actor.baseW * 0.56) * heightFactor;
    const ry = (actor.isBoss ? 8 : 10) * heightFactor;

    ctx.save();
    ctx.fillStyle = `rgba(4, 8, 15, ${(0.55 * heightFactor).toFixed(2)})`;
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

    // Rim light lạnh từ trăng ở cạnh trái
    ctx.save();
    ctx.fillStyle = flashTimer > 0 ? "#ffffff" : unitSnap.color;
    ctx.fillRect(drawX, drawY, Math.round(drawW), Math.round(drawH));

    ctx.fillStyle = "rgba(219, 234, 254, 0.35)";
    ctx.fillRect(drawX, drawY, 3, Math.round(drawH));

    // Viền trạng thái tạm cho Tầng 4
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

    // Dấu hiệu mắt/hướng nhìn để phân biệt mặt trước/sau vai
    ctx.fillStyle = actor.isBoss ? "#0f172a" : "#fff7ed";
    const eyeX = actor.isBoss ? drawX + 12 : drawX + Math.round(drawW) - 18;
    const eyeY = drawY + 14 + Math.round(Math.sin(elapsed * 4) * 0.5);
    ctx.fillRect(eyeX, eyeY, 6, 4);
    ctx.restore();
  }

  function render(ctx, snap) {
    // Vẽ bóng đổ trước rồi mới tới thân để bóng luôn nằm dưới chân
    drawShadow(ctx, boss);
    drawShadow(ctx, main);

    drawActorBody(ctx, boss, snap.boss, snap.hitFlash.boss);
    drawActorBody(ctx, main, snap.main, snap.hitFlash.main);
  }

  return Object.freeze({ update, render });
}
