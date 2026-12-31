import { installErrorOverlay, reportError } from "./core/error_overlay.js";

const LOGICAL_WIDTH = 480;
const LOGICAL_HEIGHT = 270;
const MAX_DT = 0.05;

installErrorOverlay({ enabled: true });

function startSkeletonCheck() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Không tìm thấy #game-canvas trong index.html");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không tạo được ngữ cảnh Canvas 2D");
  }

  ctx.imageSmoothingEnabled = false;

  const state = {
    x: 40,
    y: 120,
    vx: 110,
    vy: 72,
    size: 16,
    tapX: null,
    tapY: null,
    tapCount: 0,
    lastTime: performance.now(),
    fpsFrames: 0,
    fpsClock: 0,
    fps: 0,
  };

  function toLogicalCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH - 1, Math.round((event.clientX - rect.left) * scaleX))),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT - 1, Math.round((event.clientY - rect.top) * scaleY))),
    };
  }

  canvas.addEventListener("pointerdown", (event) => {
    const pos = toLogicalCoords(event);
    state.tapX = pos.x;
    state.tapY = pos.y;
    state.tapCount += 1;
  });

  const testBtn = document.getElementById("dev-error-btn");
  if (testBtn) {
    testBtn.addEventListener("click", () => {
      setTimeout(() => {
        throw new Error("Test chuông báo cháy Tầng 0 — thấy dòng đỏ này là ĐẠT.");
      }, 0);
    });
  }

  function update(dt) {
    state.x += state.vx * dt;
    state.y += state.vy * dt;

    if (state.x <= 2) {
      state.x = 2;
      state.vx = Math.abs(state.vx);
    } else if (state.x + state.size >= LOGICAL_WIDTH - 2) {
      state.x = LOGICAL_WIDTH - 2 - state.size;
      state.vx = -Math.abs(state.vx);
    }

    if (state.y <= 24) {
      state.y = 24;
      state.vy = Math.abs(state.vy);
    } else if (state.y + state.size >= LOGICAL_HEIGHT - 2) {
      state.y = LOGICAL_HEIGHT - 2 - state.size;
      state.vy = -Math.abs(state.vy);
    }
  }

  function render() {
    ctx.fillStyle = "#141c2b";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Lưới pixel 16x16 để soi độ sắc nét
    ctx.fillStyle = "#1c2840";
    for (let gx = 0; gx < LOGICAL_WIDTH; gx += 16) {
      ctx.fillRect(gx, 0, 1, LOGICAL_HEIGHT);
    }
    for (let gy = 0; gy < LOGICAL_HEIGHT; gy += 16) {
      ctx.fillRect(0, gy, LOGICAL_WIDTH, 1);
    }

    // Viền xanh kiểm tra mép màn hình có bị cắt trên điện thoại không
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, LOGICAL_WIDTH - 2, LOGICAL_HEIGHT - 2);

    // Bóng đơn giản + ô vuông chuyển động theo tọa độ nguyên
    const rx = Math.round(state.x);
    const ry = Math.round(state.y);
    ctx.fillStyle = "#090e17";
    ctx.fillRect(rx + 2, ry + state.size + 1, state.size - 4, 3);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(rx, ry, state.size, state.size);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(rx + 3, ry + 3, 4, 4);

    // Điểm chạm tay gần nhất
    if (state.tapX !== null && state.tapY !== null) {
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(state.tapX - 5, state.tapY, 11, 1);
      ctx.fillRect(state.tapX, state.tapY - 5, 1, 11);
    }

    // Thanh trạng thái kỹ thuật
    ctx.fillStyle = "rgba(11, 16, 24, 0.85)";
    ctx.fillRect(4, 4, 310, 16);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "10px monospace";
    const tapLabel = state.tapX === null ? "---" : `${state.tapX},${state.tapY}`;
    ctx.fillText(
      `TANG 0 OK | 480x270 | FPS:${state.fps} | TAP:${tapLabel} (${state.tapCount})`,
      10,
      15
    );
  }

  function frame(now) {
    const rawDt = (now - state.lastTime) / 1000;
    state.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT);

    state.fpsFrames += 1;
    state.fpsClock += rawDt;
    if (state.fpsClock >= 0.5) {
      state.fps = Math.round(state.fpsFrames / state.fpsClock);
      state.fpsFrames = 0;
      state.fpsClock = 0;
    }

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

try {
  startSkeletonCheck();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
