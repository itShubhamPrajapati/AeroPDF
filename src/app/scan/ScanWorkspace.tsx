"use client";

import { useEffect, useState, useRef } from "react";
import { usePdf } from "../context/PdfContext";
import {
  Camera,
  Cpu,
  Trash2,
  CheckCircle,
  Download,
  Zap,
  AlertCircle
} from "lucide-react";

export default function ScanWorkspace() {
  const {
    isProcessing,
    processingStep,
    processedFile,
    scansToPdf,
    resetWorkspace
  } = usePdf();

  const [scans, setScans] = useState<string[]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isMirrored, setIsMirrored] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize camera stream
  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      setIsInitializing(true);
      setCameraError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Camera connection failed:", err);
        if (active) {
          setCameraError(
            "Could not access video devices. Please verify camera permissions in your system settings."
          );
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Frame Capture logic
  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      // If mirrored option is toggled, draw the canvas mirrored
      if (isMirrored) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      setScans((prev) => [...prev, dataUrl]);
    }
  };

  const deleteScan = (index: number) => {
    setScans((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleGeneratePdf = () => {
    if (scans.length === 0) return;
    scansToPdf(scans);
  };

  const clearAllScans = () => {
    setScans([]);
    resetWorkspace();
  };

  return (
    <div className="w-full">
      {/* 1. Loader / Initializing */}
      {isInitializing && (
        <div className="py-20 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-[#00C6FF]/20 border-t-[#00C6FF] animate-spin"></div>
            <Camera className="absolute h-5 w-5 text-[#00C6FF]" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            Configuring Video Stream...
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-xs bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            Requesting hardware permission...
          </p>
        </div>
      )}

      {/* 2. Camera Access Error state */}
      {cameraError && !isInitializing && (
        <div className="py-12 px-6 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-rose-500/20 rounded-3xl backdrop-blur-md">
          <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-6 shadow-lg">
            <AlertCircle className="h-6 w-6 text-rose-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            Camera Connection Failed
          </h3>
          <p className="text-zinc-400 text-xs max-w-md leading-relaxed mb-6">
            {cameraError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-zinc-900 border border-[#ffffff15] text-white hover:bg-zinc-800 text-xs font-medium transition-colors"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 3. Generating PDF / Processing status */}
      {isProcessing && (
        <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-[#00C6FF]/20 border-t-[#00C6FF] animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-[#00C6FF]" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            Compiling scanned PDF...
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {processingStep}
          </p>
        </div>
      )}

      {/* 4. Active Camera Workspace */}
      {!isInitializing && !cameraError && !isProcessing && !processedFile && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Top Bar Controls */}
          <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
            <div className="flex items-center gap-4 text-left">
              <div className="h-12 w-12 rounded-xl bg-[#00C6FF]/10 border border-[#00C6FF]/20 flex items-center justify-center">
                <Camera className="h-6 w-6 text-[#00C6FF]" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Document Camera</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {scans.length} page{scans.length !== 1 && "s"} captured
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMirrored(!isMirrored)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                  isMirrored
                    ? "bg-[#00C6FF]/10 border-[#00C6FF]/35 text-[#00C6FF]"
                    : "bg-zinc-900/40 border-[#ffffff15] text-zinc-300 hover:text-white"
                }`}
              >
                Mirror Feed
              </button>
              {scans.length > 0 && (
                <button
                  onClick={clearAllScans}
                  className="text-xs text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Live Camera Feed Panel */}
          <div className="relative w-full max-w-lg mx-auto rounded-3xl border border-white/[0.08] bg-zinc-950/40 overflow-hidden shadow-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className={`w-full aspect-[4/3] object-cover bg-black ${isMirrored ? "scale-x-[-1]" : ""}`}
            />

            {/* Shutter Overlay Button */}
            <div className="absolute bottom-6 left-0 right-0 flex justify-center pointer-events-none">
              <button
                type="button"
                onClick={captureFrame}
                className="pointer-events-auto h-16 w-16 rounded-full bg-white border-4 border-zinc-400/30 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl group/shutter"
                title="Capture Page Scan"
              >
                <div className="h-10 w-10 rounded-full bg-white group-hover/shutter:bg-zinc-100 border border-zinc-200 shadow-inner" />
              </button>
            </div>
          </div>

          {/* Horizontal Gallery of captured scans */}
          {scans.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider text-left">
                Page Captures
              </div>
              <div className="flex gap-4 overflow-x-auto py-3 px-2 bg-zinc-950/30 border border-white/[0.04] rounded-2xl shadow-inner scrollbar-thin">
                {scans.map((scan, index) => (
                  <div
                    key={index}
                    className="relative flex-shrink-0 h-24 w-32 border border-white/10 rounded-xl overflow-hidden group shadow-md"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={scan}
                      alt={`Scan Page ${index + 1}`}
                      className="w-full h-full object-cover select-none pointer-events-none"
                    />
                    <button
                      onClick={() => deleteScan(index)}
                      className="absolute top-1.5 right-1.5 h-6 w-6 bg-red-600/90 text-white rounded-lg flex items-center justify-center hover:bg-red-700 transition-colors shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete this capture"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 bg-black/60 px-1.5 py-0.5 rounded text-[9px] font-bold font-mono text-zinc-200 border border-white/[0.08]">
                      Page {index + 1}
                    </span>
                  </div>
                ))}
              </div>

              {/* Generate PDF Button */}
              <button
                onClick={handleGeneratePdf}
                className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Generate PDF & Download
              </button>
            </div>
          )}

          {/* Empty / Capture hints panel */}
          {scans.length === 0 && (
            <div className="p-8 rounded-2xl bg-zinc-950/20 border border-white/[0.04] text-center space-y-3">
              <div className="h-9 w-9 rounded-full bg-[#00C6FF]/10 flex items-center justify-center mx-auto text-[#00C6FF]">
                <Zap className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-medium text-white text-sm">Capture Scans to Begin</h4>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto leading-relaxed">
                  Position your document page in front of the lens and tap the shutter button to snap it.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Complete / Download panel */}
      {processedFile && !isProcessing && (
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-white text-sm">Scanned PDF Generated!</h4>
            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
              Your {scans.length} page captures have been compiled successfully inside the client sandbox.
            </p>
            <p className="text-[10px] text-zinc-500 truncate max-w-xs pt-1 font-mono">
              File: {processedFile.name}
            </p>
          </div>
          <div className="flex gap-3 w-full justify-center">
            <button
              onClick={() => {
                const element = document.createElement("a");
                const fileObj = new Blob([processedFile.buffer as unknown as BlobPart], { type: 'application/pdf' });
                element.href = URL.createObjectURL(fileObj);
                element.download = processedFile.name;
                document.body.appendChild(element);
                element.click();
                document.body.removeChild(element);
              }}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-colors shadow-lg shadow-[#007AFF]/25"
            >
              <Download className="h-4 w-4" />
              Download Scanned PDF
            </button>
            <button
              onClick={clearAllScans}
              className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white transition-colors"
            >
              Reset Workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
