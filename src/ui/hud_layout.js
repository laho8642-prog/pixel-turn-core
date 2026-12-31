function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function num(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function pickUnit(snap, key) {
  const u = snap?.[key] || snap?.units?.[key] || snap?.combatants?.[key] || {};
  const hp = num(u.hp ?? u.curHp ?? u.currentHp, 0);
  const maxHp = Math.max(1, num(u.maxHp ?? u.hpMax, 100));
  const shield = num(u.shield ?? u.barrier ?? u.guard, 0);
  const energy = num(u.energy ?? u.ep ?? u.ult ?? u.np, 0);
  const maxEnergy = Math.max(1, num(u.maxEnergy ?? u.epMax ?? u.maxUlt, 100));
  const toughness = num(u.toughness ?? u.armor ?? u.stance, 0);
  const maxToughness = Math.max(1, num(u.maxToughness ?? u.armorMax ?? u.maxStance, 120));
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
    breakTurns: num(u.breakTurns, 0),
    telegraph: Boolean(u.telegraph ?? u.charging ?? u.danger),
    statuses: Array.isArray(u.statuses) ? u.statuses : [],
  };
}

const VI = { TRAN: "TRẬN", MOI: "MỚI", LUOT: "LƯỢT", CHON: "CHỌN", CHIEU: "CHIÊU", CHIEN: "CHIẾN", KY: "KỸ", DANH: "ĐÁNH", HOI: "HỒI", GIAP: "GIÁP", VO: "VỠ", NE: "NÉ", DON: "ĐÒN", NAP: "NẠP", HUT: "HỤT", MU: "MÙ", THANG: "THẮNG", NO: "NỘ", KHIEN: "KHIÊN", SHIELD: "KHIÊN TRẬN", HEAL: "LƯU QUANG", BLIND: "LÔI MÙ" };
const ST = { blind: "MÙ", atk_up: "TĂNG CÔNG", spd_up: "TĂNG TỐC", shield: "KHIÊN", charged: "TỤ LỰC" };

function formatQueueTag(id) {
  if (id === "main" || id === "player") return "TA";
  if (id === "boss" || id === "enemy") return "ĐỊCH";
  return String(id || "").toUpperCase();
}

export function createHudLayout(root, { buildTag, supports }) {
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
  let resetConfirmTimer = 0;

  function setLogOpen(next) {
    logOpen = Boolean(next);
    logDrawer.classList.toggle("hidden", !logOpen);
  }

  function toggleLog() {
    setLogOpen(!logOpen);
  }

  function armResetConfirm() {
    if (resetConfirmTimer > 0) {
      resetConfirmTimer = 0;
      resetBtn.textContent = "ĐẶT LẠI";
      resetBtn.classList.remove("btn-confirm");
      return true;
    }
    resetConfirmTimer = 3.0;
    resetBtn.textContent = "XÁC NHẬN?";
    resetBtn.classList.add("btn-confirm");
    return false;
  }

  function render(snap = {}, { fps = 0, logs = [] } = {}) {
    if (resetConfirmTimer > 0) {
      resetConfirmTimer = Math.max(0, resetConfirmTimer - 1 / 60);
      if (resetConfirmTimer === 0) {
        resetBtn.textContent = "ĐẶT LẠI";
        resetBtn.classList.remove("btn-confirm");
      }
    }

    const boss = pickUnit(snap, "boss");
    const main = pickUnit(snap, "main");
    const turnCount = num(snap.turnCount ?? snap.turn, 1);
    const sp = num(snap.sp ?? snap.skillPoints, 3);
    const maxSp = Math.max(1, num(snap.maxSp ?? snap.spMax, 5));
    const outcome = snap.phase === "win" || snap.phase === "lose" ? snap.phase : "ongoing";

    turnChip.textContent = `LƯỢT ${turnCount}`;
    phaseChip.textContent = outcome === "win" ? "THẮNG" : outcome === "lose" ? "THUA" : "CHỌN LỆNH";
    spChip.textContent = `SP ${sp}/${maxSp}`;
    fpsChip.textContent = `${num(fps, 60)}FPS`;

    const queue = snap.order || [];
    const sig = queue.join();
    if (queueStrip.dataset.sig !== sig) {
      queueStrip.dataset.sig = sig;
      queueStrip.replaceChildren(...queue.map((id) => el("span", `q-chip q-${id}`, formatQueueTag(id))));
    }

    bossName.textContent = boss.name;
    bossHpFill.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
    bossHpText.textContent = `HP ${boss.hp}/${boss.maxHp}`;
    bossArmorFill.style.width = `${Math.max(0, Math.min(100, (boss.toughness / boss.maxToughness) * 100))}%`;
    bossArmorText.textContent = boss.isBroken
      ? `VỠ GIÁP (${boss.breakTurns} lượt)`
      : `GIÁP ${boss.toughness}/${boss.maxToughness}`;

    bossTag.classList.toggle("hidden", !boss.telegraph && !boss.isBroken);
    bossTag.textContent = boss.isBroken ? "VỠ GIÁP" : "NGUY!";

    bossStatusRow.innerHTML = "";
    for (const st of boss.statuses) {
      const label = ST[st] || st;
      const turns = typeof st === "object" && st !== null ? num(st.turns, 0) : 0;
      bossStatusRow.appendChild(el("span", "st-pill", turns > 0 ? `${label} ${turns}` : label));
    }

    mainName.textContent = main.name;
    mainHpFill.style.width = `${Math.max(0, Math.min(100, (main.hp / main.maxHp) * 100))}%`;
    mainHpText.textContent = `HP ${main.hp}/${main.maxHp}`;
    mainShieldTag.classList.toggle("hidden", main.shield <= 0);
    mainShieldTag.textContent = `KHIÊN ${main.shield}`;

    mainEpFill.style.width = `${Math.max(0, Math.min(100, (main.energy / main.maxEnergy) * 100))}%`;
    mainEpText.textContent = `NỘ ${main.energy}/${main.maxEnergy}`;

    const supportMap = Object.fromEntries((snap.supports || []).map((s) => [s.id, s]));
    for (const spItem of supports) {
      const slot = spButtons.get(spItem.id);
      const state = supportMap[spItem.id] || {};
      if (!slot) continue;
      const charge = num(state.charge, 0);
      const queued = num(state.queuePos, 0) > 0;
      const ready = Boolean(state.ready ?? charge >= 100);
      slot.fill.style.width = `${Math.min(100, Math.max(0, charge))}%`;
      slot.meter.textContent = queued ? `#${num(state.queuePos, 1)}` : `${charge}%`;
      slot.btn.disabled = !ready || outcome !== "ongoing";
      slot.btn.classList.toggle("is-ready", ready);
      slot.btn.classList.toggle("is-queued", queued);
    }

    const busy = outcome !== "ongoing";
    basicBtn.disabled = busy;
    skillBtn.disabled = busy || sp < 1;
    ultBtn.disabled = busy || main.energy < main.maxEnergy;

    if (snap.banner) {
      banner.textContent = String(snap.banner).replace(/[A-Z]+/g, (w) => VI[w] || w);
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }

    if (logOpen) {
      const sig = logs.join("|");
      if (sig !== lastLogSig) {
        lastLogSig = sig;
        logList.innerHTML = "";
        for (const line of logs) {
          logList.appendChild(el("div", "log-line", line));
        }
      }
    }
  }

  return Object.freeze({
    elements: { basicBtn, skillBtn, ultBtn, spButtons: Object.fromEntries(spButtons), resetBtn, logBtn, closeLogBtn, soundBtn },
    armResetConfirm,
    setLogOpen,
    toggleLog,
    render,
  });
}
