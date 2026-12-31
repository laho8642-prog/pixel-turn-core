export function createGameLoop({ update, render, maxDt = 0.05, onFps = null, onFatalError = null }) {
  let rafId = null;
  let running = false;
  let lastTime = 0;
  let fpsFrames = 0;
  let fpsClock = 0;

  function handleVisibilityChange() {
    if (!document.hidden && running) {
      lastTime = performance.now();
    }
  }

  function tick(now) {
    if (!running) return;

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), maxDt);

    fpsFrames += 1;
    fpsClock += Math.max(rawDt, 0);
    if (fpsClock >= 0.5) {
      if (typeof onFps === "function") {
        onFps(Math.round(fpsFrames / fpsClock), dt);
      }
      fpsFrames = 0;
      fpsClock = 0;
    }

    try {
      if (typeof update === "function") update(dt);
      if (typeof render === "function") render();
    } catch (err) {
      stop();
      if (typeof onFatalError === "function") {
        onFatalError(err);
      } else {
        throw err;
      }
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    fpsFrames = 0;
    fpsClock = 0;
    document.addEventListener("visibilitychange", handleVisibilityChange);
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  }

  function isRunning() {
    return running;
  }

  return Object.freeze({ start, stop, isRunning });
}
