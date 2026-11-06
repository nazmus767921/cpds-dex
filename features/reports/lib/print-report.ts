import { toast } from "sonner";

export async function printReportFile(
  url: string,
  body: Record<string, unknown>,
  formatName: string = "PDF"
): Promise<boolean> {
  const toastId = toast.loading(`প্রিন্ট করার জন্য ${formatName} তৈরি হচ্ছে...`);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(
        errorData.error || `প্রিন্ট ফাইল তৈরিতে সমস্যা হয়েছে (${res.status})`
      );
    }

    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);

    // Attempt direct print using an invisible iframe
    let printed = false;
    try {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "none";
      iframe.src = blobUrl;

      const cleanup = () => {
        setTimeout(() => {
          iframe.remove();
          window.URL.revokeObjectURL(blobUrl);
        }, 60000); // 1 minute buffer for print dialog
      };

      await new Promise<void>((resolve, reject) => {
        iframe.onload = () => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            printed = true;
            resolve();
          } catch (e) {
            reject(e);
          }
        };
        iframe.onerror = (e) => reject(e);
        document.body.appendChild(iframe);

        // Fallback safety timeout if onload doesn't fire for PDF MIME in some browsers
        setTimeout(() => {
          if (!printed) {
            resolve();
          }
        }, 3000);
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
