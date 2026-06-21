"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import * as pdfjsLib from "pdfjs-dist";
import { PDFDocument } from "pdf-lib";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import { Reorder } from "framer-motion";
import { toast } from "sonner";
import Link from "next/link";
import {
  Upload,
  FileUp,
  Sparkles,
  RotateCw,
  Type,
  Trash2,
  Settings,
  Download,
  Eye,
  FileText,
  Lock,
  Cpu,
  Hash,
  Crop,
  Signature,
  Check,
  RotateCcw,
  Pen,
  Undo,
  Redo
} from "lucide-react";

// Configure local path for pdf.js worker (moved inside the client hydration useEffect)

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

interface PreviewProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  onSizeCalculated: (sizes: {
    originalWidth: number;
    originalHeight: number;
  }) => void;
  children?: React.ReactNode;
}

function PagePreview({ pdfDoc, pageNum, onSizeCalculated, children }: PreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  useEffect(() => {
    let active = true;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (!active) return;
        const viewport = page.getViewport({ scale: 1.5, rotation: page.rotate });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        };

        renderTaskRef.current = page.render(renderContext);
        await renderTaskRef.current.promise;

        if (active) {
          const originalViewport = page.getViewport({ scale: 1.0, rotation: page.rotate });
          onSizeCalculated({
            originalWidth: originalViewport.width,
            originalHeight: originalViewport.height
          });
        }
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering preview page:", err);
        }
      }
    };

    render();

    return () => {
      active = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, pageNum]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <div className="relative max-w-full max-h-full">
        <canvas ref={canvasRef} className="max-w-full max-h-full object-contain shadow-lg block bg-[#121214] rounded-lg" style={{ width: 'auto', height: 'auto' }} />
        {children}
      </div>
    </div>
  );
}

interface ThumbnailProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  isActive: boolean;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
}

function PageThumbnail({ pdfDoc, pageNum, isActive, onClick, onDelete }: ThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  useEffect(() => {
    let active = true;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (!active) return;
        const viewport = page.getViewport({ scale: 0.25, rotation: page.rotate });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          canvas: canvas,
        };

        renderTaskRef.current = page.render(renderContext);
        await renderTaskRef.current.promise;
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering thumbnail:", err);
        }
      }
    };

    render();

    return () => {
      active = false;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, pageNum]);

  return (
    <div
      onClick={onClick}
      className={`relative rounded-xl p-1.5 cursor-pointer border transition-all flex flex-col items-center gap-1 bg-[#121214] select-none group shrink-0 ${
        isActive
          ? "border-[#007AFF] ring-1 ring-[#007AFF]/35 bg-[#007AFF]/5"
          : "border-white/[0.08] hover:border-white/[0.15]"
      }`}
    >
      <div className="relative w-16 h-20 md:w-28 md:h-36 flex items-center justify-center overflow-hidden rounded bg-black/40">
        <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
      </div>
      <span className="text-[10px] font-bold text-zinc-400">Page {pageNum}</span>
      
      <button
        type="button"
        onClick={onDelete}
        className="absolute top-1 right-1 p-1 rounded-lg bg-black/60 hover:bg-rose-600 border border-white/10 hover:border-rose-500 text-zinc-400 hover:text-white transition-all opacity-0 group-hover:opacity-100"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}

export default function StudioWorkspace() {
  const {
    activeStudioFile,
    setActiveStudioFile,
    historyStack,
    futureStack,
    saveToHistory,
    clearHistory,
    undoStudioAction,
    redoStudioAction,
    rotateStudioFile,
    watermarkStudioFile,
    deleteStudioPages,
    reorderStudioPages,
    addPageNumbersStudioFile,
    cropStudioPage,
    signStudioPage,
    drawOnStudioPage,
    exportStudioFile,
    isProcessing,
    processingStep
  } = usePdf();

  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => {
    setIsHydrated(true);
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }, []);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"rotate" | "watermark" | "pagenum" | "crop" | "sign" | "export" | "draw">("rotate");
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Drag-and-drop page order
  const [pageOrder, setPageOrder] = useState<number[]>([]);

  // Drag axis (x for mobile horizontal scroll, y for desktop vertical sidebar)
  const [dragAxis, setDragAxis] = useState<"x" | "y" | undefined>(undefined);
  useEffect(() => {
    if (!isHydrated) return;
    const handleResize = () => {
      setDragAxis(window.innerWidth < 768 ? "x" : "y");
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isHydrated]);

  // Active editing tool overlay
  const [activeTool, setActiveTool] = useState<"none" | "crop" | "sign" | "draw">("none");

  // Preview sizing states
  const [pdfOriginalSize, setPdfOriginalSize] = useState({ width: 0, height: 0 });

  // Crop Box Selection state (fractional coordinates: 0 to 1)
  const [cropBox, setCropBox] = useState({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 });
  const [isDraggingBox, setIsDraggingBox] = useState(false);
  const [isResizingBox, setIsResizingBox] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<"tl" | "tr" | "bl" | "br" | null>(null);

  // Sign placement state (fractional coordinates: 0 to 1)
  const [signaturePng, setSignaturePng] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [sigPosition, setSigPosition] = useState({ x: 0.35, y: 0.75 });
  const [sigSize, setSigSize] = useState({ width: 0.3, height: 0.15 });
  const [isDraggingSig, setIsDraggingSig] = useState(false);
  const [isResizingSig, setIsResizingSig] = useState(false);
  const [showSigDrawer, setShowSigDrawer] = useState(false);

  // Drawing Pad state
  const [inkColor, setInkColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  // Freehand Drawing Tool states
  const [drawColor, setDrawColor] = useState("#ffff00");
  const [drawThickness, setDrawThickness] = useState(4);
  const [pathsByPage, setPathsByPage] = useState<Record<number, { points: { x: number; y: number }[]; color: string; thickness: number; }[]>>({});
  const [currentStroke, setCurrentStroke] = useState<{ x: number; y: number }[]>([]);

  const sigPadCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const boxStartPos = useRef({ x: 0, y: 0 });
  const boxStartSize = useRef({ width: 0, height: 0 });
  const sigStartPos = useRef({ x: 0, y: 0 });
  const sigStartSize = useRef({ width: 0, height: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved signature on mount
  useEffect(() => {
    if (!isHydrated) return;
    const stored = localStorage.getItem("aeropdf_saved_signature");
    if (stored) {
      setTimeout(() => {
        setSavedSignature(stored);
      }, 0);
    }
  }, [isHydrated]);

  // Initialize Studio Signature Drawing Canvas size and scaling
  useEffect(() => {
    if (!isHydrated) return;
    if (activeTab === "sign" && !signaturePng) {
      const canvas = sigPadCanvasRef.current;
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
  }, [activeTab, signaturePng, lineWidth, inkColor, isHydrated]);



  // Watermark state
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkPos, setWatermarkPos] = useState("center");

  // Page Numbers state
  const [pageNumberPos, setPageNumberPos] = useState("bottom-center");

  // Export state
  const [compression, setCompression] = useState<"none" | "low" | "medium" | "high">("none");
  const [password, setPassword] = useState("");
  const [exportFormat, setExportFormat] = useState<"pdf" | "jpg">("pdf");

  // Load pdfjs document whenever the buffer updates
  useEffect(() => {
    if (!isHydrated) return;
    if (!activeStudioFile) {
      setPdfDoc(null);
      setPageOrder([]);
      return;
    }

    let active = true;
    setLoadingDoc(true);

    const loadDoc = async () => {
      try {
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(activeStudioFile.slice(0)) });
        const doc = await loadingTask.promise;
        if (active) {
          setPdfDoc(doc);
          setPageOrder(Array.from({ length: doc.numPages }).map((_, idx) => idx));
        }
      } catch (err) {
        console.error("Error parsing studio PDF:", err);
        toast.error("Failed to parse PDF document.");
      } finally {
        if (active) setLoadingDoc(false);
      }
    };

    loadDoc();

    return () => {
      active = false;
    };
  }, [activeStudioFile, isHydrated]);

  // Dropzone setup
  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        try {
          let buffer = await file.arrayBuffer();
          let isEncrypted = false;

          // Check if encrypted via pdf-lib
          try {
            await PDFDocument.load(buffer);
          } catch (loadError) {
            const errMsg = loadError instanceof Error ? loadError.message : String(loadError);
            const errName = loadError instanceof Error ? loadError.name : "";
            if (
              errMsg.toLowerCase().includes("encrypt") ||
              errMsg.toLowerCase().includes("password") ||
              errName === "PasswordException"
            ) {
              isEncrypted = true;
            } else {
              throw loadError;
            }
          }

          // Check if encrypted via pdfjs-dist as a fallback/additional check
          if (!isEncrypted) {
            try {
              const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
              await loadingTask.promise;
            } catch (pdfjsError: any) {
              const errMsg = pdfjsError?.message || String(pdfjsError);
              const errName = pdfjsError?.name || "";
              if (
                errMsg.toLowerCase().includes("encrypt") ||
                errMsg.toLowerCase().includes("password") ||
                errName === "PasswordException" ||
                pdfjsError?.code === 2
              ) {
                isEncrypted = true;
              }
            }
          }

          if (isEncrypted) {
            const promptPassword = window.prompt("This PDF is password protected. Enter password to unlock:");
            if (promptPassword === null) {
              toast.error(`Loading "${file.name}" cancelled (password required).`);
              return;
            }
            try {
              const decryptedBytes = await decryptPDF(new Uint8Array(buffer), promptPassword);
              buffer = decryptedBytes.buffer as ArrayBuffer;

              // Validate decrypted document
              await PDFDocument.load(buffer);
              toast.success(`"${file.name}" successfully unlocked!`);
            } catch (decryptError) {
              toast.error(`Incorrect password for "${file.name}". File rejected.`);
              return;
            }
          }

          clearHistory();
          setActiveStudioFile(new Uint8Array(buffer));
          setActivePageIndex(0);
          toast.success(`Loaded "${file.name}" into Studio!`);
        } catch (error) {
          toast.error("Failed to read file.");
        }
      }
    },
    [setActiveStudioFile, clearHistory]
  );

  const handleAddMoreFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = e.target.files;
    if (!filesList || filesList.length === 0 || !activeStudioFile) return;

    const toastId = toast.loading("Adding PDFs to workspace...");
    try {
      const mainPdf = await PDFDocument.load(activeStudioFile);

      for (let i = 0; i < filesList.length; i++) {
        const file = filesList[i];
        let buffer = await file.arrayBuffer();
        let isEncrypted = false;

        // Check if encrypted via pdf-lib
        try {
          await PDFDocument.load(buffer);
        } catch (loadError) {
          const errMsg = loadError instanceof Error ? loadError.message : String(loadError);
          const errName = loadError instanceof Error ? loadError.name : "";
          if (
            errMsg.toLowerCase().includes("encrypt") ||
            errMsg.toLowerCase().includes("password") ||
            errName === "PasswordException"
          ) {
            isEncrypted = true;
          } else {
            throw loadError;
          }
        }

        // Check if encrypted via pdfjs-dist
        if (!isEncrypted) {
          try {
            const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
            await loadingTask.promise;
          } catch (pdfjsError: any) {
            const errMsg = pdfjsError?.message || String(pdfjsError);
            const errName = pdfjsError?.name || "";
            if (
              errMsg.toLowerCase().includes("encrypt") ||
              errMsg.toLowerCase().includes("password") ||
              errName === "PasswordException" ||
              pdfjsError?.code === 2
            ) {
              isEncrypted = true;
            }
          }
        }

        if (isEncrypted) {
          const promptPassword = window.prompt("This PDF is password protected. Enter password to unlock:");
          if (promptPassword === null) {
            toast.error(`Loading "${file.name}" cancelled (password required).`, { id: toastId });
            continue;
          }
          try {
            const decryptedBytes = await decryptPDF(new Uint8Array(buffer), promptPassword);
            buffer = decryptedBytes.buffer as ArrayBuffer;

            // Validate decrypted document
            await PDFDocument.load(buffer);
          } catch (decryptError) {
            toast.error(`Incorrect password for "${file.name}". File rejected.`, { id: toastId });
            continue;
          }
        }

        const appendPdf = await PDFDocument.load(buffer);
        const copiedPages = await mainPdf.copyPages(appendPdf, appendPdf.getPageIndices());
        copiedPages.forEach((page) => {
          mainPdf.addPage(page);
        });
      }

      const mergedBytes = await mainPdf.save();
      saveToHistory(activeStudioFile);
      setActiveStudioFile(mergedBytes);
      toast.success("Successfully appended pages!", { id: toastId });
    } catch (error) {
      console.error("Error appending PDFs:", error);
      toast.error(`Failed to append PDFs: ${(error as Error).message}`, { id: toastId });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: false,
  });

  const handleRotateCurrent = async () => {
    if (!activeStudioFile || !pdfDoc) return;
    try {
      const page = await pdfDoc.getPage(activePageIndex + 1);
      const targetAngle = (page.rotate + 90) % 360;
      await rotateStudioFile(activeStudioFile, { [activePageIndex]: targetAngle });
    } catch (error) {
      console.error("Error rotating page:", error);
    }
  };

  const handleRotateSpecificPage = async (pageIdx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!activeStudioFile || !pdfDoc) return;
    try {
      const page = await pdfDoc.getPage(pageIdx + 1);
      const targetAngle = (page.rotate + 90) % 360;
      await rotateStudioFile(activeStudioFile, { [pageIdx]: targetAngle });
    } catch (error) {
      console.error("Error rotating page:", error);
    }
  };

  const handleRotateAll = async () => {
    if (!activeStudioFile || !pdfDoc) return;
    try {
      const targetMap: { [key: number]: number } = {};
      for (let i = 0; i < pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i + 1);
        targetMap[i] = (page.rotate + 90) % 360;
      }
      await rotateStudioFile(activeStudioFile, targetMap);
    } catch (error) {
      console.error("Error rotating all pages:", error);
    }
  };

  const handleApplyWatermark = async () => {
    if (!activeStudioFile) return;
    if (!watermarkText.trim()) {
      toast.error("Please enter watermark text.");
      return;
    }
    await watermarkStudioFile(activeStudioFile, watermarkText, watermarkPos);
  };

  const handleDeletePage = async (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeStudioFile) return;
    try {
      const newBytes = await deleteStudioPages(activeStudioFile, [index]);
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(newBytes.slice(0)) });
      const doc = await loadingTask.promise;
      const remainingPages = doc.numPages;

      if (remainingPages === 0) {
        setActiveStudioFile(null);
        setActivePageIndex(0);
      } else if (activePageIndex >= remainingPages) {
        setActivePageIndex(remainingPages - 1);
      }
    } catch (error) {
      console.error("Error deleting page:", error);
    }
  };

  const handleReorderEnd = async () => {
    if (!activeStudioFile || !pdfDoc) return;
    
    // Check if order actually changed
    const currentOrder = Array.from({ length: pdfDoc.numPages }).map((_, idx) => idx);
    const hasChanged = pageOrder.some((val, idx) => val !== currentOrder[idx]);
    if (!hasChanged) return;

    const toastId = toast.loading("Saving new page order in-memory...");
    try {
      await reorderStudioPages(activeStudioFile, pageOrder);
      toast.success("Page order updated!", { id: toastId });
    } catch (error) {
      console.error("Failed to reorder pages:", error);
      toast.error("Failed to update page order.", { id: toastId });
      // Reset local pageOrder to match pdfDoc pages
      setPageOrder(Array.from({ length: pdfDoc.numPages }).map((_, idx) => idx));
    }
  };

  const handleApplyPageNumbers = async () => {
    if (!activeStudioFile) return;
    const toastId = toast.loading("Applying page numbers...");
    try {
      await addPageNumbersStudioFile(activeStudioFile, pageNumberPos);
      toast.success("Page numbers applied successfully!", { id: toastId });
    } catch (error) {
      console.error("Error applying page numbers:", error);
      toast.error("Failed to apply page numbers.", { id: toastId });
    }
  };

  // Crop Box Dragging
  const handlePointerDownBoxDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest(".resize-handle")) return;
    setIsDraggingBox(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    boxStartPos.current = { x: cropBox.x, y: cropBox.y };
    const target = e.currentTarget as HTMLElement;
    const parentRect = target.parentElement?.getBoundingClientRect();
    if (parentRect) {
      boxStartSize.current = { width: parentRect.width, height: parentRect.height };
    }
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveBoxDrag = (e: React.PointerEvent) => {
    if (!isDraggingBox) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const containerW = boxStartSize.current.width || 1;
    const containerH = boxStartSize.current.height || 1;
    const fDx = dx / containerW;
    const fDy = dy / containerH;

    let newX = boxStartPos.current.x + fDx;
    let newY = boxStartPos.current.y + fDy;
    newX = Math.max(0, Math.min(newX, 1 - cropBox.width));
    newY = Math.max(0, Math.min(newY, 1 - cropBox.height));
    setCropBox((prev) => ({ ...prev, x: newX, y: newY }));
  };

  const handlePointerUpBoxDrag = (e: React.PointerEvent) => {
    setIsDraggingBox(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Crop Box Resizing
  const handlePointerDownBoxResize = (e: React.PointerEvent, dir: "tl" | "tr" | "bl" | "br") => {
    e.stopPropagation();
    e.preventDefault();
    setIsResizingBox(true);
    setResizeDirection(dir);
    
    const target = e.currentTarget as HTMLElement;
    const boundingBox = target.parentElement;
    const parentRect = boundingBox?.parentElement?.getBoundingClientRect();
    if (parentRect) {
      dragStart.current = { 
        x: e.clientX, 
        y: e.clientY,
        containerWidth: parentRect.width,
        containerHeight: parentRect.height
      } as any;
    } else {
      dragStart.current = { x: e.clientX, y: e.clientY };
    }
    
    boxStartPos.current = { x: cropBox.x, y: cropBox.y };
    boxStartSize.current = { width: cropBox.width, height: cropBox.height };
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveBoxResize = (e: React.PointerEvent) => {
    if (!isResizingBox || !resizeDirection) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    
    const containerW = (dragStart.current as any).containerWidth || 1;
    const containerH = (dragStart.current as any).containerHeight || 1;
    const fDx = dx / containerW;
    const fDy = dy / containerH;

    let newX = boxStartPos.current.x;
    let newY = boxStartPos.current.y;
    let newW = boxStartSize.current.width;
    let newH = boxStartSize.current.height;
    const minSize = 0.05;

    if (resizeDirection === "br") {
      newW = Math.max(minSize, Math.min(newW + fDx, 1 - newX));
      newH = Math.max(minSize, Math.min(newH + fDy, 1 - newY));
    } else if (resizeDirection === "bl") {
      const maxX = boxStartPos.current.x + boxStartSize.current.width - minSize;
      newX = Math.max(0, Math.min(newX + fDx, maxX));
      newW = boxStartSize.current.width + (boxStartPos.current.x - newX);
      newH = Math.max(minSize, Math.min(newH + fDy, 1 - newY));
    } else if (resizeDirection === "tr") {
      const maxY = boxStartPos.current.y + boxStartSize.current.height - minSize;
      newY = Math.max(0, Math.min(newY + fDy, maxY));
      newH = boxStartSize.current.height + (boxStartPos.current.y - newY);
      newW = Math.max(minSize, Math.min(newW + fDx, 1 - newX));
    } else if (resizeDirection === "tl") {
      const maxX = boxStartPos.current.x + boxStartSize.current.width - minSize;
      const maxY = boxStartPos.current.y + boxStartSize.current.height - minSize;
      newX = Math.max(0, Math.min(newX + fDx, maxX));
      newY = Math.max(0, Math.min(newY + fDy, maxY));
      newW = boxStartSize.current.width + (boxStartPos.current.x - newX);
      newH = boxStartSize.current.height + (boxStartPos.current.y - newY);
    }
    setCropBox({ x: newX, y: newY, width: newW, height: newH });
  };

  const handlePointerUpBoxResize = (e: React.PointerEvent) => {
    setIsResizingBox(false);
    setResizeDirection(null);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Signature Dragging
  const handlePointerDownSigDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    if ((e.target as HTMLElement).closest(".resize-handle")) return;
    setIsDraggingSig(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    sigStartPos.current = { ...sigPosition };
    
    const target = e.currentTarget as HTMLElement;
    const parentRect = target.parentElement?.getBoundingClientRect();
    if (parentRect) {
      sigStartSize.current = { width: parentRect.width, height: parentRect.height };
    }
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveSigDrag = (e: React.PointerEvent) => {
    if (!isDraggingSig) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const containerW = sigStartSize.current.width || 1;
    const containerH = sigStartSize.current.height || 1;
    const fDx = dx / containerW;
    const fDy = dy / containerH;

    let newX = sigStartPos.current.x + fDx;
    let newY = sigStartPos.current.y + fDy;
    newX = Math.max(0, Math.min(newX, 1 - sigSize.width));
    newY = Math.max(0, Math.min(newY, 1 - sigSize.height));
    setSigPosition({ x: newX, y: newY });
  };

  const handlePointerUpSigDrag = (e: React.PointerEvent) => {
    setIsDraggingSig(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Signature Resizing
  const handlePointerDownSigResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsResizingSig(true);
    
    const target = e.currentTarget as HTMLElement;
    const sigBox = target.parentElement;
    const parentRect = sigBox?.parentElement?.getBoundingClientRect();
    if (parentRect) {
      dragStart.current = { 
        x: e.clientX, 
        y: e.clientY,
        containerWidth: parentRect.width,
        containerHeight: parentRect.height
      } as any;
    } else {
      dragStart.current = { x: e.clientX, y: e.clientY };
    }
    
    sigStartSize.current = { ...sigSize };
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveSigResize = (e: React.PointerEvent) => {
    if (!isResizingSig) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    const containerW = (dragStart.current as any).containerWidth || 1;
    const containerH = (dragStart.current as any).containerHeight || 1;
    const fDx = dx / containerW;
    const fDy = dy / containerH;

    let newW = sigStartSize.current.width + fDx;
    let newH = sigStartSize.current.height + fDy;
    newW = Math.max(0.05, Math.min(newW, 1 - sigPosition.x));
    newH = Math.max(0.05, Math.min(newH, 1 - sigPosition.y));
    setSigSize({ width: newW, height: newH });
  };

  const handlePointerUpSigResize = (e: React.PointerEvent) => {
    setIsResizingSig(false);
    const target = e.currentTarget as HTMLElement;
    try {
      target.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleCropExecute = async () => {
    if (!activeStudioFile || !pdfOriginalSize.width) return;
    const pdfX = cropBox.x * pdfOriginalSize.width;
    const pdfY = (1 - cropBox.y - cropBox.height) * pdfOriginalSize.height;
    const pdfW = cropBox.width * pdfOriginalSize.width;
    const pdfH = cropBox.height * pdfOriginalSize.height;

    const toastId = toast.loading("Cropping page in studio...");
    try {
      await cropStudioPage(activeStudioFile, activePageIndex, pdfX, pdfY, pdfW, pdfH);
      setActiveTool("none");
      toast.success("Page cropped successfully!", { id: toastId });
    } catch (error) {
      console.error("Error cropping page in studio:", error);
      toast.error("Failed to crop page.", { id: toastId });
    }
  };

  const handleSignExecute = async () => {
    if (!activeStudioFile || !signaturePng || !pdfOriginalSize.width) return;
    const pdfX = sigPosition.x * pdfOriginalSize.width;
    const pdfY = (1 - sigPosition.y - sigSize.height) * pdfOriginalSize.height;
    const pdfW = sigSize.width * pdfOriginalSize.width;
    const pdfH = sigSize.height * pdfOriginalSize.height;

    const toastId = toast.loading("Embedding signature in studio...");
    try {
      await signStudioPage(activeStudioFile, activePageIndex, signaturePng, pdfX, pdfY, pdfW, pdfH);
      setActiveTool("none");
      toast.success("Signature stamped successfully!", { id: toastId });
    } catch (error) {
      console.error("Error signing page in studio:", error);
      toast.error("Failed to stamp signature.", { id: toastId });
    }
  };

  // Drawing Pad logic
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigPadCanvasRef.current;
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
    const canvas = sigPadCanvasRef.current;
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
      const canvas = sigPadCanvasRef.current;
      if (canvas) {
        canvas.releasePointerCapture(e.pointerId);
      }
      setIsDrawing(false);
      lastPoint.current = null;
    }
  };

  const clearCanvas = () => {
    const canvas = sigPadCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveSignature = () => {
    const canvas = sigPadCanvasRef.current;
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

    try {
      localStorage.setItem("aeropdf_saved_signature", dataUrl);
      setSavedSignature(dataUrl);
      toast.success("Signature saved for future use.");
    } catch (err) {
      console.error("Failed to save signature to localStorage:", err);
    }

    const aspect = trimmed.height / trimmed.width;
    const initialWidth = 0.3; // 30% of page width
    const pageAspect = pdfOriginalSize.height > 0 ? (pdfOriginalSize.width / pdfOriginalSize.height) : 1;
    const initialHeight = initialWidth * aspect * pageAspect;
    setSigSize({ width: initialWidth, height: initialHeight });
    setSigPosition({
      x: 0.5 - initialWidth / 2,
      y: 0.85 - initialHeight
    });
  };

  const applySavedSignature = (savedDataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setSignaturePng(savedDataUrl);
      const aspect = img.height / img.width;
      const initialWidth = 0.3; // 30% of page width
      const pageAspect = pdfOriginalSize.height > 0 ? (pdfOriginalSize.width / pdfOriginalSize.height) : 1;
      const initialHeight = initialWidth * aspect * pageAspect;
      setSigSize({ width: initialWidth, height: initialHeight });
      setSigPosition({
        x: 0.5 - initialWidth / 2,
        y: 0.85 - initialHeight
      });
    };
    img.src = savedDataUrl;
  };

  const handlePointerDownDraw = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    setCurrentStroke([{ x, y }]);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMoveDraw = (e: React.PointerEvent<SVGSVGElement>) => {
    if (currentStroke.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const clampedX = Math.max(0, Math.min(x, 1));
    const clampedY = Math.max(0, Math.min(y, 1));

    setCurrentStroke((prev) => [...prev, { x: clampedX, y: clampedY }]);
  };

  const handlePointerUpDraw = (e: React.PointerEvent<SVGSVGElement>) => {
    if (currentStroke.length > 0) {
      setPathsByPage((prev) => {
        const pagePaths = prev[activePageIndex] || [];
        return {
          ...prev,
          [activePageIndex]: [
            ...pagePaths,
            { points: currentStroke, color: drawColor, thickness: drawThickness }
          ]
        };
      });
      setCurrentStroke([]);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleUndoLastStroke = () => {
    setPathsByPage((prev) => {
      const pagePaths = prev[activePageIndex] || [];
      if (pagePaths.length === 0) return prev;
      return {
        ...prev,
        [activePageIndex]: pagePaths.slice(0, pagePaths.length - 1)
      };
    });
  };

  const handleClearDrawing = () => {
    setPathsByPage((prev) => {
      const updated = { ...prev };
      delete updated[activePageIndex];
      return updated;
    });
  };

  const handleDrawExecute = async () => {
    if (!activeStudioFile) return;
    const pageStrokes = pathsByPage[activePageIndex] || [];
    if (pageStrokes.length === 0) {
      toast.error("No drawings to confirm on this page.");
      return;
    }

    const toastId = toast.loading("Confirming drawing vector paths...");
    try {
      await drawOnStudioPage(activeStudioFile, activePageIndex, pageStrokes);
      setPathsByPage((prev) => {
        const updated = { ...prev };
        delete updated[activePageIndex];
        return updated;
      });
      setActiveTool("none");
      toast.success("Drawing permanently added to page!", { id: toastId });
    } catch (error) {
      console.error("Error drawing on page in studio:", error);
      toast.error("Failed to apply drawing.", { id: toastId });
    }
  };

  // Keyboard Shortcuts useEffect
  useEffect(() => {
    if (!isHydrated) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.hasAttribute("contenteditable")
      );

      if (isTyping) {
        return;
      }

      // Ctrl + Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoStudioAction();
      }
      // Ctrl + Y or Cmd + Shift + Z
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        redoStudioAction();
      }
      // Delete or Backspace
      else if (e.key === "Delete" || e.key === "Backspace") {
        if (pdfDoc && activeStudioFile) {
          e.preventDefault();
          const dummyEvent = {
            stopPropagation: () => {}
          } as unknown as React.MouseEvent;
          handleDeletePage(activePageIndex, dummyEvent);
        }
      }
      // Navigate pages
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        if (pdfDoc && activePageIndex > 0) {
          e.preventDefault();
          setActivePageIndex((prev) => prev - 1);
        }
      }
      else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        if (pdfDoc && activePageIndex < pdfDoc.numPages - 1) {
          e.preventDefault();
          setActivePageIndex((prev) => prev + 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [undoStudioAction, redoStudioAction, activePageIndex, activeStudioFile, pdfDoc, isHydrated]);

  const handleExport = async () => {
    await exportStudioFile(compression, password, exportFormat);
  };

  const handleClear = () => {
    clearHistory();
    setActiveStudioFile(null);
    setPdfDoc(null);
    setActivePageIndex(0);
  };

  if (!isHydrated) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
        <div className="h-10 w-10 rounded-full border-2 border-[#007AFF]/20 border-t-[#007AFF] animate-spin mb-4"></div>
        <p className="text-zinc-400 text-xs font-medium">Initializing Studio engine...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* 1. Initial State Dropzone */}
      {!activeStudioFile && !isProcessing && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-3xl p-10 sm:p-16 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer min-h-[60vh] w-full ${
            isDragActive
              ? "border-[#007AFF] bg-[#007AFF]/5"
              : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01]"
          }`}
        >
          <input {...getInputProps()} />
          <div className="h-16 w-16 rounded-2xl bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center mb-6 shadow-inner">
            <Upload className="h-7 w-7 text-zinc-400" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            Load PDF into Studio
          </h3>
          <p className="text-zinc-400 text-xs mb-6 max-w-sm leading-normal">
            Drag & drop your PDF document here to start combining modifications in-memory.
          </p>
          <button
            type="button"
            className="px-6 py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
          >
            <FileUp className="h-4 w-4" />
            Select PDF File
          </button>
        </div>
      )}

      {/* 2. Loading / Processing Backdrop overlay */}
      {(isProcessing || loadingDoc) && (
        <div className="w-full min-h-[500px] flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-[#007AFF]/20 border-t-[#007AFF] animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-[#007AFF]" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {loadingDoc ? "Loading document..." : "Processing modifications..."}
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {loadingDoc ? "Parsing canvas render frames..." : processingStep}
          </p>
        </div>
      )}

      {/* 3. Redesigned Studio Layout */}
      {activeStudioFile && pdfDoc && !isProcessing && !loadingDoc && (
        <div className="flex flex-col h-[calc(100vh-theme(spacing.24))] w-full gap-2 overflow-hidden">
          
          {/* Main Top Toolbar */}
          <div className="flex items-center justify-between bg-white/5 backdrop-blur-md rounded-xl p-3 shrink-0">
            {/* Left: Brand Logo / Home link */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 group">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-[#007AFF] to-[#00C6FF] flex items-center justify-center shadow-lg shadow-[#007AFF]/25">
                  <FileText className="h-4.5 w-4.5 text-white" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold text-sm tracking-tight text-white">
                    AeroPDF
                  </span>
                  <span className="text-[9px] font-bold text-[#007AFF] tracking-wider uppercase bg-[#007AFF]/10 px-1.5 py-0.5 rounded border border-[#007AFF]/25">
                    Studio
                  </span>
                </div>
              </Link>
              
              <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />
              
              <button
                type="button"
                onClick={handleClear}
                className="text-[10px] text-zinc-400 hover:text-white bg-zinc-900/60 px-2 py-1 rounded-lg border border-white/[0.08] transition-colors"
              >
                Reset
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAddMoreFiles}
                accept="application/pdf"
                multiple
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 text-[10px] font-semibold text-white flex items-center gap-1 transition-all"
              >
                <Upload className="h-3 w-3 text-[#007AFF]" />
                Append PDF
              </button>
            </div>

            {/* Center: Tool selector buttons */}
            <div className="flex items-center bg-zinc-950/40 p-1 rounded-xl border border-white/[0.04] gap-1 overflow-x-auto max-w-full md:max-w-none hide-scrollbar">
              {[
                { id: "rotate", label: "Rotate", icon: RotateCw, tool: "none" },
                { id: "crop", label: "Crop", icon: Crop, tool: "crop" },
                { id: "watermark", label: "Watermark", icon: Type, tool: "none" },
                { id: "sign", label: "Sign", icon: Signature, tool: "none" },
                { id: "pagenum", label: "Numbers", icon: Hash, tool: "none" },
                { id: "draw", label: "Draw", icon: Pen, tool: "draw" }
              ].map(({ id, label, icon: Icon, tool }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setActiveTab(id as any);
                      setActiveTool(tool as any);
                      if (id !== "sign") {
                        setShowSigDrawer(false);
                      }
                    }}
                    className={`py-1 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      isActive
                        ? "bg-zinc-900 text-white shadow border border-white/5"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right: Undo/Redo & Settings & Export */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-zinc-950/40 p-1 rounded-xl border border-white/[0.04]">
                <button
                  type="button"
                  onClick={undoStudioAction}
                  disabled={historyStack.length === 0}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900/60 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all flex items-center justify-center"
                  title="Undo (Ctrl+Z)"
                >
                  <Undo className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redoStudioAction}
                  disabled={futureStack.length === 0}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900/60 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all flex items-center justify-center"
                  title="Redo (Ctrl+Y)"
                >
                  <Redo className="h-3.5 w-3.5" />
                </button>
              </div>
              
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="px-4 py-2 rounded-xl bg-[#007AFF] text-white font-bold text-xs hover:bg-[#0066d6] transition-all shadow-md shadow-[#007AFF]/25 flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          {/* Sleek Secondary Options Bar */}
          <div className="w-full p-2 bg-white/5 rounded-xl flex gap-4 items-center overflow-x-auto shrink-0">
            {activeTab === "rotate" && (
              <div className="flex items-center gap-4 py-1">
                <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Rotate Options:</span>
                <button
                  type="button"
                  onClick={() => handleRotateSpecificPage(activePageIndex)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] hover:border-white/[0.15] font-semibold text-white flex items-center gap-1.5 transition-all"
                >
                  <RotateCw className="h-3 w-3 text-fuchsia-400" />
                  Rotate Active Page (Page {activePageIndex + 1})
                </button>
                <button
                  type="button"
                  onClick={handleRotateAll}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] hover:border-white/[0.15] font-semibold text-white flex items-center gap-1.5 transition-all"
                >
                  <RotateCw className="h-3 w-3 text-violet-400" />
                  Rotate All Pages
                </button>
              </div>
            )}

            {activeTab === "crop" && (
              <div className="flex items-center w-full justify-between py-1">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Crop Options:</span>
                  <div className="flex items-center gap-2 bg-zinc-950/40 px-3 py-1 rounded-lg border border-white/[0.04]">
                    <span className="text-[10px] text-zinc-400">Enable Crop Box</span>
                    <button
                      type="button"
                      onClick={() => setActiveTool(activeTool === "crop" ? "none" : "crop")}
                      className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                        activeTool === "crop" ? "bg-[#007AFF]" : "bg-zinc-800"
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                          activeTool === "crop" ? "translate-x-4" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                </div>
                {activeTool === "crop" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTool("none")}
                      className="text-[10px] text-zinc-350 hover:text-white bg-zinc-900/60 px-2.5 py-1 rounded border border-white/[0.08] transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCropExecute}
                      className="text-[10px] text-white bg-amber-600 hover:bg-amber-500 px-3 py-1 rounded font-semibold transition-all shadow-md shadow-amber-600/20 flex items-center gap-1"
                    >
                      <Crop className="h-3 w-3" />
                      Confirm Crop
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === "watermark" && (
              <div className="flex items-center w-full justify-between py-1">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Watermark:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Text</span>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="CONFIDENTIAL"
                      className="bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-lg px-2.5 py-1 text-xs text-white placeholder-zinc-650 outline-none w-40"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Position</span>
                    <select
                      value={watermarkPos}
                      onChange={(e) => setWatermarkPos(e.target.value)}
                      className="bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    >
                      <option value="center">Center (45° Rotate)</option>
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApplyWatermark}
                  className="px-3 py-1 rounded-lg bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/35 font-semibold text-white flex items-center gap-1.5 transition-all text-[11px]"
                >
                  <Type className="h-3 w-3 text-cyan-400" />
                  Apply Watermark
                </button>
              </div>
            )}

            {activeTab === "sign" && (
              <div className="flex items-center w-full justify-between py-1">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Signature:</span>
                  
                  {!signaturePng ? (
                    <div className="flex items-center gap-3 relative">
                      {savedSignature && (
                        <button
                          type="button"
                          onClick={() => {
                            applySavedSignature(savedSignature);
                            setActiveTool("sign");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-emerald-650/20"
                        >
                          <Check className="h-3.5 w-3.5" /> Place Saved Signature
                        </button>
                      )}

                      <div>
                        <button
                          type="button"
                          onClick={() => setShowSigDrawer(!showSigDrawer)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] text-xs font-semibold text-white flex items-center gap-1.5 transition-all"
                        >
                          <Pen className="h-3.5 w-3.5 text-[#00C6FF]" /> Draw New Signature
                        </button>
                        
                        {showSigDrawer && (
                          <div className="absolute left-0 top-full mt-2 z-50 bg-[#121214] border border-white/10 p-3 rounded-2xl shadow-xl w-64 animate-fade-in text-[10px]">
                            <div className="space-y-3">
                              <div className="bg-white rounded-xl p-1 border border-white/5 relative">
                                <canvas
                                  ref={sigPadCanvasRef}
                                  className="w-full h-24 bg-white rounded-lg cursor-crosshair touch-none"
                                  onPointerDown={startDrawing}
                                  onPointerMove={draw}
                                  onPointerUp={stopDrawing}
                                />
                                {!hasDrawn && (
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                                    <span className="text-zinc-400 text-[9px] font-medium bg-zinc-100 px-1.5 py-0.5 rounded-full border border-zinc-200 shadow-sm animate-pulse">
                                      Draw here
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setInkColor("#000000")}
                                    className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                                      inkColor === "#000000"
                                        ? "border-emerald-400 scale-110"
                                        : "border-white/10 hover:scale-105"
                                    }`}
                                    style={{ backgroundColor: "#000000" }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setInkColor("#0052cc")}
                                    className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                                      inkColor === "#0052cc"
                                        ? "border-emerald-400 scale-110"
                                        : "border-white/10 hover:scale-105"
                                    }`}
                                    style={{ backgroundColor: "#0052cc" }}
                                  />
                                </div>

                                <div className="flex items-center gap-1 bg-zinc-950/40 p-0.5 rounded-md border border-white/5 text-[9px]">
                                  <button
                                    type="button"
                                    onClick={() => setLineWidth(2)}
                                    className={`px-1 rounded ${lineWidth === 2 ? "bg-zinc-800 text-white" : "text-zinc-450"}`}
                                  >
                                    Fine
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLineWidth(3.5)}
                                    className={`px-1 rounded ${lineWidth === 3.5 ? "bg-zinc-800 text-white" : "text-zinc-450"}`}
                                  >
                                    Med
                                  </button>
                                </div>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={clearCanvas}
                                  disabled={!hasDrawn}
                                  className="flex-1 py-1.5 rounded-lg bg-zinc-900/40 text-white text-[10px] border border-white/[0.08] hover:bg-zinc-900/60 disabled:opacity-40"
                                >
                                  Clear
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    saveSignature();
                                    setActiveTool("sign");
                                    setShowSigDrawer(false);
                                  }}
                                  disabled={!hasDrawn}
                                  className="flex-1 py-1.5 rounded-lg bg-[#007AFF] text-white text-[10px] font-semibold disabled:opacity-50"
                                >
                                  Place
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="bg-white/95 rounded-lg p-1 h-8 w-24 flex items-center justify-center border border-white/10 relative overflow-hidden">
                        <img
                          src={signaturePng}
                          alt="Active Signature"
                          className="h-full max-w-full object-contain"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSignaturePng(null);
                          setHasDrawn(false);
                          setActiveTool("none");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-white/[0.08] text-xs font-semibold text-white flex items-center gap-1 transition-all"
                      >
                        <RotateCcw className="h-3 w-3 text-zinc-400" /> Redraw
                      </button>
                    </div>
                  )}
                </div>

                {activeTool === "sign" && signaturePng && (
                  <button
                    type="button"
                    onClick={handleSignExecute}
                    className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-555 border border-emerald-400/20 font-semibold text-white flex items-center gap-1 transition-all shadow-md shadow-emerald-650/20"
                  >
                    <Signature className="h-3 w-3" />
                    Confirm Signature
                  </button>
                )}
              </div>
            )}

            {activeTab === "pagenum" && (
              <div className="flex items-center w-full justify-between py-1">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Page Numbers:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Position</span>
                    <select
                      value={pageNumberPos}
                      onChange={(e) => setPageNumberPos(e.target.value)}
                      className="bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    >
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApplyPageNumbers}
                  className="px-3 py-1 rounded-lg bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 font-semibold text-white flex items-center gap-1.5 transition-all text-[11px]"
                >
                  <Hash className="h-3 w-3 text-indigo-400" />
                  Apply Page Numbers
                </button>
              </div>
            )}

            {activeTab === "draw" && (
              <div className="flex items-center w-full justify-between py-1">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-zinc-300 uppercase tracking-wider text-[10px]">Freehand Draw:</span>
                  <div className="flex items-center gap-2 bg-zinc-950/40 px-3 py-1 rounded-lg border border-white/[0.04]">
                    <span className="text-[10px] text-zinc-400">Enable Draw Mode</span>
                    <button
                      type="button"
                      onClick={() => setActiveTool(activeTool === "draw" ? "none" : "draw")}
                      className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                        activeTool === "draw" ? "bg-[#007AFF]" : "bg-zinc-800"
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                          activeTool === "draw" ? "translate-x-4" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>

                  {activeTool === "draw" && (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold">Color</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setDrawColor("#ffff00")}
                            className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                              drawColor === "#ffff00"
                                ? "border-emerald-400 scale-110"
                                : "border-white/10 hover:scale-105"
                            }`}
                            style={{ backgroundColor: "#ffff00" }}
                          >
                            {drawColor === "#ffff00" && <Check className="h-2.5 w-2.5 text-black" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDrawColor("#ff0000")}
                            className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                              drawColor === "#ff0000"
                                ? "border-emerald-400 scale-110"
                                : "border-white/10 hover:scale-105"
                            }`}
                            style={{ backgroundColor: "#ff0000" }}
                          >
                            {drawColor === "#ff0000" && <Check className="h-2.5 w-2.5 text-white" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDrawColor("#000000")}
                            className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-all ${
                              drawColor === "#000000"
                                ? "border-emerald-400 scale-110"
                                : "border-white/10 hover:scale-105"
                            }`}
                            style={{ backgroundColor: "#000000" }}
                          >
                            {drawColor === "#000000" && <Check className="h-2.5 w-2.5 text-white" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold">Thickness</span>
                        <input
                          type="range"
                          min="1"
                          max="20"
                          value={drawThickness}
                          onChange={(e) => setDrawThickness(parseInt(e.target.value))}
                          className="w-20 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#007AFF]"
                        />
                        <span className="text-[9px] font-mono text-zinc-550">{drawThickness}px</span>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={handleUndoLastStroke}
                          disabled={!(pathsByPage[activePageIndex] && pathsByPage[activePageIndex].length > 0)}
                          className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-850 border border-white/[0.08] text-[9px] text-white disabled:opacity-40"
                        >
                          Undo Stroke
                        </button>
                        <button
                          type="button"
                          onClick={handleClearDrawing}
                          disabled={!(pathsByPage[activePageIndex] && pathsByPage[activePageIndex].length > 0)}
                          className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-850 border border-white/[0.08] text-[9px] text-rose-450 disabled:opacity-40"
                        >
                          Clear
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {activeTool === "draw" && (pathsByPage[activePageIndex] || []).length > 0 && (
                  <button
                    type="button"
                    onClick={handleDrawExecute}
                    className="px-3 py-1 rounded bg-[#007AFF] hover:bg-[#0066d6] font-semibold text-white flex items-center gap-1.5 transition-all shadow-md shadow-[#007AFF]/25"
                  >
                    <Check className="h-3 w-3" />
                    Confirm Drawing
                  </button>
                )}
              </div>
            )}

          </div>

          {/* Split Layout: Sidebar + Canvas */}
          <div className="flex flex-col-reverse md:flex-row flex-1 w-full gap-2 overflow-hidden">
            
            {/* Left Sidebar (Thumbnails & Organize) */}
            <div className="w-full md:w-64 h-[15vh] md:h-full flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto bg-white/5 backdrop-blur-md rounded-xl p-3 gap-3 shrink-0 hide-scrollbar">
              <div className="p-2.5 bg-zinc-950/20 flex flex-row md:flex-col justify-center items-center gap-1.5 shrink-0 rounded-xl border border-white/5">
                <span className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider text-center">
                  Pages ({pdfDoc.numPages})
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[9px] text-zinc-450 hover:text-white bg-zinc-900/60 px-2 py-0.5 rounded border border-white/[0.08] transition-colors"
                >
                  Clear All
                </button>
              </div>

              <Reorder.Group
                axis={dragAxis}
                values={pageOrder}
                onReorder={setPageOrder}
                className="flex flex-row md:flex-col flex-1 overflow-x-auto md:overflow-y-auto p-0 gap-3 list-none hide-scrollbar w-auto md:w-full h-full md:h-auto"
              >
                {pageOrder.map((pageIdx) => (
                  <Reorder.Item
                    key={pageIdx}
                    value={pageIdx}
                    onDragEnd={handleReorderEnd}
                    className="list-none cursor-grab active:cursor-grabbing shrink-0"
                  >
                    <PageThumbnail
                      pdfDoc={pdfDoc}
                      pageNum={pageIdx + 1}
                      isActive={activePageIndex === pageIdx}
                      onClick={() => setActivePageIndex(pageIdx)}
                      onDelete={(e) => handleDeletePage(pageIdx, e)}
                    />
                  </Reorder.Item>
                ))}
              </Reorder.Group>

              {/* Add PDF Trigger */}
              <div className="p-2 bg-zinc-950/20 flex items-center justify-center shrink-0 rounded-xl border border-white/5">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAddMoreFiles}
                  accept="application/pdf"
                  multiple
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 md:w-full py-2 rounded-xl bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-all"
                >
                  <Upload className="h-3.5 w-3.5 text-[#007AFF]" />
                  Add PDF
                </button>
              </div>
            </div>

            {/* Center Canvas (Active Page Editor Stage) */}
            <div className="flex-1 h-full relative flex items-center justify-center bg-white/5 backdrop-blur-md rounded-xl overflow-hidden">
              
              {/* Floating Page Controls for Active Page */}
              <div className="absolute top-6 right-6 z-10 flex items-center gap-2 bg-zinc-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 shadow-lg select-none">
                <span className="text-[10px] font-bold text-zinc-350 uppercase tracking-wider">
                  Page {activePageIndex + 1}
                </span>
                <div className="h-3 w-[1px] bg-white/10" />
                <button
                  type="button"
                  onClick={(e) => handleRotateSpecificPage(activePageIndex, e)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                  title="Rotate Page"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => handleDeletePage(activePageIndex, e)}
                  className="p-1 rounded-lg text-rose-400 hover:text-rose-350 hover:bg-rose-500/10 transition-colors"
                  title="Delete Page"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="w-full h-full flex items-center justify-center relative">
                <PagePreview
                  pdfDoc={pdfDoc}
                  pageNum={activePageIndex + 1}
                  onSizeCalculated={(sizes) => {
                    setPdfOriginalSize({ width: sizes.originalWidth, height: sizes.originalHeight });
                  }}
                >
                  {/* 1. Crop Overlay Box */}
                  {activeTool === "crop" && (
                    <>
                      {/* Darkened Outer Backdrops */}
                      <div
                        className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                        style={{ left: 0, top: 0, width: "100%", height: `${cropBox.y * 100}%` }}
                      />
                      <div
                        className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                        style={{
                          left: 0,
                          top: `${(cropBox.y + cropBox.height) * 100}%`,
                          width: "100%",
                          height: `${(1 - cropBox.y - cropBox.height) * 100}%`
                        }}
                      />
                      <div
                        className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                        style={{
                          left: 0,
                          top: `${cropBox.y * 100}%`,
                          width: `${cropBox.x * 100}%`,
                          height: `${cropBox.height * 100}%`
                        }}
                      />
                      <div
                        className="absolute bg-black/60 backdrop-blur-[0.5px] pointer-events-none"
                        style={{
                          left: `${(cropBox.x + cropBox.width) * 100}%`,
                          top: `${cropBox.y * 100}%`,
                          width: `${(1 - cropBox.x - cropBox.width) * 100}%`,
                          height: `${cropBox.height * 100}%`
                        }}
                      />

                      {/* Draggable and Resizable Crop Box Selection */}
                      <div
                        onPointerDown={handlePointerDownBoxDrag}
                        onPointerMove={handlePointerMoveBoxDrag}
                        onPointerUp={handlePointerUpBoxDrag}
                        className="absolute border-2 border-[#007AFF] cursor-move select-none animate-fade-in"
                        style={{
                          left: `${cropBox.x * 100}%`,
                          top: `${cropBox.y * 100}%`,
                          width: `${cropBox.width * 100}%`,
                          height: `${cropBox.height * 100}%`,
                          touchAction: "none"
                        }}
                      >
                        {/* Grid Overlay Lines */}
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
                        <div
                          onPointerDown={(e) => handlePointerDownBoxResize(e, "tl")}
                          onPointerMove={handlePointerMoveBoxResize}
                          onPointerUp={handlePointerUpBoxResize}
                          className="resize-handle absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nwse-resize shadow-md hover:scale-125 transition-transform"
                          style={{ touchAction: "none" }}
                        />
                        <div
                          onPointerDown={(e) => handlePointerDownBoxResize(e, "tr")}
                          onPointerMove={handlePointerMoveBoxResize}
                          onPointerUp={handlePointerUpBoxResize}
                          className="resize-handle absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nesw-resize shadow-md hover:scale-125 transition-transform"
                          style={{ touchAction: "none" }}
                        />
                        <div
                          onPointerDown={(e) => handlePointerDownBoxResize(e, "bl")}
                          onPointerMove={handlePointerMoveBoxResize}
                          onPointerUp={handlePointerUpBoxResize}
                          className="resize-handle absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nesw-resize shadow-md hover:scale-125 transition-transform"
                          style={{ touchAction: "none" }}
                        />
                        <div
                          onPointerDown={(e) => handlePointerDownBoxResize(e, "br")}
                          onPointerMove={handlePointerMoveBoxResize}
                          onPointerUp={handlePointerUpBoxResize}
                          className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#007AFF] border border-white rounded-full cursor-nwse-resize shadow-md hover:scale-125 transition-transform"
                          style={{ touchAction: "none" }}
                        />
                      </div>
                    </>
                  )}

                  {/* 2. Signature Overlay Box */}
                  {activeTool === "sign" && signaturePng && (
                    <div
                      onPointerDown={handlePointerDownSigDrag}
                      onPointerMove={handlePointerMoveSigDrag}
                      onPointerUp={handlePointerUpSigDrag}
                      className="absolute border-2 border-dashed border-[#007AFF] cursor-move group/box rounded bg-[#007AFF]/5 backdrop-blur-[0.5px] select-none animate-fade-in"
                      style={{
                        left: `${sigPosition.x * 100}%`,
                        top: `${sigPosition.y * 100}%`,
                        width: `${sigSize.width * 100}%`,
                        height: `${sigSize.height * 100}%`,
                        touchAction: "none"
                      }}
                    >
                      <img
                        src={signaturePng}
                        alt="Drawing"
                        className="w-full h-full object-contain pointer-events-none select-none"
                        draggable={false}
                      />

                      {/* Resize handle at bottom-right corner */}
                      <div
                        onPointerDown={handlePointerDownSigResize}
                        onPointerMove={handlePointerMoveSigResize}
                        onPointerUp={handlePointerUpSigResize}
                        className="resize-handle absolute bottom-[-6px] right-[-6px] w-4.5 h-4.5 bg-[#007AFF] border border-white rounded-full cursor-se-resize shadow-md flex items-center justify-center hover:scale-110 transition-transform"
                        style={{ touchAction: "none" }}
                      />
                    </div>
                  )}

                  {/* 3. Freehand Drawing Overlay */}
                  {activeTool === "draw" && (
                    <svg
                      onPointerDown={handlePointerDownDraw}
                      onPointerMove={handlePointerMoveDraw}
                      onPointerUp={handlePointerUpDraw}
                      className="absolute inset-0 w-full h-full cursor-crosshair select-none touch-none animate-fade-in"
                      viewBox="0 0 1000 1000"
                      preserveAspectRatio="none"
                      style={{ touchAction: "none" }}
                    >
                      {/* Render completed strokes */}
                      {(pathsByPage[activePageIndex] || []).map((stroke, sIdx) => (
                        <polyline
                          key={sIdx}
                          points={stroke.points.map((p) => `${p.x * 1000},${p.y * 1000}`).join(" ")}
                          fill="none"
                          stroke={stroke.color}
                          strokeWidth={stroke.thickness * 2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={stroke.color.toLowerCase() === "#ffff00" ? 0.5 : 1.0}
                        />
                      ))}
                      {/* Render current active stroke */}
                      {currentStroke.length > 0 && (
                        <polyline
                          points={currentStroke.map((p) => `${p.x * 1000},${p.y * 1000}`).join(" ")}
                          fill="none"
                          stroke={drawColor}
                          strokeWidth={drawThickness * 2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={drawColor.toLowerCase() === "#ffff00" ? 0.5 : 1.0}
                        />
                      )}
                    </svg>
                  )}
                </PagePreview>
              </div>

            </div>
          </div>

          {/* Export Modal Overlay */}
          {showExportModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
              <div className="w-full max-w-md bg-neutral-900/90 border border-white/10 shadow-2xl backdrop-blur-xl rounded-2xl p-6 flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Download className="h-5 w-5 text-[#007AFF]" />
                    Export Options
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="text-zinc-400 hover:text-white text-lg font-bold p-1 hover:bg-white/5 rounded-lg transition-colors leading-none"
                  >
                    &times;
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Format selection */}
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Export Format
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setExportFormat("pdf")}
                        className={`py-2 px-3 rounded-xl border font-semibold text-xs transition-all text-center ${
                          exportFormat === "pdf"
                            ? "bg-[#007AFF]/10 border-[#007AFF] text-white"
                            : "bg-zinc-950/40 border-white/[0.04] text-zinc-400 hover:text-white hover:border-white/10"
                        }`}
                      >
                        PDF Document (.pdf)
                      </button>
                      <button
                        type="button"
                        onClick={() => setExportFormat("jpg")}
                        className={`py-2 px-3 rounded-xl border font-semibold text-xs transition-all text-center ${
                          exportFormat === "jpg"
                            ? "bg-[#007AFF]/10 border-[#007AFF] text-white"
                            : "bg-zinc-950/40 border-white/[0.04] text-zinc-400 hover:text-white hover:border-white/10"
                        }`}
                      >
                        JPEG Images (.zip)
                      </button>
                    </div>
                  </div>

                  {/* Compression selection */}
                  <div className={exportFormat === "jpg" ? "opacity-30 pointer-events-none" : ""}>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Compression Level
                    </label>
                    <select
                      disabled={exportFormat === "jpg"}
                      value={compression}
                      onChange={(e) => setCompression(e.target.value as any)}
                      className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-xl px-3 py-2 text-xs text-white outline-none disabled:cursor-not-allowed transition-colors"
                    >
                      <option value="none">None (No compression)</option>
                      <option value="low">Low Compression</option>
                      <option value="medium">Medium Compression</option>
                      <option value="high">High Compression</option>
                    </select>
                  </div>

                  {/* Password protection */}
                  <div className={exportFormat === "jpg" ? "opacity-30 pointer-events-none" : ""}>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
                      Password Protection
                    </label>
                    <input
                      disabled={exportFormat === "jpg"}
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={exportFormat === "jpg" ? "Not available for JPEGs" : "Optional secure password"}
                      className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] focus:ring-1 focus:ring-[#007AFF] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-650 outline-none w-full disabled:cursor-not-allowed transition-colors"
                    />
                  </div>
                </div>

                {/* Modal Footer Buttons */}
                <div className="flex gap-3 pt-2 border-t border-white/10 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white font-semibold text-xs transition-colors border border-white/[0.08]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setShowExportModal(false);
                      await handleExport();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#007AFF] hover:bg-[#0066d6] text-white font-semibold text-xs transition-all shadow-md shadow-[#007AFF]/25"
                  >
                    Confirm & Download
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
