export function bindInputHandlers(elements, actions) {
  const cleanups = [];

  function onTap(el, fn) {
    if (!el || typeof fn !== "function") return;
    const handler = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (el.disabled) return;
      fn();
    };
    el.addEventListener("pointerdown", handler);
    cleanups.push(() => el.removeEventListener("pointerdown", handler));
  }

  function onClick(el, fn) {
    if (!el || typeof fn !== "function") return;
    const handler = () => {
      if (el.disabled) return;
      fn();
    };
    el.addEventListener("click", handler);
    cleanups.push(() => el.removeEventListener("click", handler));
  }

  for (const [id, ref] of Object.entries(elements.spButtons || {})) {
    onTap(ref.btn, () => actions.onSupport?.(id));
  }

  for (const [id, btn] of Object.entries(elements.stageButtons || {})) {
    onClick(btn, () => actions.onSelectStage?.(id));
  }

  onTap(elements.basicBtn, actions.onBasic);
  onTap(elements.skillBtn, actions.onSkill);
  onTap(elements.ultBtn, actions.onUlt);
  onTap(elements.resetBtn, actions.onReset);
  onTap(elements.replayBtn, actions.onReplay || actions.onReset);

  onClick(elements.stageBtn, actions.onToggleStages);
  onClick(elements.endStageBtn, actions.onOpenStages || actions.onToggleStages);
  onClick(elements.closeStageBtn, actions.onCloseStages);
  onClick(elements.logBtn, actions.onToggleLog);
  onClick(elements.closeLogBtn, actions.onCloseLog);
  onClick(elements.soundBtn, actions.onToggleSound);
  onClick(elements.resetSaveBtn, actions.onResetSave);
  onClick(elements.devErrorBtn, actions.onDevError);

  if (elements.stageOverlay && typeof actions.onCloseStages === "function") {
    const onBackdrop = (event) => {
      if (event.target === elements.stageOverlay) actions.onCloseStages();
    };
    elements.stageOverlay.addEventListener("click", onBackdrop);
    cleanups.push(() => elements.stageOverlay.removeEventListener("click", onBackdrop));
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const key = event.key.toLowerCase();
    const spIds = Object.keys(elements.spButtons || {});
    if (key === "escape") actions.onEscape?.();
    else if (key === "s") actions.onToggleStages?.();
    else if (key === "1" && spIds[0]) actions.onSupport?.(spIds[0]);
    else if (key === "2" && spIds[1]) actions.onSupport?.(spIds[1]);
    else if (key === "3" && spIds[2]) actions.onSupport?.(spIds[2]);
    else if (key === "q" || key === "j") actions.onBasic?.();
    else if (key === "w" || key === "k") actions.onSkill?.();
    else if (key === "e" || key === " ") {
      if (key === " ") event.preventDefault();
      actions.onUlt?.();
    } else if (key === "r") actions.onReset?.();
    else if (key === "l") actions.onToggleLog?.();
    else if (key === "m") actions.onToggleSound?.();
  }

  window.addEventListener("keydown", onKeyDown);
  cleanups.push(() => window.removeEventListener("keydown", onKeyDown));

  return () => {
    for (const fn of cleanups) fn();
  };
}
