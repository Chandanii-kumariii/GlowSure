"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, Upload, X, AlertCircle } from "lucide-react";

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (payload: string) => void;
}

export function QrScannerModal({ open, onClose, onDetected }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCameraActive(false);
      setError(null);
      return;
    }

    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError("Camera access is not available in this browser. Upload a QR image instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
          scanFrame();
        }
      } catch {
        setError("Camera permission denied or no camera found. You can upload a QR image below.");
      }
    }

    function scanFrame() {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imageData.data, imageData.width, imageData.height);
          if (qr?.data) {
            onDetected(qr.data);
            onClose();
            return;
          }
        }
      }
      rafId = requestAnimationFrame(scanFrame);
    }

    startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [open, onClose, onDetected]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height);
        if (qr?.data) {
          onDetected(qr.data);
          onClose();
        } else {
          setError("Could not detect a valid QR code in that image. Try a clearer photo or PNG/SVG.");
        }
      };
      img.onerror = () => setError("Unable to read image file.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#292323]/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#F0D8D6] max-w-md w-full overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F0D8D6]">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#C77D83]" />
            <h3 className="font-semibold text-[#292323]">Scan GlowSure QR Code</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-lg text-[#8C7777] hover:bg-[#F8E8E6] hover:text-[#C77D83]"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-[#292323] aspect-[4/3] flex items-center justify-center">
            <video
              ref={videoRef}
              className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
              playsInline
              muted
            />
            {!cameraActive && (
              <div className="text-center px-6 text-white/80 text-sm">
                <Camera className="w-8 h-8 mx-auto mb-2 opacity-70" />
                Initializing camera... or upload a QR image below.
              </div>
            )}
            <div className="pointer-events-none absolute inset-8 border-2 border-[#DFA6A5] rounded-xl" />
          </div>
          <canvas ref={canvasRef} className="hidden" />

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{error}</span>
            </div>
          )}

          <label className="flex min-h-[48px] items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border border-dashed border-[#DFA6A5] bg-[#FFF9F7] hover:bg-[#F8E8E6] text-[#C77D83] text-sm font-medium cursor-pointer transition-colors">
            <Upload className="w-4 h-4 shrink-0" />
            <span>Take Photo or Upload QR Image</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
