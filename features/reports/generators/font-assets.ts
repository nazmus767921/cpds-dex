import fs from "node:fs";
import path from "node:path";

export interface BornomalaFontFaces {
  regularBase64: string;
  boldBase64: string;
  fontFaceCss: string;
}

let cachedFontFaces: BornomalaFontFaces | null = null;

/**
 * Loads the bundled Bornomala TTF font files from public/fonts/bornomala/,
 * encodes them as base64, and constructs the inline @font-face CSS.
 */
export function getBornomalaFontFaces(): BornomalaFontFaces {
  if (cachedFontFaces) {
    return cachedFontFaces;
  }

  const fontsDir = path.join(process.cwd(), "public", "fonts", "bornomala");
  const regularPath = path.join(fontsDir, "Bornomala-Regular.ttf");
  const boldPath = path.join(fontsDir, "Bornomala-Bold.ttf");

  const regularBuffer = fs.readFileSync(regularPath);
  const boldBuffer = fs.readFileSync(boldPath);

  const regularBase64 = regularBuffer.toString("base64");
  const boldBase64 = boldBuffer.toString("base64");

  const fontFaceCss = `
@font-face {
  font-family: 'Bornomala';
  src: url('data:font/truetype;charset=utf-8;base64,${regularBase64}') format('truetype');
  font-weight: 400;
  font-style: normal;
}

@font-face {
  font-family: 'Bornomala';
  src: url('data:font/truetype;charset=utf-8;base64,${boldBase64}') format('truetype');
  font-weight: 700;
  font-style: normal;
}
`.trim();

  cachedFontFaces = {
    regularBase64,
    boldBase64,
    fontFaceCss,
  };

  return cachedFontFaces;
}
