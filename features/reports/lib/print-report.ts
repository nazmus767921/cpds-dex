import { toast } from "sonner";

export interface PrintReportOptions {
  method?: "POST" | "GET";
}

export interface PrintPreviewPayload {
  blobUrl: string;
  title: string;
  filename: string;
}

type PrintPreviewListener = (payload: PrintPreviewPayload) => void;

let previewListener: PrintPreviewListener | null = null;

export function subscribePrintPreview(
  listener: PrintPreviewListener
): () => void {
  previewListener = listener;
  return () => {
    if (previewListener === listener) {
      previewListener = null;
    }
  };
}

function extractFilenameFromHeaders(
  res: Response,
  fallback: string = "report.pdf"
): string {
  const contentDisposition = res.headers?.get?.("content-disposition");
  if (!contentDisposition) return fallback;

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // fall through
    }
  }

  const asciiMatch = contentDisposition.match(/filename="([^"]+)"/i);
  if (asciiMatch?.[1]) {
    return asciiMatch[1];
  }

  return fallback;
}

export async function printReportFile(
  url: string,
  body?: Record<string, unknown>,
  formatName: string = "PDF",
  options?: PrintReportOptions
): Promise<boolean> {
  const method = options?.method ?? "POST";
  const toastId = toast.loading(`প্রিন্ট করার জন্য ${formatName} তৈরি হচ্ছে...`);

  try {
    const fetchInit: RequestInit =
      method === "GET"
        ? { method: "GET" }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body ?? {}),
          };

    const res = await fetch(url, fetchInit);

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(
        errorData.error || `প্রিন্ট ফাইল তৈরিতে সমস্যা হয়েছে (${res.status})`
      );
    }

    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const filename = extractFilenameFromHeaders(res, "report.pdf");

    // If the global in-app Print Preview Dialog is mounted, open it so the user
    // gets a full multi-page A4 preview (especially important in Electron on Windows 11).
    if (previewListener) {
      toast.dismiss?.(toastId);
      previewListener({
        blobUrl,
        title: formatName,
        filename,
      });
      return true;
    }

    // Fallback when no preview dialog is mounted: attempt direct print via hidden iframe
    let printed = false;
    try {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "none";
      iframe.setAttribute?.("aria-hidden", "true");
      iframe.src = blobUrl;

      const cleanup = () => {
        setTimeout(() => {
          iframe.remove();
          window.URL.revokeObjectURL(blobUrl);
        }, 60000); // 1 minute buffer for print dialog
      };

      await new Promise<void>((resolve, reject) => {
        const fallbackTimer = setTimeout(() => {
          if (!printed) {
            resolve();
          }
        }, 3000);

        iframe.onload = () => {
          clearTimeout(fallbackTimer);
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            printed = true;
            resolve();
          } catch (e) {
            reject(e);
          }
        };
        iframe.onerror = (e) => {
          clearTimeout(fallbackTimer);
          reject(e);
        };
        document.body.appendChild(iframe);
      });

      cleanup();
    } catch {
      // Fallback: open in a new tab if iframe printing failed
      window.open(blobUrl, "_blank");
      toast.success("প্রিন্ট করতে নতুন ট্যাবে PDF খোলা হয়েছে", { id: toastId });
      return true;
    }

    if (printed) {
      toast.success("প্রিন্ট ডায়ালগ খোলা হয়েছে", { id: toastId });
    } else {
      // If iframe didn't throw but also didn't trigger
      window.open(blobUrl, "_blank");
      toast.success("প্রিন্ট করতে নতুন ট্যাবে PDF খোলা হয়েছে", { id: toastId });
    }

    return true;
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : `${formatName} প্রিন্ট করতে ব্যর্থ হয়েছে`,
      { id: toastId }
    );
    return false;
  }
}
