import { toast } from "sonner";

export async function downloadReportFile(
  url: string,
  body: Record<string, unknown>,
  fallbackFilename: string,
  formatName: string
): Promise<boolean> {
  const toastId = toast.loading(`${formatName} তৈরি হচ্ছে...`);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(
        errorData.error || `ডাউনলোড ব্যর্থ হয়েছে (${res.status})`
      );
    }

    const blob = await res.blob();
    let downloadFilename = fallbackFilename;
    const contentDisposition = res.headers.get("content-disposition");
    if (contentDisposition) {
      const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
      if (utf8Match && utf8Match[1]) {
        try {
          downloadFilename = decodeURIComponent(utf8Match[1]);
        } catch {
          // fallback
        }
      } else {
        const match = contentDisposition.match(/filename="([^"]+)"/i);
        if (match && match[1]) {
          downloadFilename = match[1];
        }
      }
    }

    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(blobUrl);

    toast.success(`${formatName} ডাউনলোড সম্পন্ন হয়েছে`, { id: toastId });
    return true;
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : `${formatName} ডাউনলোড ব্যর্থ হয়েছে`,
      { id: toastId }
    );
    return false;
  }
}
