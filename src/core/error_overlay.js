let overlayEl = null;
let listEl = null;
let isInstalled = false;

function ensureOverlay() {
  if (overlayEl) return;

  overlayEl = document.createElement("aside");
  overlayEl.id = "dev-error-overlay";
  overlayEl.setAttribute("role", "alert");
  overlayEl.style.cssText = [
    "position:fixed",
    "inset:12px",
    "z-index:9999",
    "display:none",
    "flex-direction:column",
    "gap:8px",
    "padding:12px",
    "border:2px solid #ef4444",
    "border-radius:6px",
    "background:rgba(28,8,12,0.96)",
    "color:#fee2e2",
    "font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
    "font-size:12px",
    "line-height:1.4",
    "overflow:auto",
    "user-select:text",
    "-webkit-user-select:text",
    "touch-action:pan-y",
  ].join(";");

  const header = document.createElement("div");
  header.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;";

  const title = document.createElement("strong");
  title.textContent = "CHUÔNG BÁO CHÁY (DEV ERROR)";
  title.style.color = "#fca5a5";

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:6px;";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.textContent = "Copy lỗi";
  copyBtn.style.cssText =
    "padding:4px 8px;border:1px solid #f87171;border-radius:4px;background:#7f1d1d;color:#fff;font:inherit;font-size:11px;";
  copyBtn.addEventListener("click", () => {
    const text = listEl
      ? Array.from(listEl.children).map((el) => el.textContent || "").join("\n\n")
      : "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => { copyBtn.textContent = "Đã copy"; },
        () => { copyBtn.textContent = "Chọn tay để copy"; }
      );
    } else {
      copyBtn.textContent = "Chọn tay để copy";
    }
  });

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.textContent = "Đóng";
  clearBtn.style.cssText =
    "padding:4px 8px;border:1px solid #94a3b8;border-radius:4px;background:#1e293b;color:#e2e8f0;font:inherit;font-size:11px;";
  clearBtn.addEventListener("click", () => {
    overlayEl.style.display = "none";
  });

  actions.append(copyBtn, clearBtn);
  header.append(title, actions);

  listEl = document.createElement("div");
  listEl.style.cssText = "display:flex;flex-direction:column;gap:8px;";

  overlayEl.append(header, listEl);
  document.body.appendChild(overlayEl);
}

export function reportError(kind, message, detail = "") {
  ensureOverlay();

  const item = document.createElement("pre");
  item.style.cssText = [
    "margin:0",
    "padding:8px",
    "border-left:3px solid #f87171",
    "background:rgba(15,23,42,0.8)",
    "white-space:pre-wrap",
    "word-break:break-word",
    "color:#fecaca",
  ].join(";");

  const time = new Date().toLocaleTimeString("vi-VN", { hour12: false });
  const lines = [`[${time}] ${kind}: ${message}`];
  if (detail) lines.push(detail);
  item.textContent = lines.join("\n");

  listEl.prepend(item);
  overlayEl.style.display = "flex";
}

export function installErrorOverlay({ enabled = true } = {}) {
  if (!enabled || isInstalled) return;
  isInstalled = true;

  window.addEventListener(
    "error",
    (event) => {
      if (event instanceof ErrorEvent) {
        const where = `${event.filename || "unknown"}:${event.lineno || 0}:${event.colno || 0}`;
        const stack = event.error && event.error.stack ? `\n${event.error.stack}` : "";
        reportError("JS ERROR", event.message || "Lỗi không rõ", `${where}${stack}`);
        return;
      }
      const target = event.target;
      if (target && target !== window) {
        const tag = target.tagName || "RESOURCE";
        const src = target.src || target.href || "(không có đường dẫn)";
        reportError("LỖI TẢI FILE (404?)", `Không tải được thẻ <${tag}>`, src);
      }
    },
    true
  );

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const message = reason instanceof Error ? reason.message : String(reason);
    const detail = reason instanceof Error && reason.stack ? reason.stack : "";
    reportError("PROMISE / IMPORT ERROR", message, detail);
  });
}
