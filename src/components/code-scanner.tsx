import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { bestCode, type ScannedCode } from "@/core";
import { btnGhost, btnSizes } from "@/lib/button-styles";
import { errorClass, hintClass } from "@/components/form-styles";

type Reader = (input: ImageData | Blob) => Promise<string[]>;

/** Loads the decoder once, only when someone actually scans. */
let readerPromise: Promise<Reader> | null = null;
function loadReader(): Promise<Reader> {
  readerPromise ??= import("@/lib/barcode-reader").then((m) => m.readCodes);
  return readerPromise;
}

/** How often a camera frame is checked. Low-end phones need the breathing room. */
const SCAN_EVERY_MS = 300;
/**
 * Frames wider than this are shrunk before decoding. Kept high because the
 * codes on medicine packs are small: tests with real packs showed a QR or
 * barcode stops reading once it has fewer than about 3 pixels per line.
 */
const MAX_FRAME_WIDTH = 1920;
/** After this long without a read, suggest a photo instead. */
const HELP_AFTER_MS = 8000;

type CameraState = "closed" | "starting" | "scanning";

interface Props {
  /** Called with a code we can use (GS1 data or a barcode number). */
  onCode: (code: ScannedCode) => void;
}

/**
 * Phone camera scanning for any code on a pack: GS1 DataMatrix, ordinary
 * barcodes and QR codes. A photo works too, for phones whose browser
 * can't stream the camera. Everything is decoded on the device.
 */
export function CodeScanner({ onCode }: Props) {
  const [camera, setCamera] = useState<CameraState>("closed");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const helpTimerRef = useRef<number | null>(null);
  const frameRef = useRef(0);
  const photoRef = useRef<HTMLInputElement>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (helpTimerRef.current !== null) window.clearTimeout(helpTimerRef.current);
    timerRef.current = null;
    helpTimerRef.current = null;
    setSlow(false);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera("closed");
  }, []);

  useEffect(() => stop, [stop]);

  /** Returns true when a usable code was found and handed over. */
  const handleTexts = useCallback(
    (texts: string[]): boolean => {
      const code = bestCode(texts);
      if (code === null) return false;
      if (code.kind === "unknown") {
        setMessage({
          error: true,
          text: "Found a code, but it doesn't carry product details. Try another code on the pack, or type the details below.",
        });
        return false;
      }
      setMessage(null);
      onCode(code);
      return true;
    },
    [onCode],
  );

  const scanLoop = useCallback(
    async (read: Reader, canvas: HTMLCanvasElement) => {
      const video = videoRef.current;
      if (!video || !streamRef.current) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        // Every other frame, read only the middle of the picture (inside the
        // guide box) at full detail, so a small code gets every pixel.
        const centre = frameRef.current++ % 2 === 1;
        const sw = centre ? video.videoWidth * 0.64 : video.videoWidth;
        const sh = centre ? video.videoHeight * 0.64 : video.videoHeight;
        const sx = (video.videoWidth - sw) / 2;
        const sy = (video.videoHeight - sh) / 2;
        const scale = Math.min(1, MAX_FRAME_WIDTH / sw);
        canvas.width = Math.round(sw * scale);
        canvas.height = Math.round(sh * scale);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          try {
            const texts = await read(ctx.getImageData(0, 0, canvas.width, canvas.height));
            if (handleTexts(texts)) {
              stop();
              return;
            }
          } catch {
            // One bad frame is not worth stopping for.
          }
        }
      }
      if (streamRef.current) {
        timerRef.current = window.setTimeout(() => void scanLoop(read, canvas), SCAN_EVERY_MS);
      }
    },
    [handleTexts, stop],
  );

  const openCamera = async () => {
    setMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage({
        error: true,
        text: "This browser can't open the camera here. Use a photo instead.",
      });
      return;
    }
    setCamera("starting");
    try {
      const [read, stream] = await Promise.all([
        loadReader(),
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        }),
      ]);
      streamRef.current = stream;
      // Phones: keep refocusing as the pack moves closer. Ignored where unsupported.
      const [track] = stream.getVideoTracks();
      track
        ?.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] })
        .catch(() => undefined);
      const video = videoRef.current;
      if (!video) {
        stop();
        return;
      }
      video.srcObject = stream;
      await video.play();
      setCamera("scanning");
      frameRef.current = 0;
      helpTimerRef.current = window.setTimeout(() => setSlow(true), HELP_AFTER_MS);
      void scanLoop(read, document.createElement("canvas"));
    } catch (err) {
      stop();
      const name = err instanceof DOMException ? err.name : "";
      setMessage({
        error: true,
        text:
          name === "NotAllowedError"
            ? "Camera access was blocked. Allow the camera for this site in your browser settings, or use a photo."
            : name === "NotFoundError"
              ? "No camera found. Use a photo instead."
              : "We couldn't open the camera. Use a photo instead.",
      });
    }
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const read = await loadReader();
      const texts = await read(file);
      if (texts.length === 0) {
        setMessage({
          error: true,
          text: "No code found in that photo. Hold the phone closer so the code fills more of the picture.",
        });
      } else {
        handleTexts(texts);
      }
    } catch {
      setMessage({ error: true, text: "We couldn't read that photo. Try another one." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className={camera === "closed" ? "hidden" : "mt-3"}>
        <div className="relative overflow-hidden rounded-xl border border-border bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="Camera view"
            className="block aspect-[4/3] w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[18%] rounded-lg border-2 border-accent/80"
          />
        </div>
        <p role="status" className={hintClass}>
          {camera === "starting"
            ? "Opening the camera..."
            : "Put the code inside the box and hold steady until the picture is sharp."}
        </p>
        {slow && (
          <p role="status" className={hintClass}>
            Not reading? The code may be too small or blurry for this camera. Laptop cameras usually
            can't focus up close. Tap "Use a photo" and take a sharp, close photo of the code with
            your phone instead.
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {camera === "closed" ? (
          <button
            type="button"
            onClick={() => void openCamera()}
            className={`w-full sm:w-auto ${btnGhost} ${btnSizes.sm}`}
          >
            Scan with camera
          </button>
        ) : (
          <button
            type="button"
            onClick={stop}
            className={`w-full sm:w-auto ${btnGhost} ${btnSizes.sm}`}
          >
            Stop camera
          </button>
        )}
        <button
          type="button"
          onClick={() => photoRef.current?.click()}
          disabled={busy}
          className={`w-full sm:w-auto ${btnGhost} ${btnSizes.sm}`}
        >
          {busy ? "Reading photo..." : "Use a photo"}
        </button>
        <input
          ref={photoRef}
          type="file"
          accept="image/*"
          onChange={(e) => void onPhoto(e)}
          className="hidden"
          aria-label="Photo of the code"
        />
      </div>

      {message && (
        <p role="status" className={message.error ? errorClass : hintClass}>
          {message.text}
        </p>
      )}
    </div>
  );
}
