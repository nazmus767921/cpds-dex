export interface PdfRenderOptions {
  timeoutMs?: number;
}

/**
 * Renders an HTML string into an A4 PDF buffer.
 *
 * Inside the Electron desktop shell (`CPDS_PDF_BRIDGE_URL` set), HTML is
 * rendered via Electron's built-in Chromium `webContents.printToPDF`, avoiding
 * any separate browser installation. Outside Electron (unit tests, CLI
 * scripts), it falls back to Playwright headless Chromium.
 */
export async function renderHtmlToPdf(
  html: string,
  options: PdfRenderOptions = {}
): Promise<Buffer> {
  const timeoutMs = options.timeoutMs ?? 30000;
  const bridgeUrl = process.env.CPDS_PDF_BRIDGE_URL;

  if (bridgeUrl) {
    const res = await fetch(bridgeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "x-cpds-token": process.env.CPDS_IPC_TOKEN ?? "",
      },
      body: html,
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Electron PDF bridge failed (${res.status}): ${detail || res.statusText}`
      );
    }

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  const playwrightPkg = "playwright";
  const { chromium } = await import(
    /* webpackIgnore: true */ /* turbopackIgnore: true */ playwrightPkg
  );
  let browser = null;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });

    const page = await browser.newPage();
    await page.setContent(html, {
      waitUntil: "networkidle",
      timeout: timeoutMs,
    });

    const pdfUint8Array = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "8mm",
        bottom: "5mm",
        left: "8mm",
        right: "8mm",
      },
    });

    return Buffer.from(pdfUint8Array);
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
