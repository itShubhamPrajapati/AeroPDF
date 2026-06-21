"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import * as pdfjsLib from "pdfjs-dist";
import { PDFDocument } from "pdf-lib";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import { Reorder } from "framer-motion";
import { toast } from "sonner";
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
  RotateCcw
} from "lucide-react";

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
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    let active = true;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (!active) return;
        setRotation(page.rotate);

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
          canvas: canvas
        };

        renderTaskRef.current = page.render(renderContext);
        await renderTaskRef.current.promise;
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering thumbnail page:", err);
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
      className={`group relative rounded-xl p-2 cursor-pointer transition-all duration-200 select-none ${
        isActive
          ? "bg-[#007AFF]/15 border border-[#007AFF] shadow-md shadow-[#007AFF]/10"
          : "bg-zinc-950/40 border border-white/[0.04] hover:bg-zinc-900/60 hover:border-white/[0.12]"
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-24 object-contain rounded bg-[#121214]" />
      
      <div className="flex items-center justify-between mt-2 px-1">
        <span className="text-[10px] font-bold text-zinc-300">
          Page {pageNum}
        </span>
        {rotation > 0 && (
          <span className="text-[8px] font-mono text-zinc-500">
            {rotation}°
          </span>
        )}
      </div>

      {/* Delete button shown on hover */}
      <button
        onClick={onDelete}
        className="absolute top-1 right-1 h-5 w-5 rounded-md bg-rose-500/90 hover:bg-rose-600 border border-rose-400/20 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        title="Delete page"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}

interface PreviewProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onSizeCalculated: (sizes: {
    originalWidth: number;
    originalHeight: number;
  }) => void;
  children?: React.ReactNode;
}

function PagePreview({ pdfDoc, pageNum, canvasRef, onSizeCalculated, children }: PreviewProps) {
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
        <canvas ref={canvasRef} className="max-w-full max-h-full object-contain shadow-lg block" style={{ width: 'auto', height: 'auto' }} />
        {children}
      </div>
    </div>
  );
}

export default function StudioWorkspace() {
  const {
    activeStudioFile,
    setActiveStudioFile,
    rotateStudioFile,
    watermarkStudioFile,
    deleteStudioPages,
    reorderStudioPages,
    addPageNumbersStudioFile,
    cropStudioPage,
    signStudioPage,
    exportStudioFile,
    isProcessing,
    processingStep
  } = usePdf();

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"rotate" | "watermark" | "pagenum" | "crop" | "sign" | "export">("rotate");
  const [loadingDoc, setLoadingDoc] = useState(false);

  // Drag-and-drop page order
  const [pageOrder, setPageOrder] = useState<number[]>([]);

  // Active editing tool overlay
  const [activeTool, setActiveTool] = useState<"none" | "crop" | "sign">("none");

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

  // Drawing Pad state
  const [inkColor, setInkColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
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
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("aeropdf_saved_signature");
      if (stored) {
        setTimeout(() => {
          setSavedSignature(stored);
        }, 0);
      }
    }
  }, []);

  // Initialize Studio Signature Drawing Canvas size and scaling
  useEffect(() => {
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
  }, [activeTab, signaturePng, lineWidth, inkColor]);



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
  }, [activeStudioFile]);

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

          setActiveStudioFile(new Uint8Array(buffer));
          setActivePageIndex(0);
          toast.success(`Loaded "${file.name}" into Studio!`);
        } catch (error) {
          toast.error("Failed to read file.");
        }
      }
    },
    [setActiveStudioFile]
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

  const handleExport = async () => {
    await exportStudioFile(compression, password, exportFormat);
  };

  const handleClear = () => {
    setActiveStudioFile(null);
    setPdfDoc(null);
    setActivePageIndex(0);
  };

  return (
    <div className="w-full">
      {/* 1. Initial State Dropzone */}
      {!activeStudioFile && !isProcessing && (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-3xl p-10 sm:p-16 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${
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

      {/* 3. 3-Panel Studio Layout */}
      {activeStudioFile && pdfDoc && !isProcessing && !loadingDoc && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[72vh] min-h-[550px] animate-fade-in">
          
          {/* Panel A: Left Sidebar (Thumbnails) */}
          <div className="lg:col-span-3 flex flex-col bg-zinc-900/20 border border-white/[0.08] rounded-3xl backdrop-blur-sm overflow-hidden h-full">
            <div className="p-4 border-b border-white/[0.08] bg-zinc-950/20 flex justify-between items-center">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Pages ({pdfDoc.numPages})
              </span>
              <button
                onClick={handleClear}
                className="text-[10px] text-zinc-450 hover:text-white bg-zinc-900/60 px-2 py-1 rounded border border-white/[0.08] transition-colors"
              >
                Clear
              </button>
            </div>
            
            <Reorder.Group
              axis="y"
              values={pageOrder}
              onReorder={setPageOrder}
              className="flex-1 overflow-y-auto p-4 space-y-3 list-none"
            >
              {pageOrder.map((pageIdx) => (
                <Reorder.Item
                  key={pageIdx}
                  value={pageIdx}
                  onDragEnd={handleReorderEnd}
                  className="list-none cursor-grab active:cursor-grabbing"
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

            {/* Add More Files Button */}
            <div className="p-4 border-t border-white/[0.08] bg-zinc-950/20">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAddMoreFiles}
                accept="application/pdf"
                multiple
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
              >
                <Upload className="h-3.5 w-3.5 text-[#007AFF]" />
                Add PDF
              </button>
            </div>
          </div>

          {/* Panel B: Center Stage (Live Preview) */}
          <div className="lg:col-span-6 flex flex-col justify-between items-center bg-zinc-900/10 border border-white/[0.08] rounded-3xl backdrop-blur-sm p-4 h-full relative">
            <div className="w-full flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" /> Previewing Page {activePageIndex + 1}
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                In-Memory Workspace
              </span>
            </div>

            {activeTool === "crop" && (
              <div className="w-full flex items-center justify-between bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-xl mb-3 animate-fade-in">
                <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                  <Crop className="h-3.5 w-3.5 animate-pulse" /> Crop box active on Page {activePageIndex + 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTool("none")}
                    className="text-[10px] text-zinc-300 hover:text-white bg-zinc-900/60 px-2.5 py-1 rounded border border-white/[0.08] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCropExecute}
                    className="text-[10px] text-white bg-amber-650 hover:bg-amber-550 px-3 py-1 rounded font-semibold transition-all shadow-md shadow-amber-600/20"
                  >
                    Confirm Crop
                  </button>
                </div>
              </div>
            )}

            {activeTool === "sign" && signaturePng && (
              <div className="w-full flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-xl mb-3 animate-fade-in">
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Signature className="h-3.5 w-3.5 animate-pulse" /> Signature placement active on Page {activePageIndex + 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setActiveTool("none");
                      setSignaturePng(null);
                    }}
                    className="text-[10px] text-zinc-300 hover:text-white bg-zinc-900/60 px-2.5 py-1 rounded border border-white/[0.08] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSignExecute}
                    className="text-[10px] text-white bg-emerald-650 hover:bg-emerald-550 px-3 py-1 rounded font-semibold transition-all shadow-md shadow-emerald-650/20"
                  >
                    Confirm Signature Stamping
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 w-full flex items-center justify-center p-4 bg-zinc-950/40 rounded-2xl border border-white/[0.04] shadow-inner overflow-hidden">
              <PagePreview
                pdfDoc={pdfDoc}
                pageNum={activePageIndex + 1}
                canvasRef={previewCanvasRef}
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
              </PagePreview>
            </div>

            <div className="mt-3 text-xs text-zinc-400 flex items-center gap-1">
              <FileText className="h-3.5 w-3.5 text-[#00C6FF]" />
              Modified bytes are stored automatically in temporary memory.
            </div>
          </div>
          {/* Panel C: Right Panel (The Toolkit) */}
          <div className="lg:col-span-3 flex flex-col justify-between bg-zinc-900/20 border border-white/[0.08] rounded-3xl backdrop-blur-sm p-4 h-full">
            <div className="flex-1 overflow-y-auto space-y-5">
              
              {/* Tab Selector Header */}
              <div className="grid grid-cols-3 bg-zinc-950/40 p-1 rounded-xl border border-white/[0.04] gap-1">
                <button
                  onClick={() => {
                    setActiveTab("rotate");
                    setActiveTool("none");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "rotate"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <RotateCw className="h-3 w-3" /> Rotate
                </button>
                <button
                  onClick={() => {
                    setActiveTab("crop");
                    setActiveTool("crop");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "crop"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Crop className="h-3 w-3" /> Crop
                </button>
                <button
                  onClick={() => {
                    setActiveTab("watermark");
                    setActiveTool("none");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "watermark"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Type className="h-3 w-3" /> Water
                </button>
                <button
                  onClick={() => {
                    setActiveTab("sign");
                    setActiveTool("none");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "sign"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Signature className="h-3 w-3" /> Sign
                </button>
                <button
                  onClick={() => {
                    setActiveTab("pagenum");
                    setActiveTool("none");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "pagenum"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Hash className="h-3 w-3" /> Numbers
                </button>
                <button
                  onClick={() => {
                    setActiveTab("export");
                    setActiveTool("none");
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all ${
                    activeTab === "export"
                      ? "bg-zinc-900 text-white shadow border border-white/5"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Settings className="h-3 w-3" /> Settings
                </button>
              </div>

              {/* Tab 1: Rotate Controls */}
              {activeTab === "rotate" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Rotate Page</h4>
                    <p className="text-[11px] text-zinc-450">Apply 90-degree rotations in-memory.</p>
                  </div>
                  
                  <div className="space-y-3">
                    <button
                      onClick={handleRotateCurrent}
                      className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] hover:border-white/[0.15] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-fuchsia-400" />
                      Rotate Current Page (Page {activePageIndex + 1})
                    </button>
                    <button
                      onClick={handleRotateAll}
                      className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] hover:border-white/[0.15] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-violet-400" />
                      Rotate All Pages
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 1.5: Crop Controls */}
              {activeTab === "crop" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Crop PDF Page</h4>
                    <p className="text-[11px] text-zinc-450">Define crop margins on the preview canvas.</p>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-zinc-950/40 p-3 rounded-xl border border-white/[0.04] space-y-2">
                      <div className="flex justify-between items-center text-[10px] text-zinc-400">
                        <span>Enable Crop Box Overlay</span>
                        <button
                          onClick={() => setActiveTool(activeTool === "crop" ? "none" : "crop")}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                            activeTool === "crop" ? "bg-[#007AFF]" : "bg-zinc-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-200 ${
                              activeTool === "crop" ? "translate-x-4.5" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {activeTool === "crop" && (
                      <button
                        onClick={handleCropExecute}
                        className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 border border-amber-400/20 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-600/20"
                      >
                        <Crop className="h-3.5 w-3.5" />
                        Confirm Crop
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Watermark Controls */}
              {activeTab === "watermark" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Stamp Watermark</h4>
                    <p className="text-[11px] text-zinc-450">Stamp custom text labels across pages.</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Watermark Text
                      </label>
                      <input
                        type="text"
                        value={watermarkText}
                        onChange={(e) => setWatermarkText(e.target.value)}
                        placeholder="CONFIDENTIAL"
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] focus:ring-1 focus:ring-[#007AFF] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Layout Position
                      </label>
                      <select
                        value={watermarkPos}
                        onChange={(e) => setWatermarkPos(e.target.value)}
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-xl px-3 py-2 text-xs text-white outline-none transition-colors"
                      >
                        <option value="center">Center (45° Rotate)</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-right">Top Right</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                      </select>
                    </div>

                    <button
                      onClick={handleApplyWatermark}
                      className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <Type className="h-3.5 w-3.5 text-cyan-400" />
                      Apply Text Watermark
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2.2: Sign Controls */}
              {activeTab === "sign" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Sign PDF Page</h4>
                    <p className="text-[11px] text-zinc-450">Draw a signature and place it on the canvas.</p>
                  </div>

                  {!signaturePng ? (
                    <div className="space-y-3">
                      {/* Saved Signature Section */}
                      {savedSignature && (
                        <div className="p-3 rounded-2xl bg-zinc-950/40 border border-white/5 flex flex-col items-center gap-3">
                          <div className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                            Saved Signature
                          </div>
                          <div className="bg-white/95 rounded-xl p-1.5 h-16 w-full flex items-center justify-center border border-white/10 shadow-inner relative overflow-hidden">
                            <img
                              src={savedSignature}
                              alt="Saved Signature"
                              className="h-full max-w-full object-contain"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              applySavedSignature(savedSignature);
                              setActiveTool("sign");
                            }}
                            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-650/20"
                          >
                            <Check className="h-3.5 w-3.5" /> Place Saved Signature
                          </button>
                        </div>
                      )}

                      {/* Canvas drawing container */}
                      <div className="bg-white rounded-2xl p-2 border border-white/10 shadow-inner relative">
                        <canvas
                          ref={sigPadCanvasRef}
                          className="w-full h-32 bg-white rounded-xl cursor-crosshair touch-none"
                          onPointerDown={startDrawing}
                          onPointerMove={draw}
                          onPointerUp={stopDrawing}
                        />
                        {!hasDrawn && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                            <span className="text-zinc-400 text-[10px] font-medium bg-zinc-100 px-2 py-0.5 rounded-full border border-zinc-200 shadow-sm animate-pulse">
                              Draw here
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Controls Row */}
                      <div className="flex items-center justify-between">
                        {/* Ink Colors selection */}
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInkColor("#000000")}
                            className={`h-5 w-5 rounded-full border flex items-center justify-center transition-all ${
                              inkColor === "#000000"
                                ? "border-emerald-400 scale-115 ring-2 ring-emerald-500/20"
                                : "border-white/10 hover:scale-105"
                            }`}
                            style={{ backgroundColor: "#000000" }}
                            title="Black Ink"
                          >
                            {inkColor === "#000000" && <Check className="h-2.5 w-2.5 text-white" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setInkColor("#0052cc")}
                            className={`h-5 w-5 rounded-full border flex items-center justify-center transition-all ${
                              inkColor === "#0052cc"
                                ? "border-emerald-400 scale-115 ring-2 ring-emerald-500/20"
                                : "border-white/10 hover:scale-105"
                            }`}
                            style={{ backgroundColor: "#0052cc" }}
                            title="Blue Ink"
                          >
                            {inkColor === "#0052cc" && <Check className="h-2.5 w-2.5 text-white" />}
                          </button>
                        </div>

                        {/* Pen thickness selection */}
                        <div className="flex items-center gap-1 bg-zinc-950/40 p-0.5 rounded-lg border border-white/5">
                          <button
                            type="button"
                            onClick={() => setLineWidth(2)}
                            className={`text-[9px] px-1.5 py-0.5 rounded font-semibold transition-all ${
                              lineWidth === 2 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            Fine
                          </button>
                          <button
                            type="button"
                            onClick={() => setLineWidth(3.5)}
                            className={`text-[9px] px-1.5 py-0.5 rounded font-semibold transition-all ${
                              lineWidth === 3.5 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            Med
                          </button>
                          <button
                            type="button"
                            onClick={() => setLineWidth(5)}
                            className={`text-[9px] px-1.5 py-0.5 rounded font-semibold transition-all ${
                              lineWidth === 5 ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            Thick
                          </button>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={clearCanvas}
                          disabled={!hasDrawn}
                          className="flex-1 py-2 rounded-xl bg-zinc-900/40 text-white font-medium text-xs border border-white/[0.08] hover:bg-zinc-900/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        >
                          <RotateCcw className="h-3 w-3" /> Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveSignature();
                            setActiveTool("sign");
                          }}
                          disabled={!hasDrawn}
                          className="flex-1 py-2 rounded-xl bg-[#007AFF] text-white font-semibold text-xs hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        >
                          Place Signature
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-3 rounded-2xl bg-zinc-950/40 border border-white/5 space-y-3">
                        <div className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider text-center">
                          Active Signature Overlay
                        </div>
                        <div className="bg-white/95 rounded-xl p-1.5 h-16 w-full flex items-center justify-center border border-white/10 shadow-inner relative overflow-hidden">
                          <img
                            src={signaturePng}
                            alt="Active Signature"
                            className="h-full max-w-full object-contain"
                          />
                        </div>
                        <button
                          onClick={() => {
                            setSignaturePng(null);
                            setHasDrawn(false);
                            setActiveTool("none");
                          }}
                          className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/[0.08] text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-all"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-zinc-400" /> Redraw Signature
                        </button>
                      </div>

                      {activeTool === "sign" && (
                        <button
                          onClick={handleSignExecute}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/20 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-650/20"
                        >
                          <Signature className="h-3.5 w-3.5" />
                          Confirm Signature Stamping
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2.5: Page Numbers Controls */}
              {activeTab === "pagenum" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Page Numbers</h4>
                    <p className="text-[11px] text-zinc-450">Stamp sequence page numbers on document.</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Layout Position
                      </label>
                      <select
                        value={pageNumberPos}
                        onChange={(e) => setPageNumberPos(e.target.value)}
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-xl px-3 py-2 text-xs text-white outline-none transition-colors"
                      >
                        <option value="bottom-center">Bottom Center</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="top-center">Top Center</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-right">Top Right</option>
                      </select>
                    </div>

                    <button
                      onClick={handleApplyPageNumbers}
                      className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-[#007AFF]/10 border border-white/[0.08] hover:border-[#007AFF]/30 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
                    >
                      <Hash className="h-3.5 w-3.5 text-indigo-400" />
                      Apply Page Numbers
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 3: Settings Tab */}
              {activeTab === "export" && (
                <div className="space-y-4 animate-fade-in text-left">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Export Settings</h4>
                    <p className="text-[11px] text-zinc-450">Optionally secure or optimize streams.</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Export Format
                      </label>
                      <select
                        value={exportFormat}
                        onChange={(e) => setExportFormat(e.target.value as "pdf" | "jpg")}
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-xl px-3 py-2 text-xs text-white outline-none transition-colors"
                      >
                        <option value="pdf">PDF Document (.pdf)</option>
                        <option value="jpg">JPEG Images (.zip)</option>
                      </select>
                    </div>

                    <div className={exportFormat === "jpg" ? "opacity-40 pointer-events-none transition-opacity duration-200" : "transition-opacity duration-200"}>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Compression Level
                      </label>
                      <select
                        disabled={exportFormat === "jpg"}
                        value={compression}
                        onChange={(e) => setCompression(e.target.value as any)}
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] rounded-xl px-3 py-2 text-xs text-white outline-none transition-colors disabled:cursor-not-allowed"
                      >
                        <option value="none">None (No compression)</option>
                        <option value="low">Low Compression</option>
                        <option value="medium">Medium Compression</option>
                        <option value="high">High Compression</option>
                      </select>
                    </div>

                    <div className={exportFormat === "jpg" ? "opacity-40 pointer-events-none transition-opacity duration-200" : "transition-opacity duration-200"}>
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                        Password Protection
                      </label>
                      <input
                        disabled={exportFormat === "jpg"}
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={exportFormat === "jpg" ? "Not applicable for JPEGs" : "Optional secure password"}
                        className="w-full bg-zinc-950/60 border border-white/[0.08] hover:border-white/[0.15] focus:border-[#007AFF] focus:ring-1 focus:ring-[#007AFF] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-650 outline-none transition-colors disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Export CTA Button */}
            <div className="mt-4 pt-4 border-t border-white/[0.08]">
              <button
                onClick={handleExport}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#007AFF] to-[#00C6FF] text-white font-bold text-sm hover:from-[#0066d6] hover:to-[#00a8e8] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export Studio File
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
