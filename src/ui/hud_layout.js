function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function num(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function setText(node, text) {
  const next = String(text);
  if (node.textContent !== next) node.textContent = next;
}

function setWidth(node, pct) {
  const clamped = Math.max(0, Math.min(100, pct));
  const next = `${clamped.toFixed(1)}%`;
  if (node.style.width !== next) node.style.width = next;
}

function normalizeStatuses(list, details) {
  if (Array.isArray(details)) {
    return details.map((st) => ({
      id: String(st?.id ?? ""),
      turns: Math.round(num(st?.turns ?? st?.remaining, 0)),
    }));
  }
  if (!Array.isArray(list)) return [];
  return list.map((st) => {
    if (typeof st === "string") return { id: st, turns: 0 };
    if (st && typeof st === "object") {
      return {
        id: String(st.id ?? st.key ?? st.type ?? st.name ?? ""),
        turns: Math.round(num(st.turns ?? st.remaining, 0)),
      };
    }
    return { id: String(st ?? ""), turns: 0 };
  });
}

function deriveRoleTag(sp, skills) {
  if (sp.roleTag) return sp.roleTag;
  const sk = skills?.[sp.skillId];
  if (!sk) return "HỖ TRỢ";
  const parts = [];
  if (sk.shieldAmount) parts.push("KHIÊN");
  if (sk.healAmount) parts.push("HỒI");
  if (sk.powerMult > 0) parts.push("ĐÁNH");
  if (Array.isArray(sk.statuses)) {
    for (const st of sk.statuses) {
      if (st.id === "atk_up") parts.push("CÔNG");
      else if (st.id === "spd_up") parts.push("TỐC");
      else if (st.id === "blind") parts.push("MÙ");
    }
  }
  return parts.length ? parts.join("+") : "HỖ TRỢ";
}

function formatCmdLabel(skill, fallback) {
  if (!skill) return fallback;
  if (skill.btnLabel) return String(skill.btnLabel).toUpperCase();
  const name = String(skill.name || "").trim();
  return name && name.length <= 12 ? name.toUpperCase() : fallback;
}

const warnedMissingHp = new Set();

function pickUnit(snap, key) {
  const u = snap?.[key] || snap?.units?.[key] || snap?.combatants?.[key] || {};
  const rawHp = u.hp ?? u.curHp ?? u.currentHp;
  const rawMaxHp = u.maxHp ?? u.hpMax;
  if (
    !warnedMissingHp.has(key) &&
    Object.keys(u).length > 0 &&
    (typeof rawHp !== "number" || typeof rawMaxHp !== "number")
  ) {
    warnedMissingHp.add(key);
    console.warn(`[HUD] Thiếu trường hp/maxHp kiểu số ở "${key}".`, Object.keys(u));
  }

  return {
    name: u.name || (key === "boss" ? "Boss" : "Nhân vật"),
    hp: Math.round(num(rawHp, 0)),
    maxHp: Math.max(1, Math.round(num(rawMaxHp, 100))),
    shield: Math.round(num(u.shield ?? u.barrier ?? u.guard, 0)),
    energy: Math.round(num(u.energy ?? u.ep ?? u.ult ?? u.np, 0)),
    maxEnergy: Math.max(1, Math.round(num(u.maxEnergy ?? u.epMax ?? u.maxUlt, 100))),
    toughness: Math.round(num(u.toughness ?? u.armor ?? u.stance, 0)),
    maxToughness: Math.max(1, Math.round(num(u.maxToughness ?? u.armorMax ?? u.maxStance, 120))),
    isBroken: Boolean(u.isBroken ?? u.broken),
    breakTurns: Math.round(num(u.breakTurns, 0)),
    telegraph: Boolean(u.telegraph ?? u.charging ?? u.danger),
    telegraphName: u.telegraphName || "",
    weaknesses: Array.isArray(u.weaknesses) ? u.weaknesses : [],
    statuses: normalizeStatuses(u.statuses, u.statusDetails),
  };
}

function formatQueueTag(id) {
  if (id === "main" || id === "player") return "TA";
  if (id === "boss" || id === "enemy") return "ĐỊCH";
  return String(id || "").toUpperCase();
}

export function createHudLayout(
  root,
  {
    buildTag,
    supports = [],
    elementLabels = {},
    statuses = {},
    skills = {},
    mainUnit = {},
    stages = [],
  }
) {
  root.innerHTML = "";

  const topBar = el("div", "hud-top");
  const statusGroup = el("div", "hud-status-group");
  const turnChip = el("span", "chip", "LƯỢT 1");
  const phaseChip = el("span", "chip chip-phase", "CHỌN LỆNH");
  const spChip = el("span", "chip chip-sp", "SP 3/5");
  statusGroup.append(turnChip, phaseChip, spChip);

  const actionGroup = el("div", "hud-action-group");
  const stageBtn = el("button", "btn btn-stage", stages[0]?.label || "MÀN 1");
  const logBtn = el("button", "btn btn-ghost", "NHẬT KÝ");
  const resetBtn = el("button", "btn btn-ghost btn-danger", "ĐẶT LẠI");
  const soundBtn = el("button", "btn btn-ghost", "ÂM BẬT");
  const fpsChip = el("span", "chip chip-fps", "60FPS");
  actionGroup.append(stageBtn, logBtn, resetBtn, soundBtn, fpsChip);
  topBar.append(statusGroup, actionGroup);

  const queueStrip = el("div", "hud-queue");

  const bossPanel = el("div", "unit-card boss-card");
  const bossHeader = el("div", "unit-head");
  const bossName = el("span", "unit-name", "");
  const bossTag = el("span", "badge hidden", "NGUY!");
  bossHeader.append(bossName, bossTag);
  const bossWeakRow = el("div", "weak-row");
  const bossHpBar = el("div", "bar hp-bar");
  const bossHpFill = el("div", "bar-fill");
  bossHpBar.appendChild(bossHpFill);
  const bossHpText = el("div", "bar-text");
  const bossArmorBar = el("div", "bar armor-bar");
  const bossArmorFill = el("div", "bar-fill");
  bossArmorBar.appendChild(bossArmorFill);
  const bossArmorText = el("div", "bar-text");
  const bossStatusRow = el("div", "status-row");
  bossPanel.append(
    bossHeader,
    bossWeakRow,
    bossHpBar,
    bossHpText,
    bossArmorBar,
    bossArmorText,
    bossStatusRow
  );

  const banner = el("div", "battle-banner hidden");
  const floatLayer = el("div", "float-layer");

  const mainPanel = el("div", "unit-card main-card");
  const mainHeader = el("div", "unit-head");
  const mainName = el("span", "unit-name", "");
  const mainShieldTag = el("span", "badge badge-shield hidden", "KHIÊN 0");
  mainHeader.append(mainName, mainShieldTag);
  const mainHpBar = el("div", "bar hp-bar");
  const mainHpFill = el("div", "bar-fill");
  mainHpBar.appendChild(mainHpFill);
  const mainHpText = el("div", "bar-text");
  const mainEpBar = el("div", "bar ep-bar");
  const mainEpFill = el("div", "bar-fill");
  mainEpBar.appendChild(mainEpFill);
  const mainEpText = el("div", "bar-text");
  const mainStatusRow = el("div", "status-row");
  mainPanel.append(
    mainHeader,
    mainHpBar,
    mainHpText,
    mainEpBar,
    mainEpText,
    mainStatusRow
  );

  const spDock = el("div", "sp-dock");
  const spButtons = new Map();
  for (const sp of supports) {
    const btn = el("button", "sp-btn");
    const fill = el("span", "sp-fill");
    const topRow = el("span", "sp-top-row");
    const title = el("span", "sp-name", `${spButtons.size + 1}. ${sp.name}`);
    const meter = el("span", "sp-meter", "0%");
    const role = el("span", "sp-role", deriveRoleTag(sp, skills));
    topRow.append(title, meter);
    btn.append(fill, topRow, role);
    spDock.appendChild(btn);
    spButtons.set(sp.id, { btn, meter, fill });
  }

  const basicSkill = skills[mainUnit?.skills?.basic] || skills.main_basic;
  const skillSkill = skills[mainUnit?.skills?.skill] || skills.main_skill;
  const ultSkill = skills[mainUnit?.skills?.ult] || skills.main_ult;

  const cmdDock = el("div", "cmd-dock");
  const basicBtn = el("button", "cmd-btn");
  const basicSub = basicSkill?.spDelta > 0 ? `+${basicSkill.spDelta} SP` : "+1 SP";
  basicBtn.append(
    el("span", "", formatCmdLabel(basicSkill, "ĐÁNH THƯỜNG")),
    el("span", "cmd-sub", basicSub)
  );
  if (basicSkill?.name) basicBtn.title = basicSkill.name;

  const skillBtn = el("button", "cmd-btn cmd-skill");
  const skillSub = skillSkill?.spDelta < 0 ? `${skillSkill.spDelta} SP` : "-1 SP";
  skillBtn.append(
    el("span", "", formatCmdLabel(skillSkill, "KỸ NĂNG")),
    el("span", "cmd-sub", skillSub)
  );
  if (skillSkill?.name) skillBtn.title = skillSkill.name;

  const ultBtn = el("button", "cmd-btn cmd-ult");
  ultBtn.append(
    el("span", "", formatCmdLabel(ultSkill, "TUYỆT KỸ")),
    el("span", "cmd-sub", "NỘ")
  );
  if (ultSkill?.name) ultBtn.title = ultSkill.name;
  cmdDock.append(basicBtn, skillBtn, ultBtn);

  const endOverlay = el("div", "battle-end-overlay hidden");
  const endCard = el("div", "end-card");
  const endTitle = el("div", "end-title", "CHIẾN THẮNG!");
  const endMeta = el("div", "end-meta", "");
  const endRecord = el("div", "end-record", "");
  const endActions = el("div", "end-actions");
  const replayBtn = el("button", "btn-replay", "ĐÁNH LẠI");
  const endStageBtn = el("button", "btn-replay btn-end-stage", "CHỌN MÀN");
  endActions.append(replayBtn, endStageBtn);
  endCard.append(endTitle, endMeta, endRecord, endActions);
  endOverlay.appendChild(endCard);

  const stageOverlay = el("div", "stage-overlay hidden");
  const stageModal = el("div", "stage-modal");
  const stageHead = el("div", "stage-head");
  const stageTitle = el("span", "stage-title", "CHỌN MÀN");
  const closeStageBtn = el("button", "btn btn-ghost", "ĐÓNG");
  stageHead.append(stageTitle, closeStageBtn);

  const stageGrid = el("div", "stage-grid");
  const stageButtons = new Map();
  for (const st of stages) {
    const boss = st.boss || {};
    const card = el("button", "stage-card");
    const top = el("div", "stage-card-top");
    const label = el("span", "stage-card-label", st.label || st.id);
    const badge = el("span", "stage-card-badge", "MỞ");
    top.append(label, badge);

    const bossTitle = el("div", "stage-card-boss", boss.name || "Boss");
    const tagline = el("div", "stage-card-tag", st.tagline || "");
    const weakRow = el("div", "weak-row");
    if (Array.isArray(boss.weaknesses) && boss.weaknesses.length > 0) {
      weakRow.append(
        el("span", "weak-label", "YẾU:"),
        ...boss.weaknesses.map((code) =>
          el("span", `weak-pill weak-${code}`, elementLabels[code] || code)
        )
      );
    }
    const recLine = el("div", "stage-card-rec", "");
    card.append(top, bossTitle, tagline, weakRow, recLine);
    stageGrid.appendChild(card);
    stageButtons.set(st.id, { btn: card, badge, recLine, stage: st });
  }
  stageModal.append(stageHead, stageGrid);
  stageOverlay.appendChild(stageModal);

  const logDrawer = el("aside", "log-drawer hidden");
  const logHead = el("div", "log-head");
  const logTitle = el("span", "", `Nhật ký (${buildTag})`);
  const closeLogBtn = el("button", "btn btn-ghost", "ĐÓNG");
  logHead.append(logTitle, closeLogBtn);
  const logList = el("div", "log-list");
  const logFoot = el("div", "log-foot");
  const logFootNote = el("span", "", "Dữ liệu lưu máy");
  const resetSaveBtn = el("button", "btn btn-ghost btn-danger", "XÓA SAVE");
  logFoot.append(logFootNote, resetSaveBtn);
  logDrawer.append(logHead, logList, logFoot);

  const rotateHint = el("div", "rotate-hint", "Xoay ngang màn hình để có góc nhìn rộng nhất.");
  root.append(
    topBar,
    queueStrip,
    bossPanel,
    banner,
    floatLayer,
    mainPanel,
    spDock,
    cmdDock,
    endOverlay,
    stageOverlay,
    logDrawer,
    rotateHint
  );

  let logOpen = false;
  let stageOpen = false;
  let lastLogSig = "";
  let lastStageSig = "";
  let resetConfirmDeadline = 0;
  let resetSaveConfirmDeadline = 0;

  function setStageOpen(next) {
    stageOpen = Boolean(next);
    stageOverlay.classList.toggle("hidden", !stageOpen);
    if (stageOpen) {
      lastStageSig = "";
      if (logOpen) {
        logOpen = false;
        logDrawer.classList.add("hidden");
      }
    }
  }

  function toggleStage() {
    setStageOpen(!stageOpen);
  }

  function isStageOpen() {
    return stageOpen;
  }

  function setLogOpen(next) {
    logOpen = Boolean(next);
    logDrawer.classList.toggle("hidden", !logOpen);
    if (logOpen && stageOpen) {
      stageOpen = false;
      stageOverlay.classList.add("hidden");
    }
  }

  function toggleLog() {
    setLogOpen(!logOpen);
  }

  function armResetConfirm() {
    const now = performance.now();
    if (resetConfirmDeadline > now) {
      resetConfirmDeadline = 0;
      setText(resetBtn, "ĐẶT LẠI");
      resetBtn.classList.remove("btn-confirm");
      return true;
    }
    resetConfirmDeadline = now + 3000;
    setText(resetBtn, "XÁC NHẬN?");
    resetBtn.classList.add("btn-confirm");
    return false;
  }

  function armResetSaveConfirm() {
    const now = performance.now();
    if (resetSaveConfirmDeadline > now) {
      resetSaveConfirmDeadline = 0;
      setText(resetSaveBtn, "XÓA SAVE");
      resetSaveBtn.classList.remove("btn-confirm");
      return true;
    }
    resetSaveConfirmDeadline = now + 3000;
    setText(resetSaveBtn, "XÁC NHẬN?");
    resetSaveBtn.classList.add("btn-confirm");
    return false;
  }

  function pushFloat(side, text, kind = "dmg") {
    if (!text) return;
    if (floatLayer.childElementCount >= 10) {
      floatLayer.firstElementChild?.remove();
    }
    const anchor = side === "boss" ? "float-boss" : side === "main" ? "float-main" : "float-center";
    const node = el("div", `float-pop ${anchor} float-${kind}`, text);
    const jitterX = Math.round((Math.random() - 0.5) * 34);
    const jitterY = Math.round((Math.random() - 0.5) * 18);
    node.style.marginLeft = `${jitterX}px`;
    node.style.marginTop = `${jitterY}px`;
    floatLayer.appendChild(node);

    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      node.remove();
    };
    node.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 1000);
  }

  function clearFloats() {
    floatLayer.replaceChildren();
  }

  function renderStatusRow(container, list, skipIds) {
    const filtered = list.filter((s) => s.id && !skipIds.has(s.id));
    const sig = filtered.map((s) => `${s.id}:${s.turns}`).join("|");
    if (container.dataset.sig === sig) return;
    container.dataset.sig = sig;
    container.replaceChildren(
      ...filtered.map((s) => {
        const def = statuses[s.id];
        const label = def?.shortTag || def?.name || s.id;
        let cls = "st-pill";
        if (s.id === "control_immune") cls += " st-immune";
        else if (def?.kind === "buff") cls += " st-buff";
        return el("span", cls, s.turns > 0 ? `${label} ${s.turns}` : label);
      })
    );
  }

  function render(
    snap = {},
    { fps = 0, logs = [], records = null, stageLabel = "", getStageInfo = null } = {}
  ) {
    const now = performance.now();
    if (resetConfirmDeadline > 0 && now >= resetConfirmDeadline) {
      resetConfirmDeadline = 0;
      setText(resetBtn, "ĐẶT LẠI");
      resetBtn.classList.remove("btn-confirm");
    }
    if (resetSaveConfirmDeadline > 0 && now >= resetSaveConfirmDeadline) {
      resetSaveConfirmDeadline = 0;
      setText(resetSaveBtn, "XÓA SAVE");
      resetSaveBtn.classList.remove("btn-confirm");
    }

    if (stageLabel) setText(stageBtn, stageLabel);

    const boss = pickUnit(snap, "boss");
    const main = pickUnit(snap, "main");
    const turnCount = Math.round(num(snap.turnCount ?? snap.turn, 1));
    const sp = Math.round(num(snap.sp ?? snap.skillPoints, 3));
    const maxSp = Math.max(1, Math.round(num(snap.maxSp ?? snap.maxSkillPoints ?? snap.spMax, 5)));
    const outcome = snap.phase === "win" || snap.phase === "lose" ? snap.phase : "ongoing";

    setText(turnChip, `LƯỢT ${turnCount}`);
    setText(phaseChip, outcome === "win" ? "THẮNG" : outcome === "lose" ? "THUA" : "CHỌN LỆNH");
    setText(spChip, `SP ${sp}/${maxSp}`);
    setText(fpsChip, `${Math.round(num(fps, 60))}FPS`);

    const queue = Array.isArray(snap.order) ? snap.order : [];
    const queueSig = queue.join(",");
    if (queueStrip.dataset.sig !== queueSig) {
      queueStrip.dataset.sig = queueSig;
      queueStrip.replaceChildren(...queue.map((id) => el("span", `q-chip q-${id}`, formatQueueTag(id))));
    }

    setText(bossName, boss.name);
    const weakSig = boss.weaknesses.join(",");
    if (bossWeakRow.dataset.sig !== weakSig) {
      bossWeakRow.dataset.sig = weakSig;
      if (boss.weaknesses.length > 0) {
        bossWeakRow.replaceChildren(
          el("span", "weak-label", "YẾU:"),
          ...boss.weaknesses.map((code) =>
            el("span", `weak-pill weak-${code}`, elementLabels[code] || code)
          )
        );
      } else {
        bossWeakRow.replaceChildren();
      }
    }

    setWidth(bossHpFill, (boss.hp / boss.maxHp) * 100);
    setText(bossHpText, `HP ${boss.hp}/${boss.maxHp}`);
    setWidth(bossArmorFill, (boss.toughness / boss.maxToughness) * 100);
    setText(
      bossArmorText,
      boss.isBroken
        ? `VỠ GIÁP (${boss.breakTurns} lượt)`
        : `GIÁP ${boss.toughness}/${boss.maxToughness}`
    );

    const showBossTag = boss.telegraph || boss.isBroken;
    bossTag.classList.toggle("hidden", !showBossTag);
    bossTag.classList.toggle("badge-broken", boss.isBroken);
    if (boss.isBroken) {
      setText(bossTag, "VỠ GIÁP");
    } else if (boss.telegraph) {
      setText(bossTag, boss.telegraphName ? `NGUY: ${boss.telegraphName}` : "NGUY!");
    }

    const bossSkip = new Set();
    if (boss.isBroken) bossSkip.add("broken");
    if (boss.telegraph) bossSkip.add("charged");
    renderStatusRow(bossStatusRow, boss.statuses, bossSkip);

    setText(mainName, main.name);
    setWidth(mainHpFill, (main.hp / main.maxHp) * 100);
    setText(mainHpText, `HP ${main.hp}/${main.maxHp}`);
    mainShieldTag.classList.toggle("hidden", main.shield <= 0);
    if (main.shield > 0) {
      const shTurns = main.statuses.find((s) => s.id === "shield")?.turns ?? 0;
      setText(mainShieldTag, shTurns > 0 ? `KHIÊN ${main.shield} (${shTurns}L)` : `KHIÊN ${main.shield}`);
    }

    setWidth(mainEpFill, (main.energy / main.maxEnergy) * 100);
    setText(mainEpText, `NỘ ${main.energy}/${main.maxEnergy}`);
    renderStatusRow(mainStatusRow, main.statuses, new Set(["shield"]));

    const supportMap = Object.fromEntries(
      (Array.isArray(snap.supports) ? snap.supports : []).map((s) => [s.id, s])
    );
    for (const spItem of supports) {
      const slot = spButtons.get(spItem.id);
      const state = supportMap[spItem.id] || {};
      if (!slot) continue;
      const charge = Math.round(Math.min(100, Math.max(0, num(state.charge, 0))));
      const queued = num(state.queuePos, 0) > 0;
      const ready = Boolean(state.ready ?? charge >= 100);
      setWidth(slot.fill, charge);
      setText(slot.meter, queued ? `#${Math.round(num(state.queuePos, 1))}` : `${charge}%`);
      slot.btn.disabled = !ready || outcome !== "ongoing";
      slot.btn.classList.toggle("is-ready", ready);
      slot.btn.classList.toggle("is-queued", queued);
    }

    const busy = outcome !== "ongoing";
    basicBtn.disabled = busy;
    skillBtn.disabled = busy || sp < 1;
    ultBtn.disabled = busy || main.energy < main.maxEnergy;

    if (snap.banner && !busy) {
      setText(banner, String(snap.banner));
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }

    endOverlay.classList.toggle("hidden", !busy);
    if (busy) {
      const isWin = outcome === "win";
      endCard.classList.toggle("is-lose", !isWin);
      setText(endTitle, isWin ? "CHIẾN THẮNG!" : "THẤT BẠI");
      setText(
        endMeta,
        stageLabel
          ? `${stageLabel} · ${boss.name} · ${turnCount} lượt`
          : `Kết thúc sau ${turnCount} lượt`
      );
      if (records) {
        setText(
          endRecord,
          `Thắng ${records.wins} · Thua ${records.losses} · Nhanh nhất ${records.bestTurns || "-"} lượt`
        );
      } else {
        setText(endRecord, "");
      }
    }

    if (stageOpen && typeof getStageInfo === "function") {
      const infos = [];
      const sigParts = [];
      for (const st of stages) {
        const info = getStageInfo(st);
        infos.push({ st, info });
        sigParts.push(
          `${st.id}:${info.active ? 1 : 0}:${info.unlocked ? 1 : 0}:${info.wins}:${info.losses}:${info.bestTurns}`
        );
      }
      const sig = sigParts.join("|");
      if (sig !== lastStageSig) {
        lastStageSig = sig;
        for (const { st, info } of infos) {
          const ref = stageButtons.get(st.id);
          if (!ref) continue;
          ref.btn.disabled = !info.unlocked;
          ref.btn.classList.toggle("is-active", Boolean(info.active));
          ref.btn.classList.toggle("is-locked", !info.unlocked);
          if (!info.unlocked) {
            setText(ref.badge, "KHÓA");
            const reqLabel = stages.find((x) => x.id === st.unlockAfter)?.label || st.unlockAfter;
            setText(ref.recLine, `Thắng ${reqLabel} để mở khóa`);
          } else {
            setText(ref.badge, info.active ? "ĐANG CHỌN" : info.wins > 0 ? "ĐÃ THẮNG" : "MỞ");
            setText(
              ref.recLine,
              `Thắng ${info.wins} · Thua ${info.losses} · Nhanh nhất ${info.bestTurns || "-"} lượt`
            );
          }
        }
      }
    }

    if (logOpen) {
      const sig = logs.join("|");
      if (sig !== lastLogSig) {
        lastLogSig = sig;
        logList.replaceChildren(...logs.map((line) => el("div", "log-line", line)));
      }
    }
  }

  return Object.freeze({
    elements: {
      basicBtn,
      skillBtn,
      ultBtn,
      spButtons: Object.fromEntries(spButtons),
      resetBtn,
      replayBtn,
      endStageBtn,
      stageBtn,
      closeStageBtn,
      stageOverlay,
      stageButtons: Object.fromEntries(
        Array.from(stageButtons.entries()).map(([id, ref]) => [id, ref.btn])
      ),
      logBtn,
      closeLogBtn,
      soundBtn,
      resetSaveBtn,
    },
    armResetConfirm,
    armResetSaveConfirm,
    pushFloat,
    clearFloats,
    setLogOpen,
    toggleLog,
    setStageOpen,
    toggleStage,
    isStageOpen,
    render,
  });
      
  
