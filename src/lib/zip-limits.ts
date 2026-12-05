import JSZip, { type JSZipObject, type JSZipStreamHelper } from "jszip";
import { PayloadTooLargeError } from "@/lib/errors";
import { invalidDocx } from "@/lib/import-rules";

export const MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
export const MAX_ZIP_ENTRIES = 1000;

const tooLarge = () =>
  new PayloadTooLargeError("This file expands to more than 20 MB and cannot be imported");

/** jszip keeps the central directory's declared size here; it has no public accessor. */
const declaredSize = (entry: JSZipObject) =>
  (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;

/** Inflates an entry only to count it, stopping as soon as the budget is exceeded. */
function inflatedSize(entry: JSZipObject, budget: number) {
  return new Promise<number>((resolve, reject) => {
    let total = 0;
    // Documented jszip API that its type definitions omit.
    const { internalStream } = entry as unknown as {
      internalStream: (type: "uint8array") => JSZipStreamHelper<Uint8Array>;
    };
    const stream = internalStream.call(entry, "uint8array");
    stream
      .on("data", (chunk) => {
        total += chunk.length;
        if (total > budget) {
          stream.pause();
          reject(tooLarge());
        }
      })
      .on("error", () => reject(invalidDocx()))
      .on("end", () => resolve(total))
      .resume();
  });
}

/** Guards against decompression bombs before the file reaches the converter. */
export async function assertSafeZip(bytes: Uint8Array) {
  // Reads the central directory only; nothing is inflated yet.
  const zip = await JSZip.loadAsync(bytes).catch(() => {
    throw invalidDocx();
  });
  const entries = Object.values(zip.files);
  const declared = entries.reduce((sum, entry) => sum + declaredSize(entry), 0);
  if (entries.length > MAX_ZIP_ENTRIES || declared > MAX_UNCOMPRESSED_BYTES) throw tooLarge();

  // Declared sizes can lie, so also count what actually comes out.
  let remaining = MAX_UNCOMPRESSED_BYTES;
  for (const entry of entries) {
    if (!entry.dir) remaining -= await inflatedSize(entry, remaining);
  }
}
