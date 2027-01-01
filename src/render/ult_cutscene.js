// Cutscene Nộ 3.6s (bản gọn 1 con toàn thân, không ghép khớp):
// Xuất hiện + ấn trận -> Gồng khí & tên chiêu -> Lao vào Boss + dư ảnh -> Va chạm & sát thương.

const DRAGON_SRC = "./assets/ray_sheet.png"; // Muốn dùng ảnh đơn 1000028483.png thì up vào assets/ rồi đổi tên ở đây
const SKILL_NAME = "HỌA LONG ĐIỂM TÌNH";

const T_CHARGE = 0.85;
const T_DIVE = 1.95;
const T_HIT = 2.45;
const DURATION = 3.6;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const easeIn = (v) => clamp01(v) ** 2.6;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

function buildTint(src, r, g, b) {
  const c = makeCanvas(src.width, src.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 32) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function trimCanvas(src) {
  const w = src.width;
  const h = src.height;
  const d = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  let found = false;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (d[(y * w + x) * 4 + 3] > 28) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        found = true;
      }
    }
  }
  if (!found) return null;

  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const out = makeCanvas(cw, ch);
  out.getContext("2d").drawImage(src, x0, y0, cw, ch, 0, 0, cw, ch);
  return {
    canvas: out,
    sil: buildTint(out, 16, 185, 129),
    dark: buildTint(out, 6, 48, 36),
    flash: buildTint(out, 236, 253, 245),
    w: cw,
    h: ch,
  };
}

function extractSingleDragon(img) {
  try {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) return null;

    // Sheet ngang (ray_sheet.png) -> chỉ cắt góc trên-trái lấy con FULL BODY
    // Ảnh đơn gần vuông (1000028483.png) -> giữ nguyên toàn bộ ảnh
    const isSheet = natW / natH > 1.25;
    const cropW = isSheet ? Math.round(natW * 0.242) : natW;
    const cropH = isSheet ? Math.round(natH * 0.525) : natH;

    const scale = Math.min(1, 384 / Math.max(cropW, cropH));
    const cw = Math.max(1, Math.round(cropW * scale));
    const ch = Math.max(1, Math.round(cropH * scale));
    const canvas = makeCanvas(cw, ch);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, cropW, cropH, 0, 0, cw, ch);

    const imgData = ctx.getImageData(0, 0, cw, ch);
    const d = imgData.data;

    const corners = [
      0,
      (cw - 1) * 4,
      (ch - 1) * cw * 4,
      ((ch - 1) * cw + (cw - 1)) * 4,
    ];
    let alphaSum = 0;
    for (let i = 0; i < corners.length; i += 1) alphaSum += d[corners[i] + 3];
    const isTransparent = alphaSum / 4 < 140;

    if (!isTransparent) {
      const bg = [d[0], d[1], d[2]];
      const bgLum = (bg[0] + bg[1] + bg[2]) / 3;
      const total = cw * ch;

      if (bgLum >= 128) {
        // Nền sáng/trắng (vd: 1000028483.png): flood-fill từ 4 viền, giữ nguyên viền đen + móng trắng
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isBg = (p) => {
          const o = p * 4;
          if (d[o + 3] < 24) return true;
          return (
            Math.abs(d[o] - bg[0]) +
              Math.abs(d[o + 1] - bg[1]) +
              Math.abs(d[o + 2] - bg[2]) <=
            58
          );
        };
        const push = (x, y) => {
          if (x < 0 || y < 0 || x >= cw || y >= ch) return;
          const p = y * cw + x;
          if (!visited[p] && isBg(p)) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < cw; x += 1) {
          push(x, 0);
          push(x, ch - 1);
        }
        for (let y = 1; y < ch - 1; y += 1) {
          push(0, y);
          push(cw - 1, y);
        }
        while (head < tail) {
          const p = queue[head++];
          d[p * 4 + 3] = 0;
          const x = p % cw;
          const y = (p / cw) | 0;
          push(x - 1, y);
          push(x + 1, y);
          push(x, y - 1);
          push(x, y + 1);
        }
      } else {
        // Nền tối/đen (ray_sheet.png): chọn đúng thân rồng màu + điểm sáng trắng, bỏ chữ xám mờ, bù viền đen 2px
        const fg = new Uint8Array(total);
        for (let p = 0; p < total; p += 1) {
          const o = p * 4;
          if (d[o + 3] < 28) continue;
          const r = d[o], g = d[o + 1], b = d[o + 2];
          if (Math.max(r, g, b) - Math.min(r, g, b) > 26 || r + g + b > 440) {
            fg[p] = 1;
          }
        }

        const labels = new Int32Array(total);
        const queue = new Int32Array(total);
        const comps = [];
        let nextId = 1;

        for (let start = 0; start < total; start += 1) {
          if (!fg[start] || labels[start]) continue;
          const id = nextId++;
          let head = 0;
          let tail = 0;
          labels[start] = id;
          queue[tail++] = start;
          let x0 = cw, y0 = ch, x1 = 0, y1 = 0, count = 0;

          while (head < tail) {
            const p = queue[head++];
            const x = p % cw;
            const y = (p / cw) | 0;
            count += 1;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;

            for (let dy = -1; dy <= 1; dy += 1) {
              const ny = y + dy;
              if (ny < 0 || ny >= ch) continue;
              const row = ny * cw;
              for (let dx = -1; dx <= 1; dx += 1) {
                const nx = x + dx;
                if (nx < 0 || nx >= cw) continue;
                const np = row + nx;
                if (fg[np] && !labels[np]) {
                  labels[np] = id;
                  queue[tail++] = np;
                }
              }
            }
          }
          comps.push({ id, x0, y0, x1, y1, count });
        }

        let main = null;
        for (const c of comps) {
          if (!main || c.count > main.count) main = c;
        }
        if (!main) return null;

        const padBox = Math.round(cw * 0.08);
        const keptIds = new Set([main.id]);
        for (const c of comps) {
          if (
            c.count >= 2 &&
            c.x1 >= main.x0 - padBox &&
            c.x0 <= main.x1 + padBox &&
            c.y1 >= main.y0 - padBox &&
            c.y0 <= main.y1 + padBox
          ) {
            keptIds.add(c.id);
          }
        }

        const keep = new Uint8Array(total);
        for (let p = 0; p < total; p += 1) {
          if (labels[p] && keptIds.has(labels[p])) keep[p] = 1;
        }

        // Mở rộng viền đen 2px quanh thân rồng để tách nền rõ và sạch
        const visible = new Uint8Array(keep);
        for (let y = 0; y < ch; y += 1) {
          const row = y * cw;
          for (let x = 0; x < cw; x += 1) {
            if (!keep[row + x]) continue;
            for (let dy = -2; dy <= 2; dy += 1) {
              const ny = y + dy;
              if (ny < 0 || ny >= ch) continue;
              const nRow = ny * cw;
              const rem = 2 - Math.abs(dy);
              for (let dx = -rem; dx <= rem; dx += 1) {
                const nx = x + dx;
                if (nx >= 0 && nx < cw) visible[nRow + nx] = 1;
              }
            }
          }
        }

        for (let p = 0; p < total; p += 1) {
          const o = p * 4;
          if (!visible[p]) {
            d[o + 3] = 0;
          } else if (!keep[p]) {
            d[o] = 6;
            d[o + 1] = 20;
            d[o + 2] = 16;
            d[o + 3] = 255;
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    return trimCanvas(canvas);
  } catch (err) {
    console.warn("Không tách được sprite toàn thân:", err);
    return null;
  }
}

export function createUltCutscene({ width, height, target, onImpact }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  let sprite = null;

  const img = new Image();
  img.onload = () => {
    sprite = extractSingleDragon(img);
  };
  img.onerror = () => console.error("Không nạp được", DRAGON_SRC);
  img.src = DRAGON_SRC;

  const unit = Math.min(width / 480, height / 270) || 1;
  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });

  // Chạm màn đấu để tua nhanh tới đòn lao vào Boss
  window.addEventListener("pointerdown", (e) => {
    if (time > 0.3 && time < T_DIVE && e?.target?.tagName === "CANVAS") {
      time = T_DIVE;
    }
  });

  function fill(ctx, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-24, -24, width + 48, height + 48);
    ctx.restore();
  }

  function circle(ctx, x, y, r, color, stroke, lw = 2) {
    if (r <= 0) return;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function flare(ctx, x, y, armX, armY, waist, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - armY);
    ctx.lineTo(x + waist, y - waist);
    ctx.lineTo(x + armX, y);
    ctx.lineTo(x + waist, y + waist);
    ctx.lineTo(x, y + armY);
    ctx.lineTo(x - waist, y + waist);
    ctx.lineTo(x - armX, y);
    ctx.lineTo(x - waist, y - waist);
    ctx.closePath();
    ctx.fill();
  }

  function speedLines(ctx, angle, color, count, speed) {
    const spanX = Math.max(width, height) + 200;
    const spanY = height + 200;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = spanX / 2 - ((rand(i + 3) * spanX + time * speed) % spanX);
      const y = rand(i + 41) * spanY - spanY / 2;
      ctx.fillRect(x, y, (28 + rand(i) * 90) * unit, 1 + (i % 2));
    }
    ctx.restore();
  }

  function seal(ctx, cx, cy, radius, spin, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.globalAlpha = clamp01(alpha);
    circle(ctx, 0, 0, radius, "#fde047", true, 2 * unit);
    circle(ctx, 0, 0, radius * 0.72, "#4ade80", true, 1.5 * unit);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      circle(
        ctx,
        Math.cos(a) * radius * 0.86,
        Math.sin(a) * radius * 0.86,
        radius * 0.1,
        "#fef08a",
        true,
        2 * unit
      );
    }
    ctx.restore();
  }

  function drawDragon(ctx, x, y, targetH, opts = {}) {
    const { alpha = 1, rot = 0, flipX = false, mode = "normal" } = opts;
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(Math.round(x), Math.round(y));
    if (flipX) ctx.scale(-1, 1);
    if (rot) ctx.rotate(rot);

    if (sprite) {
      const pic =
        mode === "sil"
          ? sprite.sil
          : mode === "dark"
          ? sprite.dark
          : mode === "flash"
          ? sprite.flash
          : sprite.canvas;
      const scale = targetH / sprite.h;
      const dw = sprite.w * scale;
      const dh = sprite.h * scale;
      ctx.drawImage(pic, -dw / 2, -dh / 2, dw, dh);
    } else {
      // Dự phòng nhẹ khi chưa tải xong ảnh
      const r = targetH * 0.24;
      circle(ctx, 0, 0, r * 1.45, "rgba(16, 185, 129, 0.3)");
      circle(ctx, 0, 0, r, "#4ade80");
      circle(ctx, 0, 0, r * 0.48, "#fef08a");
    }
    ctx.restore();
  }

  // Cảnh 1 (0 - 0.85s): Ấn trận xoay + nguyên con rồng lướt từ bóng tối vào giữa
  function introShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    fill(ctx, "#030c10", lerp(0.55, 0.88, ease(p * 1.8)));

    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.65);
    glow.addColorStop(0, "rgba(52, 211, 153, 0.36)");
    glow.addColorStop(0.55, "rgba(6, 78, 59, 0.2)");
    glow.addColorStop(1, "rgba(3, 12, 16, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    seal(ctx, restX, cy, height * 0.4 * ease(p * 1.3), p * 1.2, 0.55);
    speedLines(ctx, dir > 0 ? 0 : Math.PI, "rgba(74, 222, 128, 0.32)", 32, 620);

    const k = ease(p);
    const x = lerp(cx - dir * width * 0.3, restX, k);
    const y = lerp(cy + 14 * unit, cy, k);
    const h = height * lerp(0.62, 0.78, k);

    drawDragon(ctx, x, y, h, {
      flipX: dir < 0,
      mode: p < 0.32 ? "dark" : "normal",
    });
    if (p >= 0.32 && p < 0.46) {
      fill(ctx, "#ecfdf5", (1 - (p - 0.32) / 0.14) * 0.45);
    }
  }

  // Cảnh 2 (0.85 - 1.95s): Gồng khí + vòng năng lượng vàng + tên chiêu
  function chargeShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    fill(ctx, "#041813", 0.9);
    speedLines(ctx, dir > 0 ? -0.08 : Math.PI + 0.08, "#166534", 46, 940);

    const shake = p > 0.25 ? (rand(Math.floor(time * 48)) - 0.5) * 6 * unit : 0;
    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.72);
    glow.addColorStop(0, "rgba(250, 204, 21, 0.24)");
    glow.addColorStop(0.5, "rgba(16, 185, 129, 0.28)");
    glow.addColorStop(1, "rgba(4, 24, 19, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    // Sóng năng lượng bung ra đều đặn
    for (let i = 0; i < 3; i += 1) {
      const q = (p * 1.9 + i / 3) % 1;
      circle(
        ctx,
        restX,
        cy,
        q * height * 0.95,
        `rgba(254, 240, 138, ${(0.75 * (1 - q)).toFixed(2)})`,
        true,
        2.5 * unit
      );
    }

    // Hạt năng lượng hút ngược vào tâm rồng
    ctx.fillStyle = "#fef08a";
    for (let i = 0; i < 28; i += 1) {
      const q = (p * 1.6 + rand(i)) % 1;
      const a = rand(i + 13) * Math.PI * 2 + (1 - q) * 3.5;
      const r = (1 - q) * height * 0.65;
      ctx.fillRect(
        restX + Math.cos(a) * r,
        cy + Math.sin(a) * r,
        3 * unit,
        3 * unit
      );
    }

    const bob = Math.sin(p * 10) * 3 * unit;
    const h = height * lerp(0.78, 0.88, ease(p));
    drawDragon(ctx, restX + shake, cy + bob + shake * 0.5, h, {
      flipX: dir < 0,
      mode: p > 0.86 ? "flash" : "normal",
    });

    // Chữ tên chiêu gọn gàng phía dưới
    const slide = ease(clamp01(p * 3.2));
    const ty = height - 42 * unit;
    ctx.fillStyle = "rgba(3, 18, 13, 0.62)";
    ctx.fillRect(-24, ty - 23 * unit, width * 0.72 * slide, 30 * unit);
    ctx.font = `900 ${Math.round(22 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.lineWidth = 4.5 * unit;
    ctx.strokeStyle = "#03120d";
    ctx.fillStyle = "#fef08a";
    const tx = lerp(-240 * unit, 18 * unit, slide);
    ctx.strokeText(SKILL_NAME, tx, ty);
    ctx.fillText(SKILL_NAME, tx, ty);
  }

  // Cảnh 3 (1.95 - 2.45s): Lấy đà nhẹ rồi lao thẳng tới Boss kèm 2 bóng dư ảnh
  function diveShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;
    const backX = restX - dir * width * 0.08;
    const angle = Math.atan2(t.y - cy, t.x - backX);

    fill(ctx, "#051126", 0.82);
    speedLines(ctx, angle, "#7dd3fc", 64, 1320);

    if (p < 0.22) {
      const k = ease(p / 0.22);
      const x = lerp(restX, backX, k);
      drawDragon(ctx, x, cy, height * 0.88, {
        flipX: dir < 0,
        rot: -0.06,
        mode: p > 0.12 ? "flash" : "normal",
      });
      return;
    }

    const q = (p - 0.22) / 0.78;
    const go = easeIn(q);
    const curX = lerp(backX, t.x, go);
    const curY = lerp(cy, t.y, go);
    const h = height * lerp(0.88, 0.56, go);

    // 2 bóng silhouette xanh ngọc đuổi theo sau
    for (let g = 2; g >= 1; g -= 1) {
      const gq = Math.max(0, q - g * 0.12);
      const gk = easeIn(gq);
      drawDragon(ctx, lerp(backX, t.x, gk), lerp(cy, t.y, gk), h * (0.98 + g * 0.03), {
        flipX: dir < 0,
        rot: 0.14,
        alpha: g === 2 ? 0.18 : 0.34,
        mode: "sil",
      });
    }

    drawDragon(ctx, curX, curY, h, { flipX: dir < 0, rot: 0.14 });
    const fx = curX + dir * h * 0.26;
    circle(ctx, fx, curY, 26 * unit, "rgba(74, 222, 128, 0.32)");
    flare(ctx, fx, curY, 54 * unit, 26 * unit, 4 * unit, "#fef08a");
  }

  // Cảnh 4 (2.45 - 3.60s): Nổ thẳng lên Boss thật + bảng TỔNG SÁT THƯƠNG
  function impact(ctx, p) {
    const t = getTarget();

    if (p < 0.07) {
      fill(ctx, p < 0.035 ? "#f0fdf4" : "#042f2e", 0.94);
      flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.28,
        16 * unit,
        p < 0.035 ? "#022c22" : "#fef08a"
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.62) / 0.38);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 50)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 50) + 9) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);
    fill(ctx, "#020b09", 0.58 * fade);
    ctx.globalAlpha = fade;

    const glow = ctx.createRadialGradient(
      t.x,
      t.y,
      4,
      t.x,
      t.y,
      140 * unit * (0.4 + out * 0.7)
    );
    glow.addColorStop(0, "rgba(254, 240, 138, 0.85)");
    glow.addColorStop(0.45, "rgba(74, 222, 128, 0.42)");
    glow.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 6 * unit, 150 * unit, 64 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.14) * 195 * unit;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    flare(
      ctx,
      t.x,
      t.y,
      (56 + out * 160) * unit,
      (56 + out * 140) * unit,
      13 * (1 - p) * unit,
      "#4ade80"
    );
    flare(
      ctx,
      t.x,
      t.y,
      (36 + out * 112) * unit,
      (36 + out * 92) * unit,
      6 * (1 - p) * unit,
      "#ffffff"
    );

    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (36 + rand(i + 5) * 145) * unit;
      const sz = (i % 3 === 0 ? 4.5 : 3) * unit;
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(
        t.x + Math.cos(a) * r,
        t.y + Math.sin(a) * r + p * p * 66 * unit,
        sz,
        sz
      );
    }

    if (damage > 0) {
      const rawX =
        t.x > width * 0.5
          ? Math.min(150 * unit, t.x - 165 * unit)
          : Math.max(width - 150 * unit, t.x + 165 * unit);
      const dmgX = Math.max(85 * unit, Math.min(width - 85 * unit, rawX));
      ctx.textAlign = "center";
      ctx.lineWidth = 5 * unit;
      ctx.strokeStyle = "#1c1002";
      ctx.font = `bold ${Math.round(11 * unit)}px system-ui, sans-serif`;
      ctx.strokeText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      const text = String(Math.round(damage * ease(p / 0.5)));
      ctx.font = `900 ${Math.round(36 * unit)}px system-ui, sans-serif`;
      ctx.strokeText(text, dmgX, 118 * unit);
      ctx.fillStyle = "#facc15";
      ctx.fillText(text, dmgX, 118 * unit);
    }

    ctx.restore();
  }

  const SHOTS = [
    [0, introShot, "TRIỆU HỒI THIÊN KHÔNG"],
    [T_CHARGE, chargeShot, ""],
    [T_DIVE, diveShot, SKILL_NAME],
    [T_HIT, impact, ""],
  ];

  function render(ctx) {
    if (time < 0) return;
    let i = SHOTS.length - 1;
    while (time < SHOTS[i][0]) i -= 1;
    const [from, shot, label] = SHOTS[i];
    const to = SHOTS[i + 1]?.[0] ?? DURATION;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    shot(ctx, clamp01((time - from) / (to - from)));

    const bar = Math.round(
      24 * unit * clamp01(Math.min(time / 0.16, (DURATION - time) / 0.22))
    );
    ctx.fillStyle = "#020605";
    ctx.fillRect(-24, -24, width + 48, bar + 24);
    ctx.fillRect(-24, height - bar, width + 48, bar + 24);
    if (bar > 16 * unit) {
      ctx.font = `bold ${Math.round(11 * unit)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      if (label) ctx.fillText(label, width / 2, height - 8 * unit);
      if (time < T_DIVE) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.fillText("chạm để bỏ qua »", width - 10 * unit, 16 * unit);
      }
    }
    ctx.restore();
  }

  return Object.freeze({
    start() {
      time = 0;
      damage = 0;
      hitFired = false;
    },
    cancel() {
      time = -1;
      hitFired = false;
    },
    isPlaying: () => time >= 0,
    setDamage(v) {
      damage = v;
    },
    update(dt) {
      if (time < 0) return;
      time += Math.max(0, Math.min(0.1, Number(dt) || 0));
      if (!hitFired && time >= T_HIT) {
        hitFired = true;
        onImpact?.();
      }
      if (time >= DURATION) time = -1;
    },
    render,
  });
}
     
