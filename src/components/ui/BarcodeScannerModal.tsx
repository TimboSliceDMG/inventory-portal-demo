import React, { useEffect, useRef, useState } from 'react';
import type { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, Keyboard, ScanLine, X } from 'lucide-react';
import { parseFedExBarcode } from '../../lib/fedexBarcode';

interface BarcodeScannerModalProps {
  title?: string;
  subtitle?: string;
  onDetected: (trackingNumber: string, rawCode: string) => void;
  onClose: () => void;
}

const SCANNER_ELEMENT_ID = 'CoreSync-fedex-barcode-reader';

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  title = 'Scan FedEx Label',
  subtitle = 'Use your camera or a USB/Bluetooth barcode scanner to capture a FedEx tracking number.',
  onDetected,
  onClose,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [parsedPreview, setParsedPreview] = useState<{
    trackingNumber: string;
    format: string;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const detectedOnceRef = useRef(false);

  const stopCamera = async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Ignore teardown errors
      }
    }
    setCameraActive(false);
  };

  useEffect(() => {
    inputRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      void stopCamera();
    };
  }, [onClose]);

  const handleSuccess = (rawText: string) => {
    if (detectedOnceRef.current) return;
    const parsed = parseFedExBarcode(rawText);
    if (!parsed.trackingNumber) return;
    detectedOnceRef.current = true;
    void stopCamera();
    onDetected(parsed.trackingNumber, parsed.raw);
  };

  const startCamera = async () => {
    setCameraError(null);
    detectedOnceRef.current = false;
    try {
      const { Html5Qrcode: Html5QrcodeClass, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      const scanner = new Html5QrcodeClass(SCANNER_ELEMENT_ID, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.PDF_417,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.DATA_MATRIX,
        ],
        verbose: false,
      });
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 12,
          qrbox: { width: 300, height: 140 },
          aspectRatio: 1.6,
        },
        (decodedText) => {
          handleSuccess(decodedText);
        },
        () => {
          // Per-frame scan miss is normal
        }
      );
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}. You can still scan with a USB/Bluetooth scanner or paste the barcode below.`
          : 'Camera unavailable. Use a USB scanner or paste the tracking number below.'
      );
    }
  };

  const handleManualChange = (val: string) => {
    setManualInput(val);
    if (val.trim().length >= 10) {
      const parsed = parseFedExBarcode(val);
      setParsedPreview({ trackingNumber: parsed.trackingNumber, format: parsed.format });
    } else {
      setParsedPreview(null);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleSuccess(manualInput);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">{title}</h2>
              <p className="text-[11px] text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close scanner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* USB / Bluetooth Scanner or Manual Paste */}
          <form
            onSubmit={handleManualSubmit}
            className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5"
          >
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <Keyboard className="h-3.5 w-3.5" />
              USB / Handheld Scanner Ready (or Paste Barcode)
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={manualInput}
                onChange={(e) => handleManualChange(e.target.value)}
                placeholder="Scan FedEx barcode now or type tracking #..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
              >
                Use
              </button>
            </div>
            {parsedPreview && (
              <div className="mt-2 flex items-center gap-2 text-[11px] text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Extracted FedEx #: <strong className="font-mono">{parsedPreview.trackingNumber}</strong>{' '}
                  ({parsedPreview.format})
                </span>
              </div>
            )}
          </form>

          {/* Camera Scanner */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Camera className="h-3.5 w-3.5 text-slate-400" />
                Phone / Tablet / Webcam Scanner
              </span>
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Start Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                >
                  Stop Camera
                </button>
              )}
            </div>

            <div
              id={SCANNER_ELEMENT_ID}
              className={`overflow-hidden rounded-xl bg-slate-950 ${
                cameraActive ? 'min-h-[220px] border border-sky-500/40' : 'h-0'
              }`}
            />

            {!cameraActive && !cameraError && (
              <p className="text-[11px] text-slate-500">
                Tap <strong>Start Camera</strong> and point at the FedEx 1D barcode or 2D label.
                The 12-digit or 15-digit tracking number is extracted automatically.
              </p>
            )}

            {cameraError && (
              <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {cameraError}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
