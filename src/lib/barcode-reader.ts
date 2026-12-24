/**
 * Reads barcodes and square codes from camera frames or photos, on the
 * phone itself (no upload). Loaded only when the camera is opened, so the
 * rest of the app stays light. The decoder file is served from our own
 * site, not a third-party CDN.
 */

import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith(".wasm") ? wasmUrl : prefix + path,
  },
});

const OPTIONS: ReaderOptions = {
  formats: ["DataMatrix", "QRCode", "EAN13", "EAN8", "UPCA", "UPCE", "Code128", "DataBarExp"],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  maxNumberOfSymbols: 4,
  // GS1 codes come back as "(01)...(17)...", which src/core understands.
  textMode: "HRI",
};

/** Every code found in the image, as text. Empty when none was found. */
export async function readCodes(input: ImageData | Blob): Promise<string[]> {
  const results = await readBarcodes(input, OPTIONS);
  return results.filter((r) => r.isValid && r.text).map((r) => r.text);
}
