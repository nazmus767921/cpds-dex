import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  app,
  BrowserWindow,
  Menu,
  dialog,
  shell,
  utilityProcess,
  nativeTheme,
  ipcMain,
  screen,
  Notification,
} from "electron";
import updaterPkg from "electron-updater";

const { autoUpdater } = updaterPkg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let splashWindow = null;
let mainWindow = null;
let nextProcess = null;
let nextBaseUrl = null;
let activeIpcToken = null;
let pdfServer = null;
let pdfWorkerWindow = null;
let pdfRenderQueue = Promise.resolve();
let isManualUpdateCheck = false;
let updateCheckInitialized = false;
let updateState = {
  status: app.isPackaged ? "idle" : "unsupported",
  currentVersion: app.getVersion(),
};
let isQuitting = false;
let shutdownPromise = null;
let splashHandoffComplete = false;

// Match electron-builder `appId` so Windows Start Menu / Taskbar shortcuts and
// toast notifications bind to the same AppUserModelID.
if (process.platform === "win32") {
  app.setAppUserModelId("org.cpds.dex");
}

// Normalize cwd to the installed app folder when launched from shortcuts
// (Start Menu / Taskbar / Explorer) whose "Start in" directory may differ.
if (app.isPackaged) {
  try {
    process.chdir(path.dirname(process.execPath));
  } catch {
    // ignore if directory cannot be changed
  }
}

// Optimize Chromium performance and typography for desktop Windows
app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
app.commandLine.appendSwitch("high-dpi-support", "1");
app.commandLine.appendSwitch("force-color-profile", "srgb");
app.commandLine.appendSwitch("enable-font-antialiasing");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.exit(0);
} else {
  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    } else if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.show();
      splashWindow.focus();
    }
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      const port = typeof address === "object" && address ? address.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
    srv.on("error", reject);
  });
}

function getStandaloneDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "standalone");
  }
  return path.resolve(__dirname, "..", ".next", "standalone");
}

function getElectronAssetPath(fileName) {
  if (app.isPackaged) {
    const unpacked = path.join(
      process.resourcesPath,
      "app.asar.unpacked",
      "electron",
      fileName
    );
    if (fs.existsSync(unpacked)) {
      return unpacked;
    }
  }
  return path.join(__dirname, fileName);
}

function getLogoDataUrl() {
  try {
    const iconPath = getElectronAssetPath("icon.png");
    if (fs.existsSync(iconPath)) {
      const b64 = fs.readFileSync(iconPath).toString("base64");
      return `data:image/png;base64,${b64}`;
    }
  } catch {
    // fallback if icon missing
  }
  return null;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function toBengaliDigits(value) {
  const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(value ?? "").replace(/\d/g, (d) => bn[Number(d)] ?? d);
}

function getAppVersionBn() {
  try {
    return toBengaliDigits(app.getVersion() || "1.0.0");
  } catch {
    return "১.০.০";
  }
}

function buildSplashDataUrl() {
  const logoUrl = getLogoDataUrl();
  const badgeHtml = logoUrl
    ? `<img src="${logoUrl}" alt="CPDS DEX" class="logo-img" />`
    : `<div class="fallback-logo">CPDS</div>`;

  const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<title>CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ</title>
<style>
  :root {
    --bg: #f6f5f2;
    --surface: #ffffff;
    --border: #dddcd6;
    --text: #161817;
    --text-muted: #4b4f4d;
    --text-sub: #6b706d;
    --primary: #155c42;
    --track: #e6e5df;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #131615;
      --surface: #1b1f1d;
      --border: #2a2f2c;
      --text: #f1f2f0;
      --text-muted: #a8aca9;
      --text-sub: #7b807d;
      --primary: #52b788;
      --track: #262b28;
    }
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  body {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
    font-family: "Noto Sans Bengali", "Segoe UI", "Nirmala UI", -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-user-select: none;
    user-select: none;
    -webkit-app-region: drag;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid var(--border);
    padding: 24px 28px 20px 28px;
  }
  .content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .logo-wrap {
    width: 52px;
    height: 52px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  }
  .logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .fallback-logo {
    font-size: 15px;
    font-weight: 700;
    color: var(--primary);
  }
  h1 {
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--text);
    margin-bottom: 2px;
    line-height: 1.3;
  }
  .org-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--primary);
    line-height: 1.55;
    margin-bottom: 2px;
  }
  .app-tag {
    font-size: 11.5px;
    color: var(--text-sub);
    line-height: 1.45;
  }
  .progress-wrap {
    width: 100%;
    margin-top: 18px;
    margin-bottom: 8px;
  }
  .progress-track {
    width: 100%;
    height: 3.5px;
    background: var(--track);
    border-radius: 2px;
    overflow: hidden;
    position: relative;
  }
  .progress-bar {
    position: absolute;
    top: 0;
    bottom: 0;
    background: var(--primary);
    border-radius: 2px;
    animation: indeterminate 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }
  @keyframes indeterminate {
    0% {
      left: -40%;
      width: 35%;
    }
    50% {
      left: 30%;
      width: 55%;
    }
    100% {
      left: 100%;
      width: 35%;
    }
  }
  .status-text {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.55;
    text-align: center;
    min-height: 20px;
    transition: opacity 0.2s ease-in-out;
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    color: var(--text-sub);
    padding-top: 10px;
    border-top: 1px solid var(--border);
    line-height: 1.4;
  }
  .badge-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--primary);
  }
</style>
</head>
<body>
  <div class="content">
    <div class="logo-wrap">
      ${badgeHtml}
    </div>
    <h1>CPDS DEX</h1>
    <div class="org-title">চন্দ্রপাড়া পাক দরবার শরীফ</div>
    <div class="app-tag">অফলাইন রেকর্ড ও সাংগঠনিক রিপোর্টিং সিস্টেম</div>
  </div>

  <div class="progress-wrap">
    <div class="progress-track" aria-hidden="true">
      <div class="progress-bar"></div>
    </div>
    <div class="status-text" id="status">ডাটাবেজ সার্ভিস শুরু হচ্ছে...</div>
  </div>

  <div class="footer">
    <div class="badge-tag">
      <span class="dot"></span>
      <span>অফলাইন মোড (PGlite)</span>
    </div>
    <div>সংস্করণ ${escapeHtml(getAppVersionBn())}</div>
  </div>

  <script>
    (function() {
      const messages = [
        "ডাটাবেজ সার্ভিস শুরু হচ্ছে...",
        "অফলাইন স্টোরেজ ও নিরাপত্তা যাচাই করা হচ্ছে...",
        "সিস্টেম ইন্টারফেস লোড হচ্ছে...",
        "ড্যাশবোর্ড প্রস্তুত..."
      ];
      let i = 0;
      const el = document.getElementById("status");
      if (!el) return;
      setInterval(() => {
        i = (i + 1) % messages.length;
        el.style.opacity = "0";
        setTimeout(() => {
          el.textContent = messages[i];
          el.style.opacity = "1";
        }, 180);
      }, 1900);
    })();
  </script>
</body>
</html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

function buildErrorDataUrl(errorMessage, stderrLog) {
  const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<title>CPDS DEX — ত্রুটি</title>
<style>
  :root {
    --bg: #ffffff;
    --border: #fca5a5;
    --text: #171717;
    --text-muted: #525252;
    --destructive: #dc2626;
    --btn-bg: #f3f4f6;
    --btn-hover: #e5e7eb;
    --btn-border: #d1d5db;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #141414;
      --border: #7f1d1d;
      --text: #f5f5f5;
      --text-muted: #a3a3a3;
      --destructive: #ef4444;
      --btn-bg: #262626;
      --btn-hover: #333333;
      --btn-border: #404040;
    }
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
    font-family: "Hind Siliguri", "Segoe UI", "Nirmala UI", sans-serif;
    border: 1px solid var(--border);
    padding: 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .error-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--destructive);
    margin-bottom: 6px;
    line-height: 1.4;
  }
  .error-desc {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.55;
    margin-bottom: 12px;
  }
  .error-box {
    background: rgba(0,0,0,0.04);
    border: 1px solid rgba(0,0,0,0.1);
    padding: 8px 10px;
    border-radius: 4px;
    font-family: Consolas, monospace;
    font-size: 11px;
    max-height: 90px;
    overflow-y: auto;
    word-break: break-all;
    color: var(--text-muted);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 12px;
    -webkit-app-region: no-drag;
  }
  button {
    padding: 6px 14px;
    font-size: 12px;
    font-weight: 600;
    border-radius: 4px;
    cursor: pointer;
    border: 1px solid var(--btn-border);
    background: var(--btn-bg);
    color: var(--text);
  }
  button:hover {
    background: var(--btn-hover);
  }
</style>
</head>
<body>
  <div>
    <div class="error-title">CPDS DEX চালু হতে সমস্যা হয়েছে</div>
    <div class="error-desc">${escapeHtml(errorMessage)}</div>
    ${stderrLog ? `<div class="error-box">${escapeHtml(stderrLog.slice(-500))}</div>` : ""}
  </div>
  <div class="actions">
    <span style="margin-right:auto;font-size:11px;color:var(--text-muted);align-self:center;">সংস্করণ ${escapeHtml(getAppVersionBn())}</span>
    <button onclick="window.close()">অ্যাপ বন্ধ করুন</button>
  </div>
</body>
</html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

async function createSplashWindow() {
  const windowIconPath = getElectronAssetPath("icon.ico");
  splashWindow = new BrowserWindow({
    width: 460,
    height: 310,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    frame: false,
    alwaysOnTop: true,
    center: true,
    show: false,
    title: "CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ",
    icon: fs.existsSync(windowIconPath) ? windowIconPath : undefined,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#141414" : "#ffffff",
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  splashWindow.on("closed", () => {
    splashWindow = null;
    if (!splashHandoffComplete && (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible())) {
      app.quit();
    }
  });

  await splashWindow.loadURL(buildSplashDataUrl());
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.show();
  }
}

function getOrCreatePdfWorker() {
  if (pdfWorkerWindow && !pdfWorkerWindow.isDestroyed()) {
    return pdfWorkerWindow;
  }
  pdfWorkerWindow = new BrowserWindow({
    show: false,
    width: 794,
    height: 1123,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  return pdfWorkerWindow;
}

async function renderHtmlWithElectron(html) {
  const renderJob = async () => {
    const tempFile = path.join(
      app.getPath("temp"),
      `cpds-report-${randomUUID()}.html`
    );
    await fs.promises.writeFile(tempFile, html, "utf-8");

    try {
      const pdfWin = getOrCreatePdfWorker();
      await pdfWin.loadFile(tempFile);
      // 8mm = 0.315 inches, 5mm = 0.197 inches
      const pdfBuffer = await pdfWin.webContents.printToPDF({
        pageSize: "A4",
        printBackground: true,
        margins: {
          marginType: "custom",
          top: 0.315,
          bottom: 0.197,
          left: 0.315,
          right: 0.315,
        },
      });
      return Buffer.from(pdfBuffer);
    } catch (err) {
      if (pdfWorkerWindow && !pdfWorkerWindow.isDestroyed()) {
        pdfWorkerWindow.destroy();
      }
      pdfWorkerWindow = null;
      throw err;
    } finally {
      await fs.promises.unlink(tempFile).catch(() => {});
    }
  };

  const currentJob = pdfRenderQueue.then(renderJob, renderJob);
  pdfRenderQueue = currentJob.catch(() => {});
  return currentJob;
}

function startPdfBridge(ipcToken) {
  return new Promise((resolve, reject) => {
    pdfServer = http.createServer(async (req, res) => {
      if (req.method !== "POST" || req.url !== "/render-pdf") {
        res.writeHead(404);
        res.end();
        return;
      }

      if (req.headers["x-cpds-token"] !== ipcToken) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }

      try {
        const raw = Buffer.concat(chunks).toString("utf-8");
        let htmlContent = raw;

        const contentType = req.headers["content-type"] || "";
        if (contentType.includes("application/json") || raw.trim().startsWith("{")) {
          try {
            const body = JSON.parse(raw);
            if (typeof body === "object" && body !== null && "html" in body) {
              htmlContent = String(body.html ?? "");
            }
          } catch {
            // Keep raw if JSON parsing fails
          }
        }

        const pdf = await renderHtmlWithElectron(htmlContent);
        res.writeHead(200, {
          "Content-Type": "application/pdf",
          "Content-Length": String(pdf.length),
        });
        res.end(pdf);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(err instanceof Error ? err.message : "PDF generation failed");
      }
    });

    pdfServer.listen(0, "127.0.0.1", () => {
      const addr = pdfServer.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolve(port);
    });
    pdfServer.on("error", reject);
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) return;
    } catch {
      // still booting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("স্থানীয় সার্ভার নির্ধারিত সময়ের মধ্যে চালু হয়নি।");
}

function setupApplicationMenu(backupsDir) {
  const navigate = (routePath) => {
    if (mainWindow && nextBaseUrl) {
      void mainWindow.loadURL(`${nextBaseUrl}${routePath}`);
    }
  };

  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Home (Dashboard)",
          accelerator: "CmdOrCtrl+1",
          click: () => navigate("/dashboard"),
        },
        {
          label: "Ansar List",
          accelerator: "CmdOrCtrl+2",
          click: () => navigate("/people"),
        },
        {
          label: "Group List",
          accelerator: "CmdOrCtrl+3",
          click: () => navigate("/groups"),
        },
        {
          label: "Report Center",
          accelerator: "CmdOrCtrl+4",
          click: () => navigate("/reports"),
        },
        { type: "separator" },
        {
          label: "Import Ansar from File",
          accelerator: "CmdOrCtrl+I",
          click: () => navigate("/imports/new"),
        },
        { type: "separator" },
        {
          label: "Quit",
          role: "quit",
        },
      ],
    },
    {
      label: "Data and Backup",
      submenu: [
        {
          label: "Save Backup File...",
          accelerator: "CmdOrCtrl+S",
          click: () => {
            if (mainWindow && nextBaseUrl) {
              mainWindow.webContents.downloadURL(
                `${nextBaseUrl}/api/backup/export`
              );
            }
          },
        },
        {
          label: "Open Automatic Backup Folder",
          click: async () => {
            await fs.promises.mkdir(backupsDir, { recursive: true });
            await shell.openPath(backupsDir);
          },
        },
        { type: "separator" },
        {
          label: "Restore Backup & Start New Cycle...",
          click: () => navigate("/settings"),
        },
      ],
    },
    {
      label: "View",
      submenu: [
        { label: "Reload Page", role: "reload" },
        { type: "separator" },
        { label: "Actual Size", role: "resetZoom" },
        { label: "Zoom In", role: "zoomIn" },
        { label: "Zoom Out", role: "zoomOut" },
        { type: "separator" },
        { label: "Full Screen", role: "togglefullscreen" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Check for Updates...",
          click: () => {
            void checkForUpdatesManual();
          },
        },
        { type: "separator" },
        {
          label: `Version ${app.getVersion()}`,
          enabled: false,
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

const WINDOW_STATE_FILE = path.join(app.getPath("userData"), "window-state.json");

function loadWindowState() {
  const defaultState = { width: 1366, height: 860, isMaximized: false };
  try {
    if (fs.existsSync(WINDOW_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WINDOW_STATE_FILE, "utf-8"));
      if (typeof parsed === "object" && parsed !== null) {
        const displays = screen.getAllDisplays();
        const isVisible = displays.some((d) => {
          return (
            typeof parsed.x === "number" &&
            typeof parsed.y === "number" &&
            parsed.x >= d.bounds.x &&
            parsed.x < d.bounds.x + d.bounds.width &&
            parsed.y >= d.bounds.y &&
            parsed.y < d.bounds.y + d.bounds.height
          );
        });
        if (isVisible) {
          return {
            width: Number(parsed.width) || defaultState.width,
            height: Number(parsed.height) || defaultState.height,
            x: Number(parsed.x),
            y: Number(parsed.y),
            isMaximized: Boolean(parsed.isMaximized),
          };
        }
      }
    }
  } catch {}
  return defaultState;
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(
      WINDOW_STATE_FILE,
      JSON.stringify({
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized,
      }),
      "utf-8"
    );
  } catch {}
}

function isPathWithin(targetPath, allowedDir) {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedDir = path.resolve(allowedDir);
  if (process.platform === "win32") {
    const t = resolvedTarget.toLowerCase();
    const d = resolvedDir.toLowerCase();
    return t === d || t.startsWith(d + path.sep);
  }
  return resolvedTarget === resolvedDir || resolvedTarget.startsWith(resolvedDir + path.sep);
}

let ipcHandlersRegistered = false;
function setupIpcHandlers(backupsDir, reportsDir) {
  if (ipcHandlersRegistered) return;
  ipcHandlersRegistered = true;

  const allowedOpenDirs = [
    backupsDir,
    reportsDir,
    app.getPath("downloads"),
  ].filter(Boolean);

  ipcMain.handle("desktop:open-path", async (_event, filePath) => {
    try {
      if (!filePath || typeof filePath !== "string") {
        return { success: false, error: "অবৈধ ফাইল পাথ" };
      }
      const allowed = allowedOpenDirs.some((dir) => isPathWithin(filePath, dir));
      if (!allowed) {
        return { success: false, error: "অননুমোদিত ফাইল পাথ" };
      }
      const err = await shell.openPath(path.resolve(filePath));
      return { success: !err, error: err || undefined };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  });

  ipcMain.handle("desktop:show-in-folder", async (_event, filePath) => {
    try {
      if (filePath && typeof filePath === "string") {
        shell.showItemInFolder(filePath);
      }
    } catch {}
  });

  ipcMain.handle("desktop:save-dialog", async (_event, options) => {
    if (!mainWindow) return { canceled: true };
    return dialog.showSaveDialog(mainWindow, {
      defaultPath: options?.defaultPath || backupsDir,
      title: options?.title || "ফাইল সংরক্ষণ করুন",
      filters: options?.filters,
    });
  });

  ipcMain.handle("desktop:open-dialog", async (_event, options) => {
    if (!mainWindow) return { canceled: true, filePaths: [] };
    return dialog.showOpenDialog(mainWindow, {
      defaultPath: options?.defaultPath,
      title: options?.title || "ফাইল নির্বাচন করুন",
      filters: options?.filters,
      properties: options?.properties || ["openFile"],
    });
  });

  ipcMain.handle("desktop:notify", async (_event, payload) => {
    try {
      if (Notification.isSupported() && payload?.title) {
        const notif = new Notification({
          title: payload.title,
          body: payload.body || "",
          silent: payload.silent ?? false,
          icon: getElectronAssetPath("icon.png"),
        });
        notif.show();
      }
    } catch {}
  });

  ipcMain.handle("desktop:progress", async (_event, progress) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setProgressBar(typeof progress === "number" ? progress : -1);
    }
  });

  ipcMain.handle("desktop:update-get-state", async () => {
    return {
      ...updateState,
      currentVersion: app.getVersion(),
    };
  });

  ipcMain.handle("desktop:update-check", async () => {
    await checkForUpdatesManual();
    return { ...updateState };
  });

  ipcMain.handle("desktop:update-download", async () => {
    if (!app.isPackaged) return;
    try {
      await autoUpdater.downloadUpdate();
    } catch (err) {
      console.error("[updater] Manual download error:", err);
    }
  });

  ipcMain.handle("desktop:update-install", async () => {
    if (!app.isPackaged) return;
    isQuitting = true;
    await performGracefulShutdown();
    if (mainWindow && !mainWindow.isDestroyed()) {
      saveWindowState(mainWindow);
      mainWindow.removeAllListeners("close");
      mainWindow.destroy();
      mainWindow = null;
    }
    autoUpdater.quitAndInstall(false, true);
  });

  ipcMain.handle("desktop:quit", () => {
    if (isQuitting) return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      saveWindowState(mainWindow);
    }
    app.quit();
  });
}

async function createMainWindow() {
  await createSplashWindow();

  const userDataDir = app.getPath("userData");
  const dataDir = path.join(userDataDir, "pgdata");
  const reportsDir = path.join(userDataDir, "reports");
  const backupsDir = path.join(app.getPath("documents"), "CPDS Backups");

  await fs.promises.mkdir(dataDir, { recursive: true });
  await fs.promises.mkdir(reportsDir, { recursive: true });
  await fs.promises.mkdir(backupsDir, { recursive: true });

  setupApplicationMenu(backupsDir);
  setupIpcHandlers(backupsDir, reportsDir);

  const windowState = loadWindowState();
  const windowIconPath = getElectronAssetPath("icon.ico");

  mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: "CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ",
    icon: fs.existsSync(windowIconPath) ? windowIconPath : undefined,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#141414" : "#fafafa",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.setAutoHideMenuBar(true);
  mainWindow.setMenuBarVisibility(false);

  mainWindow.on("close", () => {
    saveWindowState(mainWindow);
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
    if (pdfWorkerWindow && !pdfWorkerWindow.isDestroyed()) {
      pdfWorkerWindow.destroy();
      pdfWorkerWindow = null;
    }
    app.quit();
  });

  // Native Context Menu for text selection & inputs
  mainWindow.webContents.on("context-menu", (_event, params) => {
    const { isEditable, selectionText } = params;
    if (isEditable) {
      const menu = Menu.buildFromTemplate([
        { role: "undo", label: "Undo" },
        { role: "redo", label: "Redo" },
        { type: "separator" },
        { role: "cut", label: "Cut" },
        { role: "copy", label: "Copy" },
        { role: "paste", label: "Paste" },
        { type: "separator" },
        { role: "selectAll", label: "Select All" },
      ]);
      menu.popup();
    } else if (selectionText && selectionText.trim().length > 0) {
      const menu = Menu.buildFromTemplate([
        { role: "copy", label: "Copy" },
      ]);
      menu.popup();
    }
  });

  // Intercept downloads and notify renderer + OS notification
  mainWindow.webContents.session.on("will-download", (_event, item) => {
    const rawName = path.basename(item.getFilename() || "download");
    const fileName = rawName.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_") || "download";
    const targetPath = path.join(backupsDir, fileName);
    item.setSavePath(targetPath);

    item.once("done", (_e, state) => {
      if (state === "completed" && mainWindow && !mainWindow.isDestroyed()) {
        const savedPath = item.getSavePath();
        mainWindow.webContents.send("desktop:download-completed", {
          fileName,
          savedPath,
        });

        if (Notification.isSupported()) {
          const notif = new Notification({
            title: "ফাইল ডাউনলোড সম্পন্ন",
            body: `${fileName} সংরক্ষিত হয়েছে।`,
            icon: fs.existsSync(windowIconPath) ? windowIconPath : undefined,
          });
          notif.on("click", () => {
            shell.openPath(savedPath);
          });
          notif.show();
        }
      }
    });
  });

  const ipcToken = randomBytes(24).toString("hex");
  activeIpcToken = ipcToken;
  const [pdfPort, nextPort] = await Promise.all([
    startPdfBridge(ipcToken),
    getFreePort(),
  ]);

  const isDevMode =
    !app.isPackaged &&
    (process.argv.includes("--dev") || process.env.ELECTRON_DEV === "1");

  if (isDevMode) {
    nextBaseUrl = `http://localhost:${nextPort}`;
    const projectRoot = path.resolve(__dirname, "..");
    const nextBin = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
    nextProcess = spawn("node", [nextBin, "dev", "--webpack", "-p", String(nextPort)], {
      cwd: projectRoot,
      env: {
        ...process.env,
        NODE_ENV: "development",
        CPDS_DATA_DIR: dataDir,
        REPORT_STORAGE_DIR: reportsDir,
        CPDS_BACKUPS_DIR: backupsDir,
        CPDS_PDF_BRIDGE_URL: `http://127.0.0.1:${pdfPort}/render-pdf`,
        CPDS_IPC_TOKEN: ipcToken,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
  } else {
    nextBaseUrl = `http://127.0.0.1:${nextPort}`;
    const standaloneDir = getStandaloneDir();
    const serverEntry = path.join(standaloneDir, "server.js");

    if (!fs.existsSync(serverEntry)) {
      if (splashWindow && !splashWindow.isDestroyed()) {
        await splashWindow.loadURL(
          buildErrorDataUrl("সার্ভার ফাইল পাওয়া যায়নি", serverEntry)
        );
      } else {
        dialog.showErrorBox(
          "CPDS DEX চালু করা যায়নি",
          `সার্ভার ফাইল পাওয়া যায়নি:\n${serverEntry}`
        );
        app.quit();
      }
      return;
    }

    nextProcess = utilityProcess.fork(serverEntry, [], {
      cwd: standaloneDir,
      execArgv: ["--max-old-space-size=512"],
      env: {
        ...process.env,
        NODE_ENV: "production",
        HOSTNAME: "127.0.0.1",
        PORT: String(nextPort),
        CPDS_DATA_DIR: dataDir,
        REPORT_STORAGE_DIR: reportsDir,
        CPDS_BACKUPS_DIR: backupsDir,
        CPDS_MIGRATIONS_DIR: path.join(standaloneDir, "drizzle", "migrations"),
        CPDS_PDF_BRIDGE_URL: `http://127.0.0.1:${pdfPort}/render-pdf`,
        CPDS_IPC_TOKEN: ipcToken,
      },
      stdio: "pipe",
    });
  }

  let stderrLog = "";
  nextProcess.stdout?.on("data", (chunk) => {
    if (!app.isPackaged) {
      process.stdout.write(chunk);
    }
  });

  nextProcess.stderr?.on("data", (chunk) => {
    const text = chunk.toString();
    stderrLog += text;
    if (!app.isPackaged) {
      process.stderr.write(text);
    }
  });

  nextProcess.on("exit", (code) => {
    if (!isQuitting) {
      console.error(`Next.js process exited unexpectedly with code ${code}`);
    }
  });

  try {
    await waitForServer(nextBaseUrl, 45000);
    if (mainWindow && !mainWindow.isDestroyed()) {
      let isShown = false;
      const revealMainWindow = () => {
        if (isShown || !mainWindow || mainWindow.isDestroyed()) return;
        isShown = true;
        splashHandoffComplete = true;

        mainWindow.show();
        if (windowState.isMaximized) {
          mainWindow.maximize();
        }
        mainWindow.focus();

        if (splashWindow && !splashWindow.isDestroyed()) {
          splashWindow.removeAllListeners("closed");
          splashWindow.destroy();
          splashWindow = null;
        }
      };

      mainWindow.once("ready-to-show", revealMainWindow);
      await mainWindow.loadURL(`${nextBaseUrl}/dashboard`);
      setTimeout(revealMainWindow, 500);
    }
  } catch (err) {
    if (splashWindow && !splashWindow.isDestroyed()) {
      await splashWindow.loadURL(
        buildErrorDataUrl(
          err instanceof Error ? err.message : String(err),
          stderrLog
        )
      );
    } else {
      dialog.showErrorBox(
        "CPDS DEX চালু হতে ব্যর্থ হয়েছে",
        `${err instanceof Error ? err.message : String(err)}\n\n${stderrLog.slice(-600)}`
      );
      app.quit();
    }
  }
}

function normalizeReleaseNotes(rawNotes) {
  if (!rawNotes) return undefined;

  const stripHtml = (input) =>
    String(input)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

  if (typeof rawNotes === "string") {
    const cleaned = stripHtml(rawNotes);
    return cleaned.length > 0 ? cleaned : undefined;
  }

  if (Array.isArray(rawNotes)) {
    const parts = rawNotes
      .map((entry) => {
        if (!entry) return "";
        const header = entry.version ? `v${entry.version}` : "";
        const note = entry.note ? stripHtml(entry.note) : "";
        return [header, note].filter(Boolean).join("\n");
      })
      .filter(Boolean);
    return parts.length > 0 ? parts.join("\n\n") : undefined;
  }

  return undefined;
}

function broadcastUpdateState(patch) {
  updateState = {
    ...updateState,
    ...patch,
    currentVersion: app.getVersion(),
  };

  if (mainWindow && !mainWindow.isDestroyed()) {
    if (
      updateState.status === "downloading" &&
      typeof updateState.downloadPercent === "number"
    ) {
      mainWindow.setProgressBar(
        Math.max(0, Math.min(1, updateState.downloadPercent / 100))
      );
    } else if (
      updateState.status === "downloaded" ||
      updateState.status === "error" ||
      updateState.status === "not-available" ||
      updateState.status === "idle"
    ) {
      mainWindow.setProgressBar(-1);
    }

    mainWindow.webContents.send("desktop:update-state", updateState);
  }
}

function setupAutoUpdater() {
  if (!app.isPackaged || updateCheckInitialized) return;
  updateCheckInitialized = true;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    broadcastUpdateState({
      status: "checking",
      errorMessage: undefined,
      isManualCheck: isManualUpdateCheck,
    });
  });

  autoUpdater.on("update-available", (info) => {
    const manual = isManualUpdateCheck;
    isManualUpdateCheck = false;

    broadcastUpdateState({
      status: "available",
      availableVersion: info.version,
      releaseName: info.releaseName || `v${info.version}`,
      releaseDate: info.releaseDate,
      releaseNotes: normalizeReleaseNotes(info.releaseNotes),
      downloadPercent: 0,
      errorMessage: undefined,
      lastCheckedAt: new Date().toISOString(),
      isManualCheck: manual,
    });
  });

  autoUpdater.on("update-not-available", (info) => {
    const manual = isManualUpdateCheck;
    isManualUpdateCheck = false;

    broadcastUpdateState({
      status: "not-available",
      availableVersion: info?.version,
      errorMessage: undefined,
      lastCheckedAt: new Date().toISOString(),
      isManualCheck: manual,
    });
  });

  autoUpdater.on("download-progress", (progress) => {
    broadcastUpdateState({
      status: "downloading",
      downloadPercent: Math.round(progress.percent ?? 0),
      transferredBytes: progress.transferred,
      totalBytes: progress.total,
      bytesPerSecond: progress.bytesPerSecond,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    isManualUpdateCheck = false;

    broadcastUpdateState({
      status: "downloaded",
      availableVersion: info.version,
      releaseName: info.releaseName || `v${info.version}`,
      releaseDate: info.releaseDate,
      releaseNotes:
        normalizeReleaseNotes(info.releaseNotes) ?? updateState.releaseNotes,
      downloadPercent: 100,
      errorMessage: undefined,
      lastCheckedAt: new Date().toISOString(),
    });
  });

  autoUpdater.on("error", (err) => {
    console.error("[updater] Auto-update error:", err);
    const manual = isManualUpdateCheck;
    isManualUpdateCheck = false;

    broadcastUpdateState({
      status: "error",
      errorMessage: err instanceof Error ? err.message : String(err),
      lastCheckedAt: new Date().toISOString(),
      isManualCheck: manual,
    });
  });

  // Delay initial background check so app startup remains instant and offline-friendly
  setTimeout(() => {
    void autoUpdater.checkForUpdates().catch(() => {
      // Handled silently by error listener when offline
    });
  }, 5000);
}

async function checkForUpdatesManual() {
  if (!app.isPackaged) {
    broadcastUpdateState({
      status: "unsupported",
      lastCheckedAt: new Date().toISOString(),
      isManualCheck: true,
    });
    return;
  }

  setupAutoUpdater();
  isManualUpdateCheck = true;
  broadcastUpdateState({
    status: "checking",
    errorMessage: undefined,
    isManualCheck: true,
  });

  try {
    await autoUpdater.checkForUpdates();
  } catch {
    // Error listener broadcasts state to renderer
  }
}

app.whenReady().then(async () => {
  await createMainWindow();
  setupAutoUpdater();
});

app.on("window-all-closed", () => {
  app.quit();
});

function performGracefulShutdown() {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = (async () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.destroy();
      splashWindow = null;
    }

    if (nextBaseUrl) {
      const isDev =
        !app.isPackaged &&
        (process.argv.includes("--dev") || process.env.ELECTRON_DEV === "1");
      const shutdownTimeoutMs = isDev ? 15000 : 12000;
      let dbClosed = false;

      try {
        const res = await fetch(`${nextBaseUrl}/api/backup/auto`, {
          method: "POST",
          headers: {
            "x-cpds-shutdown": "1",
            "x-cpds-token": activeIpcToken ?? "",
          },
          signal: AbortSignal.timeout(shutdownTimeoutMs),
        });
        dbClosed = res.ok;
      } catch {
        // Backup or shutdown timed out; attempt a fast checkpoint-only close below
      }

      if (!dbClosed) {
        try {
          await fetch(`${nextBaseUrl}/api/backup/auto`, {
            method: "POST",
            headers: {
              "x-cpds-shutdown": "1",
              "x-cpds-skip-backup": "1",
              "x-cpds-token": activeIpcToken ?? "",
            },
            signal: AbortSignal.timeout(5000),
          });
        } catch {
          // Server already gone or unresponsive; proceed to cleanup
        }
      }
    }

    if (nextProcess) {
      const proc = nextProcess;
      nextProcess = null;
      if (process.platform === "win32" && proc.pid) {
        await new Promise((resolve) => {
          const killer = spawn(
            "taskkill",
            ["/pid", String(proc.pid), "/T", "/F"],
            { stdio: "ignore" }
          );
          killer.once("exit", resolve);
          killer.once("error", resolve);
        });
      } else {
        proc.kill();
      }
    }

    if (pdfServer) {
      pdfServer.close();
      pdfServer = null;
    }

    if (pdfWorkerWindow && !pdfWorkerWindow.isDestroyed()) {
      pdfWorkerWindow.destroy();
      pdfWorkerWindow = null;
    }
  })();

  return shutdownPromise;
}

app.on("before-quit", (event) => {
  if (isQuitting) return;
  isQuitting = true;

  event.preventDefault();
  void performGracefulShutdown().finally(() => {
    app.quit();
  });
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (isQuitting) return;
    app.quit();
  });
}
