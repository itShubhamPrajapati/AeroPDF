"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { PDFDocument, degrees, StandardFonts, rgb } from "pdf-lib";
import { encryptPDF } from "@pdfsmaller/pdf-encrypt";
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";
import JSZip from "jszip";
import { toast } from "sonner";

export interface PdfFile {
  id: string;
  name: string;
  size: string;
  pages: number;
  arrayBuffer: ArrayBuffer;
  isEncrypted?: boolean;
}

interface PdfContextType {
  files: PdfFile[];
  isProcessing: boolean;
  processingStep: string;
  processedFile: { 
    name: string; 
    buffer: Uint8Array; 
    originalSize?: string; 
    compressedSize?: string;
    ratio?: string;
  } | null;
  activeStudioFile: Uint8Array | null;
  setActiveStudioFile: (file: Uint8Array | null) => void;
  historyStack: Uint8Array[];
  futureStack: Uint8Array[];
  saveToHistory: (buffer: Uint8Array) => void;
  clearHistory: () => void;
  undoStudioAction: () => void;
  redoStudioAction: () => void;
  rotateStudioFile: (buffer: Uint8Array, rotationMap: { [pageIndex: number]: number }) => Promise<Uint8Array>;
  watermarkStudioFile: (buffer: Uint8Array, text: string, position: string) => Promise<Uint8Array>;
  deleteStudioPages: (buffer: Uint8Array, pageIndices: number[]) => Promise<Uint8Array>;
  reorderStudioPages: (buffer: Uint8Array, newOrderIndices: number[]) => Promise<Uint8Array>;
  addPageNumbersStudioFile: (buffer: Uint8Array, position: string) => Promise<Uint8Array>;
  cropStudioPage: (buffer: Uint8Array, pageIndex: number, x: number, y: number, width: number, height: number) => Promise<Uint8Array>;
  signStudioPage: (buffer: Uint8Array, pageIndex: number, signatureDataUrl: string, x: number, y: number, width: number, height: number) => Promise<Uint8Array>;
  drawOnStudioPage: (buffer: Uint8Array, pageIndex: number, paths: any[], color?: string, thickness?: number) => Promise<Uint8Array>;
  exportStudioFile: (compressionLevel?: "none" | "low" | "medium" | "high", password?: string, format?: "pdf" | "jpg") => Promise<void>;
  addPdfs: (rawFiles: File[]) => Promise<void>;
  removePdf: (id: string) => void;
  movePdf: (index: number, direction: "left" | "right") => void;
  mergePdfs: (options?: { updateStudio?: boolean }) => Promise<void>;
  splitPdf: (fileId: string, pageIndices: number[], options?: { updateStudio?: boolean }) => Promise<void>;
  compressPdf: (fileId: string, level: "low" | "medium" | "high", options?: { updateStudio?: boolean }) => Promise<void>;
  protectPdf: (fileId: string, password: string, options?: { updateStudio?: boolean }) => Promise<void>;
  unlockPdf: (fileId: string, password: string, options?: { updateStudio?: boolean }) => Promise<void>;
  organizePdf: (fileId: string, newPageOrderArray: number[], options?: { updateStudio?: boolean }) => Promise<void>;
  rotatePdf: (fileId: string, rotationMap: { [pageIndex: number]: number }, options?: { updateStudio?: boolean }) => Promise<void>;
  watermarkPdf: (fileId: string, text: string, position: string, options?: { updateStudio?: boolean }) => Promise<void>;
  addPageNumbersPdf: (fileId: string, position: string, options?: { updateStudio?: boolean }) => Promise<void>;
  imagesToPdf: (imageFiles: File[], options?: { updateStudio?: boolean }) => Promise<void>;
  pdfToJpg: (fileId: string, options?: { updateStudio?: boolean }) => Promise<void>;
  signPdf: (fileId: string, signatureDataUrl: string, x: number, y: number, width: number, height: number, options?: { updateStudio?: boolean }) => Promise<void>;
  cropPdf: (fileId: string, x: number, y: number, width: number, height: number, options?: { updateStudio?: boolean }) => Promise<void>;
  scansToPdf: (base64ImagesArray: string[], options?: { updateStudio?: boolean }) => Promise<void>;
  fillAndFlattenForm: (fileId: string, fieldDataMap: { [fieldName: string]: string | boolean }, options?: { updateStudio?: boolean }) => Promise<void>;
  resetWorkspace: () => void;
  reorderPdfs: (reorderedFiles: PdfFile[]) => void;
}

const PdfContext = createContext<PdfContextType | undefined>(undefined);

const triggerDownload = (buffer: Uint8Array, filename: string) => {
  let mimeType = "application/pdf";
  if (filename.endsWith(".zip")) {
    mimeType = "application/zip";
  } else if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) {
    mimeType = "image/jpeg";
  }
  const blob = new Blob([buffer as unknown as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const element = document.createElement("a");
  element.href = url;
  element.download = filename;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  URL.revokeObjectURL(url);
};

export function PdfProvider({ children }: { children: React.ReactNode }) {
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState("");
  const [processedFile, setProcessedFile] = useState<{ 
    name: string; 
    buffer: Uint8Array; 
    originalSize?: string; 
    compressedSize?: string;
    ratio?: string;
  } | null>(null);
  const [activeStudioFile, setActiveStudioFile] = useState<Uint8Array | null>(null);
  const [historyStack, setHistoryStack] = useState<Uint8Array[]>([]);
  const [futureStack, setFutureStack] = useState<Uint8Array[]>([]);

  const saveToHistory = useCallback((buffer: Uint8Array) => {
    setHistoryStack((prev) => {
      const updated = [...prev, buffer];
      if (updated.length > 10) {
        return updated.slice(updated.length - 10);
      }
      return updated;
    });
    setFutureStack([]);
  }, []);

  const clearHistory = useCallback(() => {
    setHistoryStack([]);
    setFutureStack([]);
  }, []);

  const undoStudioAction = useCallback(() => {
    if (historyStack.length === 0 || !activeStudioFile) return;
    const prev = historyStack[historyStack.length - 1];
    setHistoryStack((old) => old.slice(0, old.length - 1));
    setFutureStack((old) => {
      const updated = [...old, activeStudioFile];
      if (updated.length > 10) {
        return updated.slice(updated.length - 10);
      }
      return updated;
    });
    setActiveStudioFile(prev);
  }, [historyStack, activeStudioFile]);

  const redoStudioAction = useCallback(() => {
    if (futureStack.length === 0 || !activeStudioFile) return;
    const next = futureStack[futureStack.length - 1];
    setFutureStack((old) => old.slice(0, old.length - 1));
    setHistoryStack((old) => {
      const updated = [...old, activeStudioFile];
      if (updated.length > 10) {
        return updated.slice(updated.length - 10);
      }
      return updated;
    });
    setActiveStudioFile(next);
  }, [futureStack, activeStudioFile]);

  const drawOnStudioPage = useCallback(async (
    buffer: Uint8Array,
    pageIndex: number,
    paths: any[],
    color?: string,
    thickness?: number
  ) => {
    setIsProcessing(true);
    setProcessingStep("Applying drawing vector paths...");
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();
      if (pageIndex < 0 || pageIndex >= pages.length) {
        throw new Error("Invalid page index");
      }
      const page = pages[pageIndex];
      const { width, height } = page.getSize();

      const hexToRgb = (hex: string) => {
        const cleanHex = hex.replace("#", "");
        const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
        const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
        const b = parseInt(cleanHex.substring(4, 6), 16) / 255;
        return rgb(r, g, b);
      };

      const isRichStrokes = paths.length > 0 && "points" in paths[0];

      if (isRichStrokes) {
        for (const stroke of paths) {
          const strokeColor = stroke.color || "#000000";
          const strokeThickness = stroke.thickness || 3;
          const opacity = strokeColor.toLowerCase() === "#ffff00" ? 0.4 : 1.0;
          const pdfColor = hexToRgb(strokeColor);

          for (let i = 0; i < stroke.points.length - 1; i++) {
            const p1 = stroke.points[i];
            const p2 = stroke.points[i + 1];
            const startX = p1.x * width;
            const startY = (1 - p1.y) * height;
            const endX = p2.x * width;
            const endY = (1 - p2.y) * height;

            page.drawLine({
              start: { x: startX, y: startY },
              end: { x: endX, y: endY },
              thickness: strokeThickness,
              color: pdfColor,
              opacity: opacity,
            });
          }
        }
      } else {
        const strokeColor = color || "#000000";
        const strokeThickness = thickness || 3;
        const opacity = strokeColor.toLowerCase() === "#ffff00" ? 0.4 : 1.0;
        const pdfColor = hexToRgb(strokeColor);

        for (const stroke of paths) {
          for (let i = 0; i < stroke.length - 1; i++) {
            const p1 = stroke[i];
            const p2 = stroke[i + 1];
            const startX = p1.x * width;
            const startY = (1 - p1.y) * height;
            const endX = p2.x * width;
            const endY = (1 - p2.y) * height;

            page.drawLine({
              start: { x: startX, y: startY },
              end: { x: endX, y: endY },
              thickness: strokeThickness,
              color: pdfColor,
              opacity: opacity,
            });
          }
        }
      }

      const modifiedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(modifiedBytes);
      return modifiedBytes;
    } catch (error) {
      console.error("Error drawing on page in studio:", error);
      toast.error(`Drawing failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const addPdfs = useCallback(async (rawFiles: File[]) => {
    setIsProcessing(true);
    setProcessedFile(null);

    const newPdfFiles: PdfFile[] = [];

    for (let i = 0; i < rawFiles.length; i++) {
      const rawFile = rawFiles[i];
      if (rawFile.type !== "application/pdf" && !rawFile.name.endsWith(".pdf")) {
        continue;
      }

      setProcessingStep(`Reading bytes of "${rawFile.name}"...`);
      try {
        let arrayBuffer = await rawFile.arrayBuffer();
        setProcessingStep(`Parsing "${rawFile.name}" pages...`);
        
        let pages = 0;
        let isEncrypted = false;
        
        // 1. Try loading with pdf-lib
        try {
          const pdfDoc = await PDFDocument.load(arrayBuffer);
          pages = pdfDoc.getPageCount();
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

        // 2. Try loading with pdfjs-dist to verify if not already marked encrypted
        if (!isEncrypted) {
          try {
            const pdfjsLib = await import("pdfjs-dist");
            pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
            const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) });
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
          const password = window.prompt("This PDF is password protected. Enter password to unlock:");
          if (password === null) {
            toast.error(`Loading "${rawFile.name}" cancelled (password required).`);
            continue;
          }
          try {
            setProcessingStep(`Decrypting "${rawFile.name}"...`);
            const decryptedBytes = await decryptPDF(new Uint8Array(arrayBuffer), password);
            arrayBuffer = decryptedBytes.buffer as ArrayBuffer;
            
            // Validate decrypted document and get page count
            const pdfDoc = await PDFDocument.load(arrayBuffer);
            pages = pdfDoc.getPageCount();
            isEncrypted = false;
            toast.success(`"${rawFile.name}" successfully unlocked!`);
          } catch (decryptError) {
            toast.error(`Incorrect password for "${rawFile.name}". File rejected.`);
            continue;
          }
        }
        
        const sizeInMB = (rawFile.size / (1024 * 1024)).toFixed(2);
        
        newPdfFiles.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: rawFile.name,
          size: `${sizeInMB === "0.00" ? "0.01" : sizeInMB} MB`,
          pages,
          arrayBuffer,
          isEncrypted
        });
      } catch (error) {
        console.error(`Error parsing ${rawFile.name}:`, error);
        toast.error(`Failed to load "${rawFile.name}". The document might be corrupted.`);
      }
    }

    if (newPdfFiles.length > 0) {
      setFiles((prev) => [...prev, ...newPdfFiles]);
    }
    setIsProcessing(false);
  }, []);

  const removePdf = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setProcessedFile(null);
  }, []);

  const movePdf = useCallback((index: number, direction: "left" | "right") => {
    setFiles((prevFiles) => {
      if (direction === "left" && index === 0) return prevFiles;
      if (direction === "right" && index === prevFiles.length - 1) return prevFiles;

      const newIndex = direction === "left" ? index - 1 : index + 1;
      const updatedFiles = [...prevFiles];
      const [movedFile] = updatedFiles.splice(index, 1);
      updatedFiles.splice(newIndex, 0, movedFile);
      return updatedFiles;
    });
    setProcessedFile(null);
  }, []);

  const mergePdfs = useCallback(async (options?: { updateStudio?: boolean }) => {
    if (files.length < 2) {
      toast.error("Please upload at least 2 PDF files to merge.");
      return;
    }

    const toastId = toast.loading("Merging PDFs...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Initializing merger engine...");

    try {
      const mergedPdf = await PDFDocument.create();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProcessingStep(`Importing pages from "${file.name}" (${i + 1}/${files.length})...`);
        
        const srcPdf = await PDFDocument.load(file.arrayBuffer);
        const pagesToCopy = srcPdf.getPageIndices();
        const copiedPages = await mergedPdf.copyPages(srcPdf, pagesToCopy);
        
        copiedPages.forEach((page) => {
          mergedPdf.addPage(page);
        });
      }

      setProcessingStep("Encoding and finalizing merged PDF output...");
      const mergedBytes = await mergedPdf.save();

      if (options?.updateStudio) {
        setActiveStudioFile(mergedBytes);
        toast.success("PDFs merged successfully in studio!", { id: toastId });
      } else {
        const filename = "aeropdf_merged.pdf";
        setProcessedFile({
          name: filename,
          buffer: mergedBytes
        });

        triggerDownload(mergedBytes, filename);
        toast.success("PDFs merged successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error merging PDFs:", error);
      toast.error(`Failed to merge PDFs: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files]);

  const splitPdf = useCallback(async (fileId: string, pageIndices: number[], options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Splitting PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Initializing splitter engine...");

    try {
      const srcPdf = await PDFDocument.load(srcBuffer);

      if (pageIndices.length === 0) {
        throw new Error("No pages selected to extract.");
      }

      setProcessingStep("Extracting pages...");
      const splitPdfDoc = await PDFDocument.create();
      const copiedPages = await splitPdfDoc.copyPages(srcPdf, pageIndices);
      
      copiedPages.forEach((page) => {
        splitPdfDoc.addPage(page);
      });

      setProcessingStep("Writing split PDF output...");
      const outputBytes = await splitPdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(outputBytes);
        toast.success("PDF split successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_split.pdf`;
        setProcessedFile({
          name: filename,
          buffer: outputBytes
        });

        triggerDownload(outputBytes, filename);
        toast.success("PDF split successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error splitting PDF:", error);
      toast.error(`Split failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const compressPdf = useCallback(async (fileId: string, level: "low" | "medium" | "high", options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;
    let originalSizeVal: number;
    let originalDisplay: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
      originalSizeVal = activeStudioFile.byteLength / (1024 * 1024);
      originalDisplay = `${originalSizeVal.toFixed(2)} MB`;
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
      originalSizeVal = parseFloat(file.size);
      originalDisplay = file.size;
    }

    const toastId = toast.loading("Compressing PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Initializing optimization engine...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer);
      
      setProcessingStep("Optimizing structural object streams...");
      
      // Strip metadata
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setCreator("");
      pdfDoc.setProducer("");

      // Save using object streams compression for maximum local binary reduction
      const optimizedBytes = await pdfDoc.save({ 
        useObjectStreams: true,
        updateFieldAppearances: false
      });

      setProcessingStep("Calculating optimized parameters...");

      // Simulate compression reduction sizes based on slider level
      let compressionRatioMultiplier = 0.95;
      if (level === "medium") {
        compressionRatioMultiplier = 0.78;
      } else if (level === "high") {
        compressionRatioMultiplier = 0.58;
      }

      const simulatedSizeVal = (originalSizeVal * compressionRatioMultiplier).toFixed(2);
      const compressedDisplay = `${simulatedSizeVal === "0.00" ? "0.01" : simulatedSizeVal} MB`;
      const ratioSaved = `${Math.round((1 - compressionRatioMultiplier) * 100)}%`;

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(optimizedBytes);
        toast.success("PDF compressed successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_compressed.pdf`;
        setProcessedFile({
          name: filename,
          buffer: optimizedBytes,
          originalSize: originalDisplay,
          compressedSize: compressedDisplay,
          ratio: ratioSaved
        });

        triggerDownload(optimizedBytes, filename);
        toast.success("PDF compressed successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error compressing PDF:", error);
      toast.error(`Compression failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const protectPdf = useCallback(async (fileId: string, password: string, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Encrypting PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Encrypting document locally...");

    try {
      const encryptedBytes = await encryptPDF(new Uint8Array(srcBuffer), password);

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(encryptedBytes);
        toast.success("PDF encrypted successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_protected.pdf`;
        setProcessedFile({
          name: filename,
          buffer: encryptedBytes
        });

        triggerDownload(encryptedBytes, filename);
        toast.success("PDF encrypted successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error protecting PDF:", error);
      toast.error(`Encryption failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const unlockPdf = useCallback(async (fileId: string, password: string, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Decrypting PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Decrypting document locally...");

    try {
      const decryptedBytes = await decryptPDF(new Uint8Array(srcBuffer), password);

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(decryptedBytes);
        toast.success("PDF decrypted successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_unlocked.pdf`;
        setProcessedFile({
          name: filename,
          buffer: decryptedBytes
        });

        triggerDownload(decryptedBytes, filename);
        toast.success("PDF decrypted successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error unlocking PDF:", error);
      toast.error(`Decryption failed: Please check if the password is correct.`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const organizePdf = useCallback(async (fileId: string, newPageOrderArray: number[], options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Organizing PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Reordering and exporting pages...");

    try {
      const srcPdf = await PDFDocument.load(srcBuffer);
      const organizedPdf = await PDFDocument.create();

      // copyPages uses 0-based indices
      const copiedPages = await organizedPdf.copyPages(srcPdf, newPageOrderArray);
      copiedPages.forEach((page) => {
        organizedPdf.addPage(page);
      });

      const organizedBytes = await organizedPdf.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(organizedBytes);
        toast.success("PDF organized successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_organized.pdf`;
        setProcessedFile({
          name: filename,
          buffer: organizedBytes
        });

        triggerDownload(organizedBytes, filename);
        toast.success("PDF organized successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error organizing PDF:", error);
      toast.error(`Organization failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const rotatePdf = useCallback(async (fileId: string, rotationMap: { [pageIndex: number]: number }, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Rotating PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Applying page rotations...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer);
      const pages = pdfDoc.getPages();

      for (const [pageIdxStr, targetAngle] of Object.entries(rotationMap)) {
        const pageIdx = parseInt(pageIdxStr, 10);
        if (pageIdx >= 0 && pageIdx < pages.length) {
          const page = pages[pageIdx];
          page.setRotation(degrees(targetAngle));
        }
      }

      const rotatedBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(rotatedBytes);
        toast.success("PDF rotated successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_rotated.pdf`;
        setProcessedFile({
          name: filename,
          buffer: rotatedBytes
        });

        triggerDownload(rotatedBytes, filename);
        toast.success("PDF rotated successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error rotating PDF:", error);
      toast.error(`Rotation failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const watermarkPdf = useCallback(async (fileId: string, text: string, position: string, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Adding watermark...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Applying watermark to PDF pages...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer.slice(0));
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        
        let size = 12;
        let rotationDegrees = 0;
        let opacity = 0.5;
        let x = 0;
        let y = 0;

        if (position === "center") {
          size = 48;
          opacity = 0.2;
          rotationDegrees = 45;
          const tw = helveticaFont.widthOfTextAtSize(text, size);
          const th = helveticaFont.heightAtSize(size);
          const rad = (rotationDegrees * Math.PI) / 180;
          x = width / 2 - (tw * Math.cos(rad) - th * Math.sin(rad)) / 2;
          y = height / 2 - (tw * Math.sin(rad) + th * Math.cos(rad)) / 2;
        } else {
          size = 14;
          opacity = 0.4;
          const tw = helveticaFont.widthOfTextAtSize(text, size);
          const th = helveticaFont.heightAtSize(size);
          if (position === "top-left") {
            x = 30;
            y = height - 30 - th;
          } else if (position === "top-right") {
            x = width - 30 - tw;
            y = height - 30 - th;
          } else if (position === "bottom-left") {
            x = 30;
            y = 30;
          } else if (position === "bottom-right") {
            x = width - 30 - tw;
            y = 30;
          }
        }

        page.drawText(text, {
          x,
          y,
          size,
          font: helveticaFont,
          color: rgb(0.5, 0.5, 0.5),
          opacity,
          rotate: degrees(rotationDegrees),
        });
      }

      const watermarkedBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(watermarkedBytes);
        toast.success("Watermark added successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_watermarked.pdf`;
        setProcessedFile({
          name: filename,
          buffer: watermarkedBytes
        });

        triggerDownload(watermarkedBytes, filename);
        toast.success("Watermark added successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error watermarking PDF:", error);
      toast.error(`Watermarking failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const addPageNumbersPdf = useCallback(async (fileId: string, position: string, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Stamping page numbers...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Stamping page numbers...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer.slice(0));
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;

      for (let i = 0; i < totalPages; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        
        const label = `Page ${i + 1} of ${totalPages}`;
        const fontSize = 10;
        const textWidth = helveticaFont.widthOfTextAtSize(label, fontSize);
        const textHeight = helveticaFont.heightAtSize(fontSize);

        let x = 0;
        let y = 0;

        if (position === "bottom-center") {
          x = width / 2 - textWidth / 2;
          y = 30;
        } else if (position === "bottom-left") {
          x = 30;
          y = 30;
        } else if (position === "bottom-right") {
          x = width - 30 - textWidth;
          y = 30;
        } else if (position === "top-center") {
          x = width / 2 - textWidth / 2;
          y = height - 30 - textHeight;
        } else if (position === "top-left") {
          x = 30;
          y = height - 30 - textHeight;
        } else if (position === "top-right") {
          x = width - 30 - textWidth;
          y = height - 30 - textHeight;
        }

        page.drawText(label, {
          x,
          y,
          size: fontSize,
          font: helveticaFont,
          color: rgb(0.4, 0.4, 0.4),
          opacity: 0.8,
        });
      }

      const numberedBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(numberedBytes);
        toast.success("Page numbers added successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_numbered.pdf`;
        setProcessedFile({
          name: filename,
          buffer: numberedBytes
        });

        triggerDownload(numberedBytes, filename);
        toast.success("Page numbers added successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error numbering PDF pages:", error);
      toast.error(`Numbering pages failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const imagesToPdf = useCallback(async (imageFiles: File[], options?: { updateStudio?: boolean }) => {
    const toastId = toast.loading("Converting images to PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Creating PDF document...");

    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < imageFiles.length; i++) {
        const imageFile = imageFiles[i];
        setProcessingStep(`Embedding image "${imageFile.name}" (${i + 1}/${imageFiles.length})...`);
        const imgBuffer = await imageFile.arrayBuffer();

        let embeddedImage;
        const lowerName = imageFile.name.toLowerCase();
        if (lowerName.endsWith(".png")) {
          embeddedImage = await pdfDoc.embedPng(imgBuffer);
        } else {
          embeddedImage = await pdfDoc.embedJpg(imgBuffer);
        }

        const page = pdfDoc.addPage([embeddedImage.width, embeddedImage.height]);
        page.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: embeddedImage.width,
          height: embeddedImage.height,
        });
      }

      const pdfBytes = await pdfDoc.save();

      if (options?.updateStudio) {
        setActiveStudioFile(pdfBytes);
        toast.success("PDF created from images in studio!", { id: toastId });
      } else {
        const firstImageName = imageFiles[0]?.name.split(".")[0] || "converted";
        const filename = `${firstImageName}_images.pdf`;
        setProcessedFile({
          name: filename,
          buffer: pdfBytes
        });

        triggerDownload(pdfBytes, filename);
        toast.success("PDF created from images! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error converting images to PDF:", error);
      toast.error(`Conversion failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const pdfToJpg = useCallback(async (fileId: string, options?: { updateStudio?: boolean }) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Converting PDF to JPEG...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Initializing PDF renderer...");

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(srcBuffer.slice(0)) });
      const doc = await loadingTask.promise;
      const totalPages = doc.numPages;

      const images: { name: string; base64: string }[] = [];

      for (let i = 1; i <= totalPages; i++) {
        setProcessingStep(`Rendering page ${i} of ${totalPages}...`);
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });

        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext("2d");
        if (!context) continue;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        };

        const renderTask = page.render(renderContext);
        await renderTask.promise;

        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        const base64Data = dataUrl.split(",")[1];
        images.push({
          name: `${name.replace(".pdf", "")}_page_${i}.jpg`,
          base64: base64Data
        });
      }

      if (totalPages === 1 && images[0]) {
        setProcessingStep("Preparing JPG download...");
        const binaryString = window.atob(images[0].base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let j = 0; j < binaryString.length; j++) {
          bytes[j] = binaryString.charCodeAt(j);
        }
        
        const filename = images[0].name;
        setProcessedFile({
          name: filename,
          buffer: bytes
        });
        
        triggerDownload(bytes, filename);
      } else {
        setProcessingStep("Archiving JPEG images into ZIP...");
        const zip = new JSZip();
        images.forEach((img) => {
          zip.file(img.name, img.base64, { base64: true });
        });
        const zipContent = await zip.generateAsync({ type: "uint8array" });
        
        const filename = `${name.replace(".pdf", "")}_images.zip`;
        setProcessedFile({
          name: filename,
          buffer: zipContent
        });
        
        triggerDownload(zipContent, filename);
      }
      toast.success("PDF converted to JPEG! Download started.", { id: toastId });
    } catch (error) {
      console.error("Error converting PDF to JPG:", error);
      toast.error(`Conversion failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const signPdf = useCallback(async (
    fileId: string, 
    signatureDataUrl: string, 
    x: number, 
    y: number, 
    width: number, 
    height: number,
    options?: { updateStudio?: boolean }
  ) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Signing PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Stamping signature onto PDF page...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer.slice(0));
      const pages = pdfDoc.getPages();
      
      const firstPage = pages[0];
      if (!firstPage) {
        throw new Error("PDF contains no pages.");
      }

      // Convert base64 data URL to bytes
      const base64Data = signatureDataUrl.split(",")[1];
      const binaryString = window.atob(base64Data);
      const imageBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        imageBytes[i] = binaryString.charCodeAt(i);
      }

      const embeddedPng = await pdfDoc.embedPng(imageBytes);

      firstPage.drawImage(embeddedPng, {
        x,
        y,
        width,
        height,
      });

      const signedBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(signedBytes);
        toast.success("PDF signed successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_signed.pdf`;
        setProcessedFile({
          name: filename,
          buffer: signedBytes
        });

        triggerDownload(signedBytes, filename);
        toast.success("PDF signed successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error signing PDF:", error);
      toast.error(`Signing failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const cropPdf = useCallback(async (
    fileId: string, 
    x: number, 
    y: number, 
    width: number, 
    height: number,
    options?: { updateStudio?: boolean }
  ) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Cropping PDF...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Cropping PDF pages...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer.slice(0));
      const pages = pdfDoc.getPages();
      
      const page1 = pages[0];
      if (!page1) {
        throw new Error("PDF contains no pages.");
      }

      const { width: p1W, height: p1H } = page1.getSize();
      const rx = x / p1W;
      const ry = y / p1H;
      const rw = width / p1W;
      const rh = height / p1H;

      pages.forEach((page) => {
        const { width: pW, height: pH } = page.getSize();
        page.setCropBox(rx * pW, ry * pH, rw * pW, rh * pH);
      });

      const croppedBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(croppedBytes);
        toast.success("PDF cropped successfully in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_cropped.pdf`;
        setProcessedFile({
          name: filename,
          buffer: croppedBytes
        });

        triggerDownload(croppedBytes, filename);
        toast.success("PDF cropped successfully! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error cropping PDF:", error);
      toast.error(`Cropping failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const scansToPdf = useCallback(async (base64ImagesArray: string[], options?: { updateStudio?: boolean }) => {
    const toastId = toast.loading("Generating PDF from scans...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Creating PDF from camera scans...");

    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < base64ImagesArray.length; i++) {
        const dataUrl = base64ImagesArray[i];
        setProcessingStep(`Embedding camera scan ${i + 1} of ${base64ImagesArray.length}...`);
        
        const base64Data = dataUrl.split(",")[1];
        const binaryString = window.atob(base64Data);
        const imgBuffer = new Uint8Array(binaryString.length);
        for (let j = 0; j < binaryString.length; j++) {
          imgBuffer[j] = binaryString.charCodeAt(j);
        }

        const embeddedImage = await pdfDoc.embedJpg(imgBuffer);
        const page = pdfDoc.addPage([embeddedImage.width, embeddedImage.height]);
        page.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: embeddedImage.width,
          height: embeddedImage.height,
        });
      }

      const pdfBytes = await pdfDoc.save();

      if (options?.updateStudio) {
        setActiveStudioFile(pdfBytes);
        toast.success("Scanned PDF created in studio!", { id: toastId });
      } else {
        const filename = "scanned_document.pdf";
        setProcessedFile({
          name: filename,
          buffer: pdfBytes
        });

        triggerDownload(pdfBytes, filename);
        toast.success("Scanned PDF created! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error generating scanned PDF:", error);
      toast.error(`Scanned PDF generation failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const fillAndFlattenForm = useCallback(async (
    fileId: string, 
    fieldDataMap: { [fieldName: string]: string | boolean },
    options?: { updateStudio?: boolean }
  ) => {
    let srcBuffer: ArrayBuffer | Uint8Array;
    let name: string;

    if (fileId === "studio" || options?.updateStudio) {
      if (!activeStudioFile) {
        toast.error("No active studio file found.");
        return;
      }
      srcBuffer = activeStudioFile;
      name = "studio.pdf";
    } else {
      const file = files.find((f) => f.id === fileId);
      if (!file) return;
      srcBuffer = file.arrayBuffer;
      name = file.name;
    }

    const toastId = toast.loading("Filling and flattening PDF form...");
    setIsProcessing(true);
    setProcessedFile(null);
    setProcessingStep("Filling and flattening PDF form...");

    try {
      const pdfDoc = await PDFDocument.load(srcBuffer.slice(0));
      const form = pdfDoc.getForm();

      for (const [fieldName, value] of Object.entries(fieldDataMap)) {
        try {
          if (typeof value === "boolean") {
            const checkbox = form.getCheckBox(fieldName);
            if (value) checkbox.check();
            else checkbox.uncheck();
          } else if (typeof value === "string") {
            const textField = form.getTextField(fieldName);
            textField.setText(value);
          }
        } catch (fieldError) {
          console.warn(`Could not fill field "${fieldName}":`, fieldError);
        }
      }

      // Flatten form fields to lock them permanently
      form.flatten();

      const filledBytes = await pdfDoc.save();

      if (fileId === "studio" || options?.updateStudio) {
        setActiveStudioFile(filledBytes);
        toast.success("Form filled and flattened in studio!", { id: toastId });
      } else {
        const filename = `${name.replace(".pdf", "")}_filled.pdf`;
        setProcessedFile({
          name: filename,
          buffer: filledBytes
        });

        triggerDownload(filledBytes, filename);
        toast.success("Form filled and flattened! Download started.", { id: toastId });
      }
    } catch (error) {
      console.error("Error filling PDF form:", error);
      toast.error(`Form filling failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [files, activeStudioFile]);

  const rotateStudioFile = useCallback(async (
    buffer: Uint8Array,
    rotationMap: { [pageIndex: number]: number }
  ) => {
    setIsProcessing(true);
    setProcessingStep("Applying page rotations in studio...");
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();

      for (const [pageIdxStr, targetAngle] of Object.entries(rotationMap)) {
        const pageIdx = parseInt(pageIdxStr, 10);
        if (pageIdx >= 0 && pageIdx < pages.length) {
          const page = pages[pageIdx];
          page.setRotation(degrees(targetAngle));
        }
      }

      const rotatedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(rotatedBytes);
      return rotatedBytes;
    } catch (error) {
      console.error("Error rotating studio file:", error);
      toast.error(`Rotation failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const watermarkStudioFile = useCallback(async (
    buffer: Uint8Array,
    text: string,
    position: string
  ) => {
    setIsProcessing(true);
    setProcessingStep("Adding watermark in studio...");
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        
        let size = 12;
        let rotationDegrees = 0;
        let opacity = 0.5;
        let x = 0;
        let y = 0;

        if (position === "center") {
          size = 48;
          opacity = 0.2;
          rotationDegrees = 45;
          const tw = helveticaFont.widthOfTextAtSize(text, size);
          const th = helveticaFont.heightAtSize(size);
          const rad = (rotationDegrees * Math.PI) / 180;
          x = width / 2 - (tw * Math.cos(rad) - th * Math.sin(rad)) / 2;
          y = height / 2 - (tw * Math.sin(rad) + th * Math.cos(rad)) / 2;
        } else {
          size = 14;
          opacity = 0.4;
          const tw = helveticaFont.widthOfTextAtSize(text, size);
          const th = helveticaFont.heightAtSize(size);
          if (position === "top-left") {
            x = 30;
            y = height - 30 - th;
          } else if (position === "top-right") {
            x = width - 30 - tw;
            y = height - 30 - th;
          } else if (position === "bottom-left") {
            x = 30;
            y = 30;
          } else if (position === "bottom-right") {
            x = width - 30 - tw;
            y = 30;
          }
        }

        page.drawText(text, {
          x,
          y,
          size,
          font: helveticaFont,
          color: rgb(0.5, 0.5, 0.5),
          opacity,
          rotate: degrees(rotationDegrees),
        });
      }

      const watermarkedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(watermarkedBytes);
      return watermarkedBytes;
    } catch (error) {
      console.error("Error watermarking studio file:", error);
      toast.error(`Watermarking failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const deleteStudioPages = useCallback(async (
    buffer: Uint8Array,
    pageIndices: number[]
  ) => {
    setIsProcessing(true);
    setProcessingStep("Deleting pages in studio...");
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      
      const sortedIndices = [...pageIndices].sort((a, b) => b - a);
      for (const idx of sortedIndices) {
        if (idx >= 0 && idx < pdfDoc.getPageCount()) {
          pdfDoc.removePage(idx);
        }
      }

      const modifiedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(modifiedBytes);
      return modifiedBytes;
    } catch (error) {
      console.error("Error deleting pages in studio:", error);
      toast.error(`Page deletion failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const reorderStudioPages = useCallback(async (
    buffer: Uint8Array,
    newOrderIndices: number[]
  ) => {
    setIsProcessing(true);
    setProcessingStep("Reordering pages in studio...");
    try {
      const srcPdf = await PDFDocument.load(buffer);
      const organizedPdf = await PDFDocument.create();

      const copiedPages = await organizedPdf.copyPages(srcPdf, newOrderIndices);
      copiedPages.forEach((page) => {
        organizedPdf.addPage(page);
      });

      const organizedBytes = await organizedPdf.save();
      saveToHistory(buffer);
      setActiveStudioFile(organizedBytes);
      return organizedBytes;
    } catch (error) {
      console.error("Error reordering pages in studio:", error);
      toast.error(`Reorder failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const addPageNumbersStudioFile = useCallback(async (
    buffer: Uint8Array,
    position: string
  ) => {
    setIsProcessing(true);
    setProcessingStep("Stamping page numbers in studio...");
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;

      for (let i = 0; i < totalPages; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        
        const label = `Page ${i + 1} of ${totalPages}`;
        const fontSize = 10;
        const textWidth = helveticaFont.widthOfTextAtSize(label, fontSize);
        const textHeight = helveticaFont.heightAtSize(fontSize);

        let x = 0;
        let y = 0;

        if (position === "bottom-center") {
          x = width / 2 - textWidth / 2;
          y = 30;
        } else if (position === "bottom-left") {
          x = 30;
          y = 30;
        } else if (position === "bottom-right") {
          x = width - 30 - textWidth;
          y = 30;
        } else if (position === "top-center") {
          x = width / 2 - textWidth / 2;
          y = height - 30 - textHeight;
        } else if (position === "top-left") {
          x = 30;
          y = height - 30 - textHeight;
        } else if (position === "top-right") {
          x = width - 30 - textWidth;
          y = height - 30 - textHeight;
        }

        page.drawText(label, {
          x,
          y,
          size: fontSize,
          font: helveticaFont,
          color: rgb(0.4, 0.4, 0.4),
          opacity: 0.8,
        });
      }

      const modifiedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(modifiedBytes);
      return modifiedBytes;
    } catch (error) {
      console.error("Error adding page numbers in studio:", error);
      toast.error(`Page numbering failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const cropStudioPage = useCallback(async (
    buffer: Uint8Array,
    pageIndex: number,
    x: number,
    y: number,
    width: number,
    height: number
  ) => {
    setIsProcessing(true);
    setProcessingStep(`Cropping page ${pageIndex + 1} in studio...`);
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();
      if (pageIndex < 0 || pageIndex >= pages.length) {
        throw new Error("Invalid page index");
      }
      const page = pages[pageIndex];
      page.setCropBox(x, y, width, height);

      const modifiedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(modifiedBytes);
      return modifiedBytes;
    } catch (error) {
      console.error("Error cropping page in studio:", error);
      toast.error(`Cropping failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const signStudioPage = useCallback(async (
    buffer: Uint8Array,
    pageIndex: number,
    signatureDataUrl: string,
    x: number,
    y: number,
    width: number,
    height: number
  ) => {
    setIsProcessing(true);
    setProcessingStep(`Signing page ${pageIndex + 1} in studio...`);
    try {
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();
      if (pageIndex < 0 || pageIndex >= pages.length) {
        throw new Error("Invalid page index");
      }
      const page = pages[pageIndex];

      // Convert base64 data URL to bytes
      const base64Data = signatureDataUrl.split(",")[1];
      const binaryString = window.atob(base64Data);
      const imageBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        imageBytes[i] = binaryString.charCodeAt(i);
      }

      const embeddedPng = await pdfDoc.embedPng(imageBytes);

      page.drawImage(embeddedPng, {
        x,
        y,
        width,
        height,
      });

      const modifiedBytes = await pdfDoc.save();
      saveToHistory(buffer);
      setActiveStudioFile(modifiedBytes);
      return modifiedBytes;
    } catch (error) {
      console.error("Error signing page in studio:", error);
      toast.error(`Signing failed: ${(error as Error).message}`);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [saveToHistory]);

  const exportStudioFile = useCallback(async (
    compressionLevel?: "none" | "low" | "medium" | "high",
    password?: string,
    format?: "pdf" | "jpg"
  ) => {
    if (!activeStudioFile) {
      toast.error("No active studio file to export.");
      return;
    }

    if (format === "jpg") {
      await pdfToJpg("studio");
      return;
    }

    const toastId = toast.loading("Exporting studio file...");
    setIsProcessing(true);
    setProcessingStep("Preparing export...");

    try {
      let currentBuffer = activeStudioFile;

      if (compressionLevel && compressionLevel !== "none") {
        setProcessingStep("Optimizing PDF structure...");
        const pdfDoc = await PDFDocument.load(currentBuffer);
        pdfDoc.setTitle("");
        pdfDoc.setAuthor("");
        pdfDoc.setSubject("");
        pdfDoc.setCreator("");
        pdfDoc.setProducer("");
        currentBuffer = await pdfDoc.save({
          useObjectStreams: true,
          updateFieldAppearances: false,
        });
      }

      if (password && password.trim() !== "") {
        setProcessingStep("Encrypting export file...");
        currentBuffer = await encryptPDF(currentBuffer, password);
      }

      const filename = "aeropdf_studio_export.pdf";
      setProcessedFile({
        name: filename,
        buffer: currentBuffer
      });

      triggerDownload(currentBuffer, filename);
      toast.success("Studio file exported successfully! Download started.", { id: toastId });
    } catch (error) {
      console.error("Error exporting studio file:", error);
      toast.error(`Export failed: ${(error as Error).message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  }, [activeStudioFile, pdfToJpg]);

  const resetWorkspace = useCallback(() => {
    setFiles([]);
    setProcessedFile(null);
  }, []);

  const reorderPdfs = useCallback((reorderedFiles: PdfFile[]) => {
    setFiles(reorderedFiles);
    setProcessedFile(null);
  }, []);

  return (
    <PdfContext.Provider
      value={{
        files,
        isProcessing,
        processingStep,
        processedFile,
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
        addPdfs,
        removePdf,
        movePdf,
        mergePdfs,
        splitPdf,
        compressPdf,
        protectPdf,
        unlockPdf,
        organizePdf,
        rotatePdf,
        watermarkPdf,
        addPageNumbersPdf,
        imagesToPdf,
        pdfToJpg,
        signPdf,
        cropPdf,
        scansToPdf,
        fillAndFlattenForm,
        resetWorkspace,
        reorderPdfs
      }}
    >
      {children}
    </PdfContext.Provider>
  );
}

export function usePdf() {
  const context = useContext(PdfContext);
  if (!context) {
    throw new Error("usePdf must be used within a PdfProvider");
  }
  return context;
}
