/**
 * Utility to generate RFC 6266 and RFC 5987 compliant Content-Disposition header values.
 *
 * WHATWG Fetch Headers enforce ByteString values (character code <= 255).
 * Non-ASCII characters (e.g. Bengali Unicode characters such as 'নাজমুস_সাকিব')
 * must not appear raw in header strings, otherwise a TypeError is thrown:
 * "Cannot convert argument to a ByteString because the character at index ... is greater than 255".
 *
 * This utility safely encodes the filename for modern browsers using `filename*=UTF-8''...`
 * while providing an ASCII-only fallback in `filename="..."`.
 */

export function buildContentDisposition(
  filename: string,
  disposition: "attachment" | "inline" = "attachment"
): string {
  const cleanFilename = (filename || "download").trim();

  // Extract extension and base name
  const dotIndex = cleanFilename.lastIndexOf(".");
  const ext = dotIndex !== -1 ? cleanFilename.slice(dotIndex) : "";
  const baseName =
    dotIndex !== -1 ? cleanFilename.slice(0, dotIndex) : cleanFilename;

  // Sanitize ASCII fallback (0x20 to 0x7E, stripping quotes, slashes, and control chars)
  let asciiBase = baseName
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/["\\;]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/^[-_.]+|[-_.]+$/g, "");

  if (!asciiBase) {
    asciiBase = "report";
  }

  const asciiFilename = `${asciiBase}${ext}`;

  // RFC 5987 percent-encode for filename*=UTF-8''...
  // Also encode single quotes (%27) to avoid breaking the UTF-8'' format
  const encodedFilename = encodeURIComponent(cleanFilename).replace(/'/g, "%27");

  return `${disposition}; filename="${asciiFilename}"; filename*=UTF-8''${encodedFilename}`;
}
