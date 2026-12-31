function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatQueueTag(id) {
  if (id === "main") return "TA";
  if (id === "boss") return "ĐỊCH";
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
  const devErrBtn = el("button", "btn btn-ghost", "LỖI");
  const fpsChip = el("span", "chip chip-fps", "60FPS");
  actionGroup.append(logBtn, resetBtn, devErrBtn, fpsChip);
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
    const title = el("span", "sp-name", sp.name);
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

  function render(snap, { fps, logs }) {
    if (resetConfirmTimer > 0) {
      resetConfirmTimer = Math.max(0, resetConfirmTimer - 1 / 60);
      if (resetConfirmTimer === 0) {
        resetBtn.textContent = "ĐẶT LẠI";
        resetBtn.classList.remove("btn-confirm");
      }
    }

    turnChip.textContent = `LƯỢT ${snap.turnCount}`;
    phaseChip.textContent = snap.outcome === "win" ? "THẮNG" : snap.outcome === "lose" ? "THUA" : "CHỌN LỆNH";
    spChip.textContent = `SP ${snap.sp}/${snap.maxSp}`;
    fpsChip.textContent = `${fps}FPS`;

    queueStrip.innerHTML = "";
    const queueItems = Array.isArray(snap.queue) ? snap.queue : [];
for (const item of queueItems.slice(0, 6)) {
      const chip = el("span", `q-chip q-${item.id}`, `${formatQueueTag(item.id)} ${item.av}`);
      queueStrip.appendChild(chip);
    }

    bossHpFill.style.width = `${Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100)}%`;
    bossHpText.textContent = `HP ${snap.boss.hp}/${snap.boss.maxHp}`;
    bossArmorFill.style.width = `${Math.max(0, (snap.boss.toughness / snap.boss.maxToughness) * 100)}%`;
    bossArmorText.textContent = snap.boss.isBroken
      ? `VỠ GIÁP (${snap.boss.breakTurns} lượt)`
      : `GIÁP ${snap.boss.toughness}/${snap.boss.maxToughness}`;

    bossTag.classList.toggle("hidden", !snap.boss.telegraph && !snap.boss.isBroken);
    bossTag.textContent = snap.boss.isBroken ? "VỠ GIÁP" : "NGUY!";

    bossStatusRow.innerHTML = "";
    for (const st of snap.boss.statuses || []) {
      bossStatusRow.appendChild(el("span", "st-pill", `${st.label || st.id} ${st.turns}`));
    }

    mainHpFill.style.width = `${Math.max(0, (snap.main.hp / snap.main.maxHp) * 100)}%`;
    mainHpText.textContent = `HP ${snap.main.hp}/${snap.main.maxHp}`;
    mainShieldTag.classList.toggle("hidden", snap.main.shield <= 0);
    mainShieldTag.textContent = `KHIÊN ${snap.main.shield}`;

    mainEpFill.style.width = `${Math.max(0, (snap.main.energy / snap.main.maxEnergy) * 100)}%`;
    mainEpText.textContent = `NỘ ${snap.main.energy}/${snap.main.maxEnergy}`;

    for (const sp of supports) {
      const slot = spButtons.get(sp.id);
      const state = snap.supports[sp.id];
      if (!slot || !state) continue;
      slot.fill.style.width = `${Math.min(100, state.charge)}%`;
      slot.meter.textContent = state.queued ? `#${state.queuePos}` : `${state.charge}%`;
      slot.btn.disabled = !state.ready || snap.outcome !== "ongoing";
      slot.btn.classList.toggle("is-ready", state.ready);
      slot.btn.classList.toggle("is-queued", state.queued);
    }

    const busy = snap.outcome !== "ongoing";
    basicBtn.disabled = busy;
    skillBtn.disabled = busy || snap.sp < 1;
    ultBtn.disabled = busy || snap.main.energy < snap.main.maxEnergy;

    if (snap.banner) {
      const vnBanner = snap.banner
        .replace("NEW BATTLE", "TRẬN MỚI")
        .replace("TURN", "LƯỢT");
      banner.textContent = vnBanner;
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
    elements: { basicBtn, skillBtn, ultBtn, spButtons, resetBtn, logBtn, closeLogBtn, devErrBtn },
    armResetConfirm,
    setLogOpen,
    toggleLog,
    render,
  });
}
