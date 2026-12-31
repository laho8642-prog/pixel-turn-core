import { PHASE } from "../battle/battle_engine.js";
import { ELEMENT_LABELS, SKILLS } from "../data/skills.js";
import { STATUSES } from "../data/statuses.js";

function makeEl(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export function createHudLayout(root, { buildTag = "", supports = [] } = {}) {
  root.replaceChildren();

  const topBar = makeEl("div", "hud-top");
  const topLeft = makeEl("div", "hud-top-left");
  const orderRail = makeEl("div", "order-rail");
  const orderChips = [];
  for (let i = 0; i < 5; i += 1) {
    const chip = makeEl("span", "order-chip");
    orderChips.push(chip);
    orderRail.appendChild(chip);
  }
  const metaLine = makeEl("div", "meta-line");
  const buildEl = makeEl("span", "build-tag", buildTag ? `BUILD ${buildTag}` : "DEV");
  const turnEl = makeEl("span", "", "Lượt 1");
  const fpsEl = makeEl("span", "", "FPS --");
  metaLine.append(buildEl, turnEl, fpsEl);
  topLeft.append(orderRail, metaLine);

  const topRight = makeEl("div", "hud-top-right");
  const bossCard = makeEl("div", "boss-card");
  const bossHead = makeEl("div", "boss-head");
  const bossNameEl = makeEl("span", "boss-name");
  const bossHpText = makeEl("span", "boss-hp-text");
  bossHead.append(bossNameEl, bossHpText);
  const bossHpTrack = makeEl("div", "bar-track");
  const bossHpFill = makeEl("div", "bar-fill boss-hp");
  bossHpTrack.appendChild(bossHpFill);

  const bossSub = makeEl("div", "boss-sub");
  const breakBars = makeEl("div", "break-bars");
  const weakEl = makeEl("span", "weak-label");
  bossSub.append(breakBars, weakEl);
  const bossPills = makeEl("div", "pill-row");
  bossCard.append(bossHead, bossHpTrack, bossSub, bossPills);

  const utilCol = makeEl("div", "util-col");
  const logBtn = makeEl("button", "util-btn", "LOG");
  logBtn.type = "button";
  const resetBtn = makeEl("button", "util-btn", "RESET");
  resetBtn.type = "button";
  utilCol.append(logBtn, resetBtn);
  topRight.append(bossCard, utilCol);
  topBar.append(topLeft, topRight);

  const bannerEl = makeEl("div", "hud-banner");

  const bottomBar = makeEl("div", "hud-bottom");
  const spGroup = makeEl("div", "sp-group");
  spGroup.appendChild(makeEl("div", "group-caption", "HỖ TRỢ (SP)"));
  const spRow = makeEl("div", "sp-row");
  const spButtons = {};
  for (const sp of supports) {
    const btn = makeEl("button", "sp-card");
    btn.type = "button";
    btn.style.setProperty("--accent", sp.color);
    const badge = makeEl("span", "queue-badge");
    const nameEl = makeEl("span", "sp-name", sp.name);
    const roleEl = makeEl("span", "sp-role", sp.roleLabel);
    const track = makeEl("div", "sp-charge-track");
    const fill = makeEl("div", "sp-charge-fill");
    track.appendChild(fill);
    const pctEl = makeEl("span", "sp-pct", "0%");
    btn.append(badge, nameEl, roleEl, track, pctEl);
    spRow.appendChild(btn);
    spButtons[sp.id] = { btn, badge, fill, pctEl };
  }
  spGroup.appendChild(spRow);

  const mainHud = makeEl("div", "main-hud");
  const mainRow = makeEl("div", "main-hud-row");
  const mainNameEl = makeEl("span", "main-name");
  const mainHpText = makeEl("span", "main-hp-text");
  mainRow.append(mainNameEl, mainHpText);
  const mainHpTrack = makeEl("div", "bar-track");
  const mainHpFill = makeEl("div", "bar-fill main-hp");
  const mainShieldFill = makeEl("div", "bar-fill main-shield");
  mainHpTrack.append(mainHpFill, mainShieldFill);
  const energyRow = makeEl("div", "main-energy-row");
  const energyLabel = makeEl("span", "", "Nộ 0%");
  const energyTrack = makeEl("div", "bar-track");
  energyTrack.style.height = "5px";
  const energyFill = makeEl("div", "bar-fill main-energy");
  energyTrack.appendChild(energyFill);
  energyRow.append(energyLabel, energyTrack);
  const mainPills = makeEl("div", "pill-row");
  mainHud.append(mainRow, mainHpTrack, energyRow, mainPills);

  const actionsGroup = makeEl("div", "actions-group");
  const spPointsBox = makeEl("div", "skill-points-box");
  const spPipLabel = makeEl("span", "sp-pip-label", "Điểm CK 0/5");
  const spPipsWrap = makeEl("div", "sp-pips");
  const spDiamonds = [];
  for (let i = 0; i < 5; i += 1) {
    const d = makeEl("span", "sp-diamond");
    spDiamonds.push(d);
    spPipsWrap.appendChild(d);
  }
  spPointsBox.append(spPipLabel, spPipsWrap);

  const basicBtn = makeEl("button", "act-btn btn-basic");
  basicBtn.type = "button";
  basicBtn.append(makeEl("span", "act-title", "Đánh thường"), makeEl("span", "act-sub", "+1 CK · +22 Nộ"));

  const skillBtn = makeEl("button", "act-btn btn-skill");
  skillBtn.type = "button";
  skillBtn.append(makeEl("span", "act-title", "Chiến kỹ"), makeEl("span", "act-sub", "-1 CK · 2 Phá"));

  const ultBtn = makeEl("button", "act-btn btn-ult");
  ultBtn.type = "button";
  const ultBadge = makeEl("span", "queue-badge");
  const ultSub = makeEl("span", "act-sub", "0%");
  ultBtn.append(ultBadge, makeEl("span", "act-title", "NỘ"), ultSub);

  actionsGroup.append(spPointsBox, ultBtn, basicBtn, skillBtn);
  bottomBar.append(spGroup, mainHud, actionsGroup);

  const logDrawer = makeEl("aside", "log-drawer");
  const logHead = makeEl("div", "log-head");
  logHead.appendChild(makeEl("span", "", "Nhật ký trận đấu"));
  const closeLogBtn = makeEl("button", "util-btn", "Đóng");
  closeLogBtn.type = "button";
  logHead.appendChild(closeLogBtn);
  const logList = makeEl("div", "log-list");
  const logFooter = makeEl("div", "log-footer");
  const devErrorBtn = makeEl("button", "dev-err-btn", "Test báo lỗi");
  devErrorBtn.type = "button";
  logFooter.appendChild(devErrorBtn);
  logDrawer.append(logHead, logList, logFooter);

  const endOverlay = makeEl("div", "end-overlay");
  const endCard = makeEl("div", "end-card");
  const endTitle = makeEl("div", "end-title");
  const endSub = makeEl("div", "end-sub");
  const replayBtn = makeEl("button", "end-btn", "ĐÁNH LẠI");
  replayBtn.type = "button";
  endCard.append(endTitle, endSub, replayBtn);
  endOverlay.appendChild(endCard);

  root.append(topBar, bannerEl, bottomBar, logDrawer, endOverlay);

  // Bộ nhớ cache tránh ghi đè DOM lặp lại mỗi khung hình
  const mem = new WeakMap();
  const cache = { bossPillKey: "", mainPillKey: "", breakMax: 0, logKey: "", logOpen: false, endedKey: "" };
  let breakPips = [];

  function setText(el, val) {
    let st = mem.get(el);
    if (!st) { st = {}; mem.set(el, st); }
    if (st.t !== val) { st.t = val; el.textContent = val; }
  }

  function setWidth(el, pct) {
    const val = `${Math.round(pct * 10) / 10}%`;
    let st = mem.get(el);
    if (!st) { st = {}; mem.set(el, st); }
    if (st.w !== val) { st.w = val; el.style.width = val; }
  }

  function setClass(el, cls) {
    let st = mem.get(el);
    if (!st) { st = {}; mem.set(el, st); }
    if (st.c !== cls) { st.c = cls; el.className = cls; }
  }

  function toggleClass(el, cls, on) {
    let st = mem.get(el);
    if (!st) { st = {}; mem.set(el, st); }
    const k = `b_${cls}`;
    if (st[k] !== on) { st[k] = on; el.classList.toggle(cls, on); }
  }

  function syncBreakPips(toughness, maxToughness) {
    if (cache.breakMax !== maxToughness) {
      cache.breakMax = maxToughness;
      breakBars.replaceChildren();
      breakPips = [];
      for (let i = 0; i < maxToughness; i += 1) {
        const pip = makeEl("span", "break-pip");
        breakPips.push(pip);
        breakBars.appendChild(pip);
      }
    }
    breakPips.forEach((pip, i) => toggleClass(pip, "is-on", i < toughness));
  }

  function syncPills(container, keyName, statusIds, telegraphId) {
    const key = `${telegraphId || ""}|${statusIds.join(",")}`;
    if (cache[keyName] === key) return;
    cache[keyName] = key;
    container.replaceChildren();

    if (telegraphId) {
      const skName = SKILLS[telegraphId]?.name || "Trọng kích";
      container.appendChild(makeEl("span", "danger-pill", `NGUY! ${skName}`));
    }
    for (const id of statusIds) {
      if (telegraphId && id === "charged") continue;
      const def = STATUSES[id];
      const pill = makeEl("span", "status-pill", def ? def.shortTag : id);
      pill.style.background = def ? def.color : "#cbd5e1";
      container.appendChild(pill);
    }
  }

  function setLogOpen(open) {
    cache.logOpen = Boolean(open);
    toggleClass(logDrawer, "is-open", cache.logOpen);
    toggleClass(logBtn, "is-active", cache.logOpen);
  }

  function render(snap, { fps = 0, logs = [] } = {}) {
    const isMyTurn = snap.phase === PHASE.PLAYER_TURN;
    const ended = snap.phase === PHASE.WIN || snap.phase === PHASE.LOSE;

    setText(turnEl, `Lượt ${snap.turnCount}`);
    setText(fpsEl, `FPS ${fps}`);
    snap.order.forEach((side, i) => {
      const chip = orderChips[i];
      if (!chip) return;
      const isMain = side === "main";
      setText(chip, isMain ? "M" : "B");
      setClass(chip, `order-chip ${isMain ? "is-main" : "is-boss"}${i === 0 ? " is-next" : ""}`);
    });

    setText(bossNameEl, snap.boss.name);
    setText(bossHpText, `${snap.boss.hp}/${snap.boss.maxHp}`);
    setWidth(bossHpFill, (snap.boss.hp / snap.boss.maxHp) * 100);
    syncBreakPips(snap.boss.toughness, snap.boss.maxToughness);
    setText(weakEl, `Yếu: ${snap.boss.weaknesses.map((e) => ELEMENT_LABELS[e] || e).join("/")}`);
    syncPills(bossPills, "bossPillKey", snap.boss.statuses, snap.boss.telegraph);

    setText(bannerEl, snap.banner);

    setText(mainNameEl, snap.main.name);
    setText(
      mainHpText,
      snap.main.shield > 0
        ? `${snap.main.hp}/${snap.main.maxHp} (+${snap.main.shield})`
        : `${snap.main.hp}/${snap.main.maxHp}`
    );
    setWidth(mainHpFill, (snap.main.hp / snap.main.maxHp) * 100);
    setWidth(mainShieldFill, Math.min(1, snap.main.shield / snap.main.maxHp) * 100);
    setText(energyLabel, `Nộ ${snap.main.energy}%`);
    setWidth(energyFill, (snap.main.energy / snap.main.maxEnergy) * 100);
    syncPills(mainPills, "mainPillKey", snap.main.statuses, null);

    for (const sp of snap.supports) {
      const ref = spButtons[sp.id];
      if (!ref) continue;
      toggleClass(ref.btn, "is-ready", !ended && sp.ready);
      setWidth(ref.fill, (sp.charge / sp.maxCharge) * 100);
      setText(ref.pctEl, sp.ready ? "Sẵn sàng" : `${sp.charge}%`);
      setText(ref.badge, sp.queuePos > 0 ? String(sp.queuePos) : "");
      toggleClass(ref.badge, "is-show", sp.queuePos > 0);
    }

    setText(spPipLabel, `Điểm CK ${snap.skillPoints}/${snap.maxSkillPoints}`);
    spDiamonds.forEach((d, i) => toggleClass(d, "is-on", i < snap.skillPoints));

    toggleClass(basicBtn, "is-ready", isMyTurn);
    toggleClass(skillBtn, "is-ready", isMyTurn && snap.skillPoints > 0);
    const ultReady = !ended && snap.main.energy >= snap.main.maxEnergy;
    toggleClass(ultBtn, "is-ready", ultReady);
    setText(ultSub, ultReady ? "Sẵn sàng" : `${snap.main.energy}%`);
    setText(ultBadge, snap.ultQueuePos > 0 ? String(snap.ultQueuePos) : "");
    toggleClass(ultBadge, "is-show", snap.ultQueuePos > 0);

    const logKey = logs.join("\n");
    if (cache.logKey !== logKey) {
      cache.logKey = logKey;
      logList.replaceChildren();
      for (const line of logs) logList.appendChild(makeEl("div", "log-item", line));
    }

    const endedKey = ended ? `${snap.phase}|${snap.turnCount}` : "";
    if (cache.endedKey !== endedKey) {
      cache.endedKey = endedKey;
      toggleClass(endOverlay, "is-show", ended);
      if (ended) {
        const win = snap.phase === PHASE.WIN;
        setText(endTitle, win ? "CHIẾN THẮNG!" : "THẤT BẠI!");
        setClass(endTitle, `end-title ${win ? "is-win" : "is-lose"}`);
        setText(endSub, `Kết thúc sau ${snap.turnCount} lượt`);
      }
    }
  }

  return Object.freeze({
    render,
    setLogOpen,
    toggleLog: () => setLogOpen(!cache.logOpen),
    elements: Object.freeze({
      spButtons,
      basicBtn,
      skillBtn,
      ultBtn,
      resetBtn,
      replayBtn,
      logBtn,
      closeLogBtn,
      devErrorBtn,
    }),
  });
}
