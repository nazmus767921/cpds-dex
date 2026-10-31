import JSZip from "jszip";

export interface ZipFileInput {
  filename: string;
  content: Buffer | Uint8Array | string;
}

/**
 * Creates a standard zip archive buffer containing the provided files.
 */
export async function createZipArchive(
  files: ZipFileInput[]
): Promise<Buffer> {
  const zip = new JSZip();

  for (const file of files) {
    zip.file(file.filename, file.content, { binary: true });
  }

  const content = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: {
      level: 6,
    },
  });

  return content;
}
