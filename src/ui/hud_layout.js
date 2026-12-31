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

function normalizeStatus(st) {
  if (typeof st === "string") return { id: st, turns: 0 };
  if (st && typeof st === "object") {
    const id = String(st.id ?? st.key ?? st.type ?? st.name ?? "unknown");
    const turns = num(st.turns ?? st.duration ?? st.remaining, 0);
    return { id, turns };
  }
  return { id: String(st ?? ""), turns: 0 };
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
    console.warn(`[HUD] Thiếu trường hp/maxHp kiểu số ở "${key}". Các trường hiện có:`, Object.keys(u));
  }

  const hp = Math.round(num(rawHp, 0));
  const maxHp = Math.max(1, Math.round(num(rawMaxHp, 100)));
  const shield = Math.round(num(u.shield ?? u.barrier ?? u.guard, 0));
  const energy = Math.round(num(u.energy ?? u.ep ?? u.ult ?? u.np, 0));
  const maxEnergy = Math.max(1, Math.round(num(u.maxEnergy ?? u.epMax ?? u.maxUlt, 100)));
  const toughness = Math.round(num(u.toughness ?? u.armor ?? u.stance, 0));
  const maxToughness = Math.max(1, Math.round(num(u.maxToughness ?? u.armorMax ?? u.maxStance, 120)));

  return {
    name: u.name || (key === "boss" ? "Hộ Pháp Thiết" : "Chiến Binh Hỏa"),
    hp,
    maxHp,
    shield,
    energy,
    maxEnergy,
    toughness,
    maxToughness,
    isBroken: Boolean(u.isBroken ?? u.broken),
    breakTurns: Math.round(num(u.breakTurns, 0)),
    telegraph: Boolean(u.telegraph ?? u.charging ?? u.danger),
    statuses: Array.isArray(u.statuses) ? u.statuses.map(normalizeStatus) : [],
  };
}

const VI = {
  TRAN: "TRẬN",
  MOI: "MỚI",
  LUOT: "LƯỢT",
  CHON: "CHỌN",
  CHIEU: "CHIÊU",
  CHIEN: "CHIẾN",
  KY: "KỸ",
  DANH: "ĐÁNH",
  HOI: "HỒI",
  GIAP: "GIÁP",
  VO: "VỠ",
  NE: "NÉ",
  DON: "ĐÒN",
  NAP: "NẠP",
  HUT: "HỤT",
  MU: "MÙ",
  THANG: "THẮNG",
  NO: "NỘ",
  KHIEN: "KHIÊN",
  SHIELD: "KHIÊN TRẬN",
  HEAL: "LƯU QUANG",
  BLIND: "LÔI MÙ",
};

const ST = {
  blind: "MÙ",
  atk_up: "TĂNG CÔNG",
  spd_up: "TĂNG TỐC",
  shield: "KHIÊN",
  charged: "TỤ LỰC",
};

function formatQueueTag(id) {
  if (id === "main" || id === "player") return "TA";
  if (id === "boss" || id === "enemy") return "ĐỊCH";
  return String(id || "").toUpperCase();
}

export function createHudLayout(root, { buildTag, supports = [] }) {
  root.innerHTML = "";

  const topBar = el("div", "hud-top");
  const statusGroup = el("div", "hud-status-group");
  const turnChip = el("span", "chip", "LƯỢT 1");
  const phaseChip = el("span", "chip chip-phase", "CHỌN LỆNH");
  const spChip = el("span", "chip chip-sp", "SP 3/5");
  statusGroup.append(turnChip, phaseChip, spChip);

  const actionGroup = el("div", "hud-action-group");
  const logBtn = el("button", "btn btn-ghost", "NHẬT KÝ");
  const resetBtn = el("button", "btn btn-ghost btn-danger", "ĐẶT LẠI");
  const soundBtn = el("button", "btn btn-ghost", "ÂM BẬT");
  const fpsChip = el("span", "chip chip-fps", "60FPS");
  actionGroup.append(logBtn, resetBtn, soundBtn, fpsChip);
  topBar.append(statusGroup, actionGroup);

  const queueStrip = el("div", "hud-queue");

  const bossPanel = el("div", "unit-card boss-card");
  const bossHeader = el("div", "unit-head");
  const bossName = el("span", "unit-name", "Hộ Pháp Thiết");
  const bossTag = el("span", "badge", "NGUY!");
  bossHeader.append(bossName, bossTag);
  const bossHpBar = el("div", "bar hp-bar");
  const bossHpFill = el("div", "bar-fill");
  bossHpBar.appendChild(bossHpFill);
  const bossHpText = el("div", "bar-text");
  const bossArmorBar = el("div", "bar armor-bar");
  const bossArmorFill = el("div", "bar-fill");
  bossArmorBar.appendChild(bossArmorFill);
  const bossArmorText = el("div", "bar-text");
  const bossStatusRow = el("div", "status-row");
  bossPanel.append(bossHeader, bossHpBar, bossHpText, bossArmorBar, bossArmorText, bossStatusRow);

  const banner = el("div", "battle-banner hidden");

  const mainPanel = el("div", "unit-card main-card");
  const mainHeader = el("div", "unit-head");
  const mainName = el("span", "unit-name", "Chiến Binh Hỏa");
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
  mainPanel.append(mainHeader, mainHpBar, mainHpText, mainEpBar, mainEpText);

  const spDock = el("div", "sp-dock");
  const spButtons = new Map();
  for (const sp of supports) {
    const btn = el("button", "sp-btn");
    const title = el("span", "sp-name", `${spButtons.size + 1}. ${sp.name}`);
    const meter = el("span", "sp-meter", "0%");
    const fill = el("span", "sp-fill");
    btn.append(fill, title, meter);
    spDock.appendChild(btn);
    spButtons.set(sp.id, { btn, meter, fill });
  }

  const cmdDock = el("div", "cmd-dock");
  const basicBtn = el("button", "cmd-btn", "ĐÁNH THƯỜNG");
  const skillBtn = el("button", "cmd-btn cmd-skill", "KỸ NĂNG (-1 SP)");
  const ultBtn = el("button", "cmd-btn cmd-ult", "TUYỆT KỸ (NỘ)");
  cmdDock.append(basicBtn, skillBtn, ultBtn);

  const logDrawer = el("aside", "log-drawer hidden");
  const logHead = el("div", "log-head");
  const logTitle = el("span", "", `Nhật ký (${buildTag})`);
  const closeLogBtn = el("button", "btn btn-ghost", "ĐÓNG");
  logHead.append(logTitle, closeLogBtn);
  const logList = el("div", "log-list");
  logDrawer.append(logHead, logList);

  const rotateHint = el("div", "rotate-hint", "Xoay ngang màn hình để có góc nhìn rộng nhất.");
  root.append(topBar, queueStrip, bossPanel, banner, mainPanel, spDock, cmdDock, logDrawer, rotateHint);

  let logOpen = false;
  let lastLogSig = "";
  let resetConfirmDeadline = 0;

  function setLogOpen(next) {
    logOpen = Boolean(next);
    logDrawer.classList.toggle("hidden", !logOpen);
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

  function render(snap = {}, { fps = 0, logs = [] } = {}) {
    if (resetConfirmDeadline > 0 && performance.now() >= resetConfirmDeadline) {
      resetConfirmDeadline = 0;
      setText(resetBtn, "ĐẶT LẠI");
      resetBtn.classList.remove("btn-confirm");
    }

    const boss = pickUnit(snap, "boss");
    const main = pickUnit(snap, "main");
    const turnCount = Math.round(num(snap.turnCount ?? snap.turn, 1));
    const sp = Math.round(num(snap.sp ?? snap.skillPoints, 3));
    const maxSp = Math.max(1, Math.round(num(snap.maxSp ?? snap.spMax, 5)));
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
    setWidth(bossHpFill, (boss.hp / boss.maxHp) * 100);
    setText(bossHpText, `HP ${boss.hp}/${boss.maxHp}`);
    setWidth(bossArmorFill, (boss.toughness / boss.maxToughness) * 100);
    setText(
      bossArmorText,
      boss.isBroken
        ? `VỠ GIÁP (${boss.breakTurns} lượt)`
        : `GIÁP ${boss.toughness}/${boss.maxToughness}`
    );

    bossTag.classList.toggle("hidden", !boss.telegraph && !boss.isBroken);
    setText(bossTag, boss.isBroken ? "VỠ GIÁP" : "NGUY!");

    const statusSig = boss.statuses.map((s) => `${s.id}:${s.turns}`).join("|");
    if (bossStatusRow.dataset.sig !== statusSig) {
      bossStatusRow.dataset.sig = statusSig;
      bossStatusRow.replaceChildren(
        ...boss.statuses.map((s) => {
          const label = ST[s.id] || s.id;
          return el("span", "st-pill", s.turns > 0 ? `${label} ${s.turns}` : label);
        })
      );
    }

    setText(mainName, main.name);
    setWidth(mainHpFill, (main.hp / main.maxHp) * 100);
    setText(mainHpText, `HP ${main.hp}/${main.maxHp}`);
    mainShieldTag.classList.toggle("hidden", main.shield <= 0);
    setText(mainShieldTag, `KHIÊN ${main.shield}`);

    setWidth(mainEpFill, (main.energy / main.maxEnergy) * 100);
    setText(mainEpText, `NỘ ${main.energy}/${main.maxEnergy}`);

    const supportMap = Object.fromEntries((Array.isArray(snap.supports) ? snap.supports : []).map((s) => [s.id, s]));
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

    if (snap.banner) {
      setText(banner, String(snap.banner).replace(/\b[A-Z]+\b/g, (w) => VI[w] || w));
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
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
      logBtn,
      closeLogBtn,
      soundBtn,
    },
    armResetConfirm,
    setLogOpen,
    toggleLog,
    render,
  });
}
