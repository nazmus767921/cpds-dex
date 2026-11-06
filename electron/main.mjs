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
} from "electron";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow = null;
let nextProcess = null;
let nextBaseUrl = null;
let pdfServer = null;
let pdfWorkerWindow = null;
let pdfRenderQueue = Promise.resolve();
let isQuitting = false;

// Optimize Chromium performance for low-end Windows laptops
app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
app.commandLine.appendSwitch("enable-low-end-device-mode");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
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

function getLogoDataUrl() {
  try {
    const iconPath = path.join(__dirname, "icon.png");
    if (fs.existsSync(iconPath)) {
      const b64 = fs.readFileSync(iconPath).toString("base64");
      return `data:image/png;base64,${b64}`;
    }
  } catch {
    // fallback if icon missing
  }
  return null;
}

function buildLoadingDataUrl() {
  const logoUrl = getLogoDataUrl();
  const badgeHtml = logoUrl
    ? `<img src="${logoUrl}" alt="CPDS DEX" class="badge-img" />`
    : `<div class="badge">CPDS</div>`;

  const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8" />
<title>CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ</title>
<style>
  body {
    margin: 0;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fafafa;
    color: #171717;
    font-family: "Segoe UI", "Nirmala UI", sans-serif;
  }
  .box {
    border: 1px solid #e5e5e5;
    background: #ffffff;
    border-radius: 8px;
    padding: 28px 36px;
    text-align: center;
    max-width: 360px;
  }
  .badge {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    background: #0d7a94;
    color: #ffffff;
    font-weight: 700;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;
  }
  .badge-img {
    width: 56px;
    height: 56px;
    border-radius: 8px;
    border: 1px solid #e5e5e5;
    object-fit: cover;
    display: inline-block;
    margin-bottom: 12px;
  }
  h1 {
    font-size: 16px;
    margin: 0 0 4px 0;
    line-height: 1.55;
  }
  .sub {
    font-size: 13px;
    font-weight: 600;
    color: #0d7a94;
    margin: 0 0 8px 0;
    line-height: 1.55;
  }
  p {
    font-size: 13px;
    color: #525252;
    margin: 0;
    line-height: 1.55;
  }
</style>
</head>
<body>
  <div class="box">
    ${badgeHtml}
    <h1>CPDS DEX</h1>
    <div class="sub">চন্দ্রপাড়া পাক দরবার শরীফ</div>
    <p>অফলাইন ডাটাবেজ ও সিস্টেম প্রস্তুত হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...</p>
  </div>
</body>
</html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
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
      // 8mm = 0.315 inches
      const pdfBuffer = await pdfWin.webContents.printToPDF({
        pageSize: "A4",
        printBackground: true,
        margins: {
          marginType: "custom",
          top: 0.315,
          bottom: 0.315,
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
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createMainWindow() {
  const userDataDir = app.getPath("userData");
  const dataDir = path.join(userDataDir, "pgdata");
  const reportsDir = path.join(userDataDir, "reports");
  const backupsDir = path.join(app.getPath("documents"), "CPDS Backups");

  await fs.promises.mkdir(dataDir, { recursive: true });
  await fs.promises.mkdir(reportsDir, { recursive: true });
  await fs.promises.mkdir(backupsDir, { recursive: true });

  setupApplicationMenu(backupsDir);

  const windowIconPath = path.join(__dirname, "icon.ico");

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: "CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ",
    icon: fs.existsSync(windowIconPath) ? windowIconPath : undefined,
    backgroundColor: "#fafafa",
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: true,
    },
  });

  await mainWindow.loadURL(buildLoadingDataUrl());

  const ipcToken = randomBytes(24).toString("hex");
  const [pdfPort, nextPort] = await Promise.all([
    startPdfBridge(ipcToken),
    getFreePort(),
  ]);

  const standaloneDir = getStandaloneDir();
  const serverEntry = path.join(standaloneDir, "server.js");

  if (!fs.existsSync(serverEntry)) {
    dialog.showErrorBox(
      "CPDS DEX চালু করা যায়নি",
      `সার্ভার ফাইল পাওয়া যায়নি:\n${serverEntry}`
    );
    app.quit();
    return;
  }

  nextBaseUrl = `http://127.0.0.1:${nextPort}`;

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

  let stderrLog = "";
  nextProcess.stderr?.on("data", (chunk) => {
    stderrLog += chunk.toString();
  });

  try {
    await waitForServer(nextBaseUrl, 45000);
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(`${nextBaseUrl}/dashboard`);
    }
  } catch (err) {
    dialog.showErrorBox(
      "CPDS DEX চালু হতে ব্যর্থ হয়েছে",
      `${err instanceof Error ? err.message : String(err)}\n\n${stderrLog.slice(-600)}`
    );
    app.quit();
  }
}

app.whenReady().then(createMainWindow);

app.on("window-all-closed", () => {
  app.quit();
});

app.on("before-quit", (event) => {
  if (isQuitting) return;
  isQuitting = true;

  if (nextBaseUrl) {
    event.preventDefault();
    fetch(`${nextBaseUrl}/api/backup/auto`, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
    })
      .catch(() => {})
      .finally(() => {
        if (nextProcess) {
          nextProcess.kill();
          nextProcess = null;
        }
        if (pdfServer) {
          pdfServer.close();
          pdfServer = null;
        }
        if (pdfWorkerWindow && !pdfWorkerWindow.isDestroyed()) {
          pdfWorkerWindow.destroy();
          pdfWorkerWindow = null;
        }
        app.quit();
      });
  }
});
