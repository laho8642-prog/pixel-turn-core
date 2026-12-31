export function bindInputHandlers(elements, actions) {
  const cleanups = [];

  function onTap(el, fn) {
    if (!el || typeof fn !== "function") return;
    const handler = (event) => {
      event.preventDefault();
      event.stopPropagation();
      fn();
    };
    el.addEventListener("pointerdown", handler);
    cleanups.push(() => el.removeEventListener("pointerdown", handler));
  }

  function onClick(el, fn) {
    if (!el || typeof fn !== "function") return;
    el.addEventListener("click", fn);
    cleanups.push(() => el.removeEventListener("click", fn));
  }

  for (const [id, ref] of Object.entries(elements.spButtons || {})) {
    onTap(ref.btn, () => actions.onSupport(id));
  }

  onTap(elements.basicBtn, actions.onBasic);
  onTap(elements.skillBtn, actions.onSkill);
  onTap(elements.ultBtn, actions.onUlt);
  onTap(elements.resetBtn, actions.onReset);
  onTap(elements.replayBtn, actions.onReset);

  onClick(elements.logBtn, actions.onToggleLog);
  onClick(elements.closeLogBtn, actions.onCloseLog);
  onClick(elements.devErrorBtn, actions.onDevError);

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const spIds = Object.keys(elements.spButtons || {});
    if (key === "1" && spIds[0]) actions.onSupport(spIds[0]);
    else if (key === "2" && spIds[1]) actions.onSupport(spIds[1]);
    else if (key === "3" && spIds[2]) actions.onSupport(spIds[2]);
    else if (key === "q" || key === "j") actions.onBasic();
    else if (key === "w" || key === "k") actions.onSkill();
    else if (key === "e" || key === " ") actions.onUlt();
    else if (key === "r") actions.onReset();
    else if (key === "l") actions.onToggleLog();
  }

  window.addEventListener("keydown", onKeyDown);
  cleanups.push(() => window.removeEventListener("keydown", onKeyDown));

  return () => {
    for (const fn of cleanups) fn();
  };
}
