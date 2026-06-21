"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import * as pdfjsLib from "pdfjs-dist";
import {
  Upload,
  CheckCircle,
  Download,
  FileUp,
  Signature,
  Cpu,
  RotateCcw,
  Check,
  Trash2
} from "lucide-react";
import { toast } from "sonner";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

function trimCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let minX = width, minY = height, maxX = 0, maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return null;

  const padding = 6;
  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(width, maxX + padding);
  maxY = Math.min(height, maxY + padding);

  const trimmedWidth = maxX - minX;
  const trimmedHeight = maxY - minY;

  const trimmedCanvas = document.createElement("canvas");
  trimmedCanvas.width = trimmedWidth;
  trimmedCanvas.height = trimmedHeight;
  const trimmedCtx = trimmedCanvas.getContext("2d");
  if (!trimmedCtx) return null;

  trimmedCtx.drawImage(
    canvas,
    minX,
    minY,
    trimmedWidth,
    trimmedHeight,
    0,
    0,
    trimmedWidth,
    trimmedHeight
  );

  return trimmedCanvas;
}

export default function SignWorkspace() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    signPdf,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;

  // Sign states
  const [signaturePng, setSignaturePng] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("aeropdf_saved_signature");
      if (stored) {
        setTimeout(() => {
          setSavedSignature(stored);
        }, 0);
      }
    }
  }, []);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfOriginalSize, setPdfOriginalSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  // Drawing Pad configurations
  const [inkColor, setInkColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  // Drag & Place overlay states
  const [sigPosition, setSigPosition] = useState({ x: 40, y: 40 });
  const [sigSize, setSigSize] = useState({ width: 150, height: 75 });
  const [isDraggingSig, setIsDraggingSig] = useState(false);
  const [isResizingSig, setIsResizingSig] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const sigStartPos = useRef({ x: 0, y: 0 });
  const sigStartSize = useRef({ width: 0, height: 0 });

  // Initialize Drawing Canvas size and scaling
  useEffect(() => {
    if (activeFile && !signaturePng) {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const initCanvas = () => {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.scale(2, 2);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.lineWidth = lineWidth;
          ctx.strokeStyle = inkColor;
        }
      };

      const timer = setTimeout(initCanvas, 50);
      return () => clearTimeout(timer);
    }
  }, [activeFile, signaturePng, lineWidth, inkColor]);

  const isPositionInitialized = useRef(false);

  // Load PDF document on import
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!activeFile) {
        setPdfDoc(null);
        setSignaturePng(null);
        setHasDrawn(false);
        isPositionInitialized.current = false;
        return;
      }

      setIsLoadingPdf(true);
      const loadDoc = async () => {
        try {
          const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(activeFile.arrayBuffer.slice(0)) });
          const doc = await loadingTask.promise;
          setPdfDoc(doc);
        } catch (error) {
          console.error("Error loading PDF via pdfjs:", error);
        } finally {
          setIsLoadingPdf(false);
        }
      };

      loadDoc();
    }, 0);

    return () => clearTimeout(timer);
  }, [activeFile]);

  // Render first page preview when PDF is loaded and displaySize calculated
  useEffect(() => {
    let active = true;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      if (!pdfDoc || !pdfCanvasRef.current || !signaturePng) return;

      try {
        const page = await pdfDoc.getPage(1);
        const originalViewport = page.getViewport({ scale: 1.0 });
        setPdfOriginalSize({ width: originalViewport.width, height: originalViewport.height });

        const workspaceWidth = Math.min(600, window.innerWidth - 48);
        const scale = workspaceWidth / originalViewport.width;
        const viewport = page.getViewport({ scale });

        setDisplaySize({ width: viewport.width, height: viewport.height });

        if (!active) return;
        const canvas = pdfCanvasRef.current;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        };

        renderTask = page.render(renderContext);
        await renderTask.promise;

        // Position signature cleanly on center-bottom of page
        if (!isPositionInitialized.current) {
          setSigPosition({
            x: Math.round(viewport.width / 2 - sigSize.width / 2),
            y: Math.round(viewport.height - sigSize.height - 50)
          });
          isPositionInitialized.current = true;
        }
      } catch (error: unknown) {
        const errName = error instanceof Error ? error.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering PDF page preview:", error);
        }
      }
    };

    renderPage();

    return () => {
      active = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, signaturePng, sigSize.width, sigSize.height]);

  // Drawing Canvas logic
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    lastPoint.current = { x, y };
    setIsDrawing(true);
    setHasDrawn(true);

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.arc(x, y, lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = inkColor;
      ctx.fill();
    }
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !lastPoint.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastPoint.current = { x, y };
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawing) {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.releasePointerCapture(e.pointerId);
      }
      setIsDrawing(false);
      lastPoint.current = null;
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) {
      toast.error("Please draw your signature first.");
      return;
    }

    const trimmed = trimCanvas(canvas);
    if (!trimmed) {
      toast.error("Please draw your signature first.");
      return;
    }

    const dataUrl = trimmed.toDataURL("image/png");
    setSignaturePng(dataUrl);

    // Save to localStorage
    try {
      localStorage.setItem("aeropdf_saved_signature", dataUrl);
      setSavedSignature(dataUrl);
      toast.success("Signature saved for future use.");
    } catch (err) {
      console.error("Failed to save signature to localStorage:", err);
    }

    // Initial aspect ratio scale
    const aspect = trimmed.height / trimmed.width;
    const initialWidth = 140;
    const initialHeight = Math.round(initialWidth * aspect);
    setSigSize({ width: initialWidth, height: initialHeight });
  };

  const deleteSavedSignature = () => {
    try {
      localStorage.removeItem("aeropdf_saved_signature");
      setSavedSignature(null);
      toast.success("Saved signature removed.");
    } catch (err) {
      console.error("Failed to delete saved signature:", err);
    }
  };

  const applySavedSignature = (savedDataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setSignaturePng(savedDataUrl);
      
      const aspect = img.height / img.width;
      const initialWidth = 140;
      const initialHeight = Math.round(initialWidth * aspect);
      setSigSize({ width: initialWidth, height: initialHeight });
    };
    img.src = savedDataUrl;
  };

  // Draggable and resizable positioning logic
  const handlePointerDownDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest(".resize-handle")) return;

    setIsDraggingSig(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    sigStartPos.current = { ...sigPosition };

    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveDrag = (e: React.PointerEvent) => {
    if (!isDraggingSig) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    let newX = sigStartPos.current.x + dx;
    let newY = sigStartPos.current.y + dy;

    newX = Math.max(0, Math.min(newX, displaySize.width - sigSize.width));
    newY = Math.max(0, Math.min(newY, displaySize.height - sigSize.height));

    setSigPosition({ x: newX, y: newY });
  };

  const handlePointerUpDrag = (e: React.PointerEvent) => {
    setIsDraggingSig(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerDownResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    setIsResizingSig(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    sigStartSize.current = { ...sigSize };

    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveResize = (e: React.PointerEvent) => {
    if (!isResizingSig) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    let newW = sigStartSize.current.width + dx;
    let newH = sigStartSize.current.height + dy;

    // Constrain within minimum limits and container size boundaries
    newW = Math.max(40, Math.min(newW, displaySize.width - sigPosition.x));
    newH = Math.max(20, Math.min(newH, displaySize.height - sigPosition.y));

    setSigSize({ width: newW, height: newH });
  };

  const handlePointerUpResize = (e: React.PointerEvent) => {
    setIsResizingSig(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleSignExecute = () => {
    if (!activeFile || !signaturePng || displaySize.width === 0) return;

    // Translate coordinates from display space to PDF point coordinates (origin bottom-left)
    const pdfX = sigPosition.x * (pdfOriginalSize.width / displaySize.width);
    const pdfY = (displaySize.height - sigPosition.y - sigSize.height) * (pdfOriginalSize.height / displaySize.height);
    const pdfW = sigSize.width * (pdfOriginalSize.width / displaySize.width);
    const pdfH = sigSize.height * (pdfOriginalSize.height / displaySize.height);

    signPdf(activeFile.id, signaturePng, pdfX, pdfY, pdfW, pdfH);
  };

  // Dropzone setup
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles && acceptedFiles[0]) {
        addPdfs([acceptedFiles[0]]);
      }
    },
    [addPdfs]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: false,
  });

  return (
    <div className="w-full">
      {/* 1. Upload Dropzone */}
      {!activeFile && !isProcessing && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${
            isDragActive
              ? "border-[#007AFF] bg-[#007AFF]/5"
              : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01]"
          }`}
        >
          <input {...getInputProps()} />
          <div className="h-14 w-14 rounded-2xl bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center mb-6 shadow-inner">
            <Upload className="h-6 w-6 text-zinc-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            Select your PDF file
          </h3>
          <p className="text-zinc-400 text-xs mb-6 max-w-xs leading-normal">
            Drag & drop a single PDF here or browse files. Max file size is unlimited.
          </p>
          <button
            type="button"
            className="px-5 py-2.5 rounded-xl bg-[#007AFF] text-white font-medium text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
          >
            <FileUp className="h-4 w-4" />
            Select PDF File
          </button>
        </div>
      )}

      {/* 2. Loading State */}
      {(isProcessing || isLoadingPdf) && (
        <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-emerald-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            {isLoadingPdf ? "Loading PDF structures..." : "Embedding signature..."}
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {isLoadingPdf ? "Loading pages for visual placement..." : processingStep}
          </p>
        </div>
      )}

      {/* 3. Workspace Panel (when file is loaded) */}
      {activeFile && !isProcessing && !isLoadingPdf && (
        <div className="space-y-6 animate-fade-in text-left">
          {/* Metadata Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Signature className="h-6 w-6 text-emerald-400" />
              </div>
              <div className="truncate max-w-[200px] sm:max-w-[300px]">
                <h3 className="font-semibold text-white truncate">
                  {activeFile.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {activeFile.size} • Page 1 visual signature stamp
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                resetWorkspace();
                setSignaturePng(null);
                setHasDrawn(false);
              }}
              className="text-xs text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] transition-colors"
            >
              Clear File
            </button>
          </div>

          {!processedFile ? (
            <>
              {/* STEP 1: Drawing signature canvas modal card */}
              {!signaturePng ? (
                <div className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 sm:p-8 shadow-2xl w-full max-w-md mx-auto animate-fade-in">
                  <div className="absolute -inset-px bg-gradient-to-r from-emerald-500/10 to-teal-500/5 rounded-3xl -z-10 blur-2xl opacity-60"></div>
                  
                  <div className="space-y-6 text-center">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">Draw Your Signature</h3>
                      <p className="text-zinc-400 text-xs">Use your mouse, trackpad, or touchscreen to sign.</p>
                    </div>

                    {/* Saved Signature Section */}
                    {savedSignature && (
                      <div className="p-4 rounded-2xl bg-zinc-950/40 border border-white/5 flex flex-col items-center gap-3 animate-fade-in">
                        <div className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                          Saved Signature
                        </div>
                        <div className="bg-white/95 rounded-xl p-2 h-20 w-full flex items-center justify-center border border-white/10 shadow-inner relative overflow-hidden group/saved">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={savedSignature}
                            alt="Saved Signature"
                            className="h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="flex gap-2 w-full">
                          <button
                            type="button"
                            onClick={() => applySavedSignature(savedSignature)}
                            className="flex-1 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20"
                          >
                            <Check className="h-3.5 w-3.5" /> Use Saved Signature
                          </button>
                          <button
                            type="button"
                            onClick={deleteSavedSignature}
                            className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-red-950/40 border border-white/10 hover:border-red-900/40 text-zinc-400 hover:text-red-400 transition-all flex items-center justify-center"
                            title="Delete Saved Signature"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="text-[10px] text-zinc-500 font-medium w-full text-center border-t border-white/5 pt-2">
                          Or draw a new one below:
                        </div>
                      </div>
                    )}

                    {/* Canvas drawing container */}
                    <div className="bg-white rounded-2xl p-2 border border-white/10 shadow-inner relative">
                      <canvas
                        ref={canvasRef}
                        className="w-full h-44 bg-white rounded-xl cursor-crosshair touch-none"
                        onPointerDown={startDrawing}
                        onPointerMove={draw}
                        onPointerUp={stopDrawing}
                      />
                      {!hasDrawn && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                          <span className="text-zinc-400 text-xs font-medium bg-zinc-100 px-3 py-1 rounded-full border border-zinc-200 shadow-sm animate-pulse">
                            Draw here
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Controls Row */}
                    <div className="flex items-center justify-between">
                      {/* Ink Colors selection */}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setInkColor("#000000")}
                          className={`h-6 w-6 rounded-full border flex items-center justify-center transition-all ${
                            inkColor === "#000000"
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-500/20"
                              : "border-white/10 hover:scale-105"
                          }`}
                          style={{ backgroundColor: "#000000" }}
                          title="Black Ink"
                        >
                          {inkColor === "#000000" && <Check className="h-3 w-3 text-white" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setInkColor("#0052cc")}
                          className={`h-6 w-6 rounded-full border flex items-center justify-center transition-all ${
                            inkColor === "#0052cc"
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-500/20"
                              : "border-white/10 hover:scale-105"
                          }`}
                          style={{ backgroundColor: "#0052cc" }}
                          title="Blue Ink"
                        >
                          {inkColor === "#0052cc" && <Check className="h-3 w-3 text-white" />}
                        </button>
                      </div>

                      {/* Pen thickness selection */}
                      <div className="flex items-center gap-1.5 bg-zinc-950/40 p-1 rounded-lg border border-white/5">
                        <button
                          type="button"
                          onClick={() => setLineWidth(2)}
                          className={`text-[10px] px-2 py-1 rounded font-semibold transition-all ${
                            lineWidth === 2 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          Fine
                        </button>
                        <button
                          type="button"
                          onClick={() => setLineWidth(3.5)}
                          className={`text-[10px] px-2 py-1 rounded font-semibold transition-all ${
                            lineWidth === 3.5 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          Med
                        </button>
                        <button
                          type="button"
                          onClick={() => setLineWidth(5)}
                          className={`text-[10px] px-2 py-1 rounded font-semibold transition-all ${
                            lineWidth === 5 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          Thick
                        </button>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={clearCanvas}
                        disabled={!hasDrawn}
                        className="flex-1 py-2.5 rounded-xl bg-zinc-900/40 text-white font-medium text-xs border border-[#ffffff15] hover:bg-zinc-900/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Clear Canvas
                      </button>
                      <button
                        type="button"
                        onClick={saveSignature}
                        disabled={!hasDrawn}
                        className="flex-1 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-xs hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                      >
                        Save Signature
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* STEP 2 & 3: visual drag, place, and resize signature */
                <div className="space-y-6 animate-fade-in">
                  <div className="flex items-center justify-between bg-zinc-950/20 px-4 py-3 rounded-xl border border-white/[0.04]">
                    <div className="text-xs font-semibold text-zinc-400">
                      Visual Placement (Drag & Resize Signature)
                    </div>
                    <button
                      onClick={() => {
                        setSignaturePng(null);
                        setHasDrawn(false);
                      }}
                      className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/15 hover:border-emerald-500/30 px-3 py-1.5 rounded-lg transition-all"
                    >
                      <Signature className="h-3.5 w-3.5" /> Redraw Signature
                    </button>
                  </div>

                  {/* PDF Visual Page Container */}
                  <div
                    className="relative border border-white/[0.08] rounded-2xl bg-zinc-950/40 overflow-hidden mx-auto shadow-2xl"
                    style={{
                      width: displaySize.width || "auto",
                      height: displaySize.height || "auto",
                      maxWidth: "100%"
                    }}
                  >
                    {/* Rendered PDF Canvas */}
                    <canvas ref={pdfCanvasRef} className="block w-full h-full" />

                    {/* Draggable and Resizable Signature Overlay */}
                    {displaySize.width > 0 && (
                      <div
                        onPointerDown={handlePointerDownDrag}
                        onPointerMove={handlePointerMoveDrag}
                        onPointerUp={handlePointerUpDrag}
                        className="absolute border-2 border-dashed border-[#007AFF] cursor-move group/box rounded bg-[#007AFF]/5 backdrop-blur-[0.5px] select-none"
                        style={{
                          left: sigPosition.x,
                          top: sigPosition.y,
                          width: sigSize.width,
                          height: sigSize.height,
                          touchAction: "none"
                        }}
                      >
                        {/* Transparent Signature Render */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={signaturePng}
                          alt="Drawing"
                          className="w-full h-full object-contain pointer-events-none select-none"
                          draggable={false}
                        />

                        {/* Resize handle at bottom-right corner */}
                        <div
                          onPointerDown={handlePointerDownResize}
                          onPointerMove={handlePointerMoveResize}
                          onPointerUp={handlePointerUpResize}
                          className="resize-handle absolute bottom-[-6px] right-[-6px] w-4.5 h-4.5 bg-[#007AFF] border border-white rounded-full cursor-se-resize shadow-md flex items-center justify-center hover:scale-110 transition-transform"
                          style={{ touchAction: "none" }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Sign & Download CTA */}
                  <button
                    onClick={handleSignExecute}
                    className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
                  >
                    <Signature className="h-4 w-4" />
                    Sign & Download
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Complete / Download Panel */
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-white text-sm">Signing Complete!</h4>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  Your signature has been embedded on the first page of the PDF locally.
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
                  Download Signed PDF
                </button>
                <button
                  onClick={() => {
                    resetWorkspace();
                    setSignaturePng(null);
                    setHasDrawn(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white transition-colors"
                >
                  Reset Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
