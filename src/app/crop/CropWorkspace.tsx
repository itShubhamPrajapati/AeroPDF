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
  Cpu,
  Crop
} from "lucide-react";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export default function CropWorkspace() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    cropPdf,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;

  // Render & sizing states
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfOriginalSize, setPdfOriginalSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  // Crop Box Selection state (in screen pixel coordinates)
  const [cropBox, setCropBox] = useState({ x: 20, y: 20, width: 200, height: 200 });

  // Mouse/Pointer dragging states
  const [isDraggingBox, setIsDraggingBox] = useState(false);
  const [isResizingBox, setIsResizingBox] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<"tl" | "tr" | "bl" | "br" | null>(null);

  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const boxStartPos = useRef({ x: 0, y: 0 });
  const boxStartSize = useRef({ width: 0, height: 0 });
  const isBoxInitialized = useRef(false);

  // Load PDF document on import
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!activeFile) {
        setPdfDoc(null);
        isBoxInitialized.current = false;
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

  // Render preview of Page 1
  useEffect(() => {
    let active = true;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      if (!pdfDoc || !pdfCanvasRef.current) return;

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

        // Initialize Crop Box (centered with 10% margins)
        if (!isBoxInitialized.current) {
          const marginX = viewport.width * 0.1;
          const marginY = viewport.height * 0.1;
          setCropBox({
            x: Math.round(marginX),
            y: Math.round(marginY),
            width: Math.round(viewport.width - 2 * marginX),
            height: Math.round(viewport.height - 2 * marginY)
          });
          isBoxInitialized.current = true;
        }
      } catch (error: unknown) {
        const errName = error instanceof Error ? error.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering PDF crop preview page:", error);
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
  }, [pdfDoc]);

  // Pointer dragging box handlers
  const handlePointerDownDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest(".resize-handle")) return;

    setIsDraggingBox(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    boxStartPos.current = { x: cropBox.x, y: cropBox.y };

    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveDrag = (e: React.PointerEvent) => {
    if (!isDraggingBox) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    let newX = boxStartPos.current.x + dx;
    let newY = boxStartPos.current.y + dy;

    // Constrain box boundaries inside display width and height
    newX = Math.max(0, Math.min(newX, displaySize.width - cropBox.width));
    newY = Math.max(0, Math.min(newY, displaySize.height - cropBox.height));

    setCropBox((prev) => ({ ...prev, x: newX, y: newY }));
  };

  const handlePointerUpDrag = (e: React.PointerEvent) => {
    setIsDraggingBox(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Pointer resizing handlers
  const handlePointerDownResize = (e: React.PointerEvent, dir: "tl" | "tr" | "bl" | "br") => {
    e.stopPropagation();
    e.preventDefault();

    setIsResizingBox(true);
    setResizeDirection(dir);
    dragStart.current = { x: e.clientX, y: e.clientY };
    boxStartPos.current = { x: cropBox.x, y: cropBox.y };
    boxStartSize.current = { width: cropBox.width, height: cropBox.height };

    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveResize = (e: React.PointerEvent) => {
    if (!isResizingBox || !resizeDirection) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    let newX = boxStartPos.current.x;
    let newY = boxStartPos.current.y;
    let newW = boxStartSize.current.width;
    let newH = boxStartSize.current.height;

    const minSize = 40;

    if (resizeDirection === "br") {
      newW = Math.max(minSize, Math.min(newW + dx, displaySize.width - newX));
      newH = Math.max(minSize, Math.min(newH + dy, displaySize.height - newY));
    } else if (resizeDirection === "bl") {
      const maxX = boxStartPos.current.x + boxStartSize.current.width - minSize;
      newX = Math.max(0, Math.min(newX + dx, maxX));
      newW = boxStartSize.current.width + (boxStartPos.current.x - newX);
      newH = Math.max(minSize, Math.min(newH + dy, displaySize.height - newY));
    } else if (resizeDirection === "tr") {
      const maxY = boxStartPos.current.y + boxStartSize.current.height - minSize;
      newY = Math.max(0, Math.min(newY + dy, maxY));
      newH = boxStartSize.current.height + (boxStartPos.current.y - newY);
      newW = Math.max(minSize, Math.min(newW + dx, displaySize.width - newX));
    } else if (resizeDirection === "tl") {
      const maxX = boxStartPos.current.x + boxStartSize.current.width - minSize;
      const maxY = boxStartPos.current.y + boxStartSize.current.height - minSize;
      newX = Math.max(0, Math.min(newX + dx, maxX));
      newY = Math.max(0, Math.min(newY + dy, maxY));
      newW = boxStartSize.current.width + (boxStartPos.current.x - newX);
      newH = boxStartSize.current.height + (boxStartPos.current.y - newY);
    }

    setCropBox({ x: newX, y: newY, width: newW, height: newH });
  };

  const handlePointerUpResize = (e: React.PointerEvent) => {
    setIsResizingBox(false);
    setResizeDirection(null);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleCropExecute = () => {
    if (!activeFile || displaySize.width === 0) return;

    // Convert display canvas offsets to standard PDF point coordinates (origin bottom-left)
    const pdfX = cropBox.x * (pdfOriginalSize.width / displaySize.width);
    const pdfY = (displaySize.height - cropBox.y - cropBox.height) * (pdfOriginalSize.height / displaySize.height);
    const pdfW = cropBox.width * (pdfOriginalSize.width / displaySize.width);
    const pdfH = cropBox.height * (pdfOriginalSize.height / displaySize.height);

    cropPdf(activeFile.id, pdfX, pdfY, pdfW, pdfH);
  };

  // Dropzone Setup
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
            <div className="h-14 w-14 rounded-full border-2 border-[#007AFF]/20 border-t-[#007AFF] animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-[#007AFF]" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            {isLoadingPdf ? "Loading PDF structures..." : "Applying crop..."}
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {isLoadingPdf ? "Loading pages for visual cropping..." : processingStep}
          </p>
        </div>
      )}

      {/* 3. Workspace Panel (when file is loaded) */}
      {activeFile && !isProcessing && !isLoadingPdf && (
        <div className="space-y-6 animate-fade-in text-left">
          {/* Metadata Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#007AFF]/10 border border-[#007AFF]/20 flex items-center justify-center">
                <Crop className="h-6 w-6 text-[#007AFF]" />
              </div>
              <div className="truncate max-w-[200px] sm:max-w-[300px]">
                <h3 className="font-semibold text-white truncate">
                  {activeFile.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {activeFile.size} • Define custom margins
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                resetWorkspace();
                isBoxInitialized.current = false;
              }}
              className="text-xs text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] transition-colors"
            >
              Clear File
            </button>
          </div>

          {!processedFile ? (
            <div className="space-y-6">
              {/* PDF Visual Page Container */}
              <div
                className="relative border border-white/[0.08] rounded-2xl bg-zinc-950/40 overflow-hidden mx-auto shadow-2xl select-none"
                style={{
                  width: displaySize.width || "auto",
                  height: displaySize.height || "auto",
                  maxWidth: "100%",
                  touchAction: "none"
                }}
              >
                {/* Rendered PDF Canvas */}
                <canvas ref={pdfCanvasRef} className="block w-full h-full" />

                {/* Darkened Outer Backdrops */}
                {displaySize.width > 0 && (
                  <>
                    {/* Top */}
                    <div
                      className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                      style={{ left: 0, top: 0, width: "100%", height: cropBox.y }}
                    />
                    {/* Bottom */}
                    <div
                      className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                      style={{
                        left: 0,
                        top: cropBox.y + cropBox.height,
                        width: "100%",
                        height: displaySize.height - (cropBox.y + cropBox.height)
                      }}
                    />
                    {/* Left */}
                    <div
                      className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                      style={{
                        left: 0,
                        top: cropBox.y,
                        width: cropBox.x,
                        height: cropBox.height
                      }}
                    />
                    {/* Right */}
                    <div
                      className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                      style={{
                        left: cropBox.x + cropBox.width,
                        top: cropBox.y,
                        width: displaySize.width - (cropBox.x + cropBox.width),
                        height: cropBox.height
                      }}
                    />
                  </>
                )}

                {/* Draggable and Resizable Crop Box Selection */}
                {displaySize.width > 0 && (
                  <div
                    onPointerDown={handlePointerDownDrag}
                    onPointerMove={handlePointerMoveDrag}
                    onPointerUp={handlePointerUpDrag}
                    className="absolute border-2 border-[#007AFF] cursor-move select-none"
                    style={{
                      left: cropBox.x,
                      top: cropBox.y,
                      width: cropBox.width,
                      height: cropBox.height,
                      touchAction: "none"
                    }}
                  >
                    {/* Grid Overlay Lines (3x3 Photography Rule of Thirds layout) */}
                    <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                      <div className="border-r border-b border-white/20" />
                      <div className="border-r border-b border-white/20" />
                      <div className="border-b border-white/20" />
                      <div className="border-r border-b border-white/20" />
                      <div className="border-r border-b border-white/20" />
                      <div className="border-b border-white/20" />
                      <div className="border-r border-white/20" />
                      <div className="border-r border-white/20" />
                      <div className="pointer-events-none" />
                    </div>

                    {/* Resizing Corners */}
                    {/* Top Left */}
                    <div
                      onPointerDown={(e) => handlePointerDownResize(e, "tl")}
                      onPointerMove={handlePointerMoveResize}
                      onPointerUp={handlePointerUpResize}
                      className="resize-handle absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nwse-resize shadow-md hover:scale-125 transition-transform"
                      style={{ touchAction: "none" }}
                    />
                    {/* Top Right */}
                    <div
                      onPointerDown={(e) => handlePointerDownResize(e, "tr")}
                      onPointerMove={handlePointerMoveResize}
                      onPointerUp={handlePointerUpResize}
                      className="resize-handle absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nesw-resize shadow-md hover:scale-125 transition-transform"
                      style={{ touchAction: "none" }}
                    />
                    {/* Bottom Left */}
                    <div
                      onPointerDown={(e) => handlePointerDownResize(e, "bl")}
                      onPointerMove={handlePointerMoveResize}
                      onPointerUp={handlePointerUpResize}
                      className="resize-handle absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nesw-resize shadow-md hover:scale-125 transition-transform"
                      style={{ touchAction: "none" }}
                    />
                    {/* Bottom Right */}
                    <div
                      onPointerDown={(e) => handlePointerDownResize(e, "br")}
                      onPointerMove={handlePointerMoveResize}
                      onPointerUp={handlePointerUpResize}
                      className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nwse-resize shadow-md hover:scale-125 transition-transform"
                      style={{ touchAction: "none" }}
                    />
                  </div>
                )}
              </div>

              {/* Crop & Download CTA */}
              <button
                onClick={handleCropExecute}
                className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
              >
                <Crop className="h-4 w-4" />
                Crop & Download
              </button>
            </div>
          ) : (
            /* Complete / Download Panel */
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-white text-sm">Cropping Complete!</h4>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  Margins have been successfully cropped from all pages of the PDF.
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
                  Download Cropped PDF
                </button>
                <button
                  onClick={() => {
                    resetWorkspace();
                    isBoxInitialized.current = false;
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
