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
  Grid,
  Cpu,
  Trash2,
  Move
} from "lucide-react";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface ThumbnailProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  pageNum: number;
}

function PageThumbnail({ pdfDoc, pageNum }: ThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  useEffect(() => {
    let active = true;

    const render = async () => {
      if (!pdfDoc) return;
      
      try {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.35 });
        
        if (!active) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Cancel previous rendering if any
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
          console.error("Error rendering page thumbnail:", err);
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
    <canvas 
      ref={canvasRef} 
      className="w-full h-32 object-contain bg-[#121214] rounded-lg shadow-inner border border-white/[0.03]"
    />
  );
}

export default function OrganizeWorkspace() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    organizePdf,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<number[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  // Initialize page order array [0, 1, 2, ...] when file is loaded
  useEffect(() => {
    // Defer state updates to avoid synchronous setState inside useEffect body
    const timer = setTimeout(() => {
      if (!activeFile) {
        setPages([]);
        setPdfDoc(null);
        return;
      }

      setIsLoadingPdf(true);
      setPages(Array.from({ length: activeFile.pages }, (_, i) => i));
      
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

  // Dropzone restricted to single file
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

  // Reordering handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newPages = [...pages];
    const [moved] = newPages.splice(draggedIndex, 1);
    newPages.splice(index, 0, moved);
    setPages(newPages);
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const deletePage = (indexToDelete: number) => {
    setPages((prev) => prev.filter((_, idx) => idx !== indexToDelete));
  };

  const handleOrganizeExecute = () => {
    if (pages.length === 0) {
      alert("You cannot generate an empty PDF document. Please keep at least one page.");
      return;
    }
    organizePdf(activeFile.id, pages);
  };

  return (
    <div className="w-full">
      {/* 1. File Upload Dropzone */}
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
            <Upload className="h-6 w-6 text-zinc-405 transition-colors" />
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

      {/* 2. Loading / Processing Panel */}
      {(isProcessing || isLoadingPdf) && (
        <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-[#007AFF]/20 border-t-[#007AFF] animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-[#007AFF]" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            {isLoadingPdf ? "Loading pages for rendering..." : "Reordering pages..."}
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {isLoadingPdf ? "Parsing byte structures..." : processingStep}
          </p>
        </div>
      )}

      {/* 3. Workspace Panel (when file is loaded) */}
      {activeFile && !isProcessing && !isLoadingPdf && (
        <div className="space-y-6 animate-fade-in text-left">
          {/* File Metadata Info */}
          <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#007AFF]/10 border border-[#007AFF]/20 flex items-center justify-center">
                <Grid className="h-6 w-6 text-[#007AFF]" />
              </div>
              <div className="truncate max-w-[200px] sm:max-w-[300px]">
                <h3 className="font-semibold text-white truncate">
                  {activeFile.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {activeFile.size} • {activeFile.pages} original pages
                </p>
              </div>
            </div>
            <button
              onClick={resetWorkspace}
              className="text-xs text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] transition-colors"
            >
              Clear File
            </button>
          </div>

          {!processedFile ? (
            /* Page Organizer Grid */
            <div className="space-y-8">
              <div className="flex justify-between items-center bg-zinc-950/20 px-4 py-2.5 rounded-xl border border-white/[0.04]">
                <div className="text-xs font-semibold text-zinc-400">
                  EXPORT PAGES: <span className="text-white font-mono">{pages.length}</span>
                </div>
                <div className="text-[10px] text-zinc-500 flex items-center gap-1 font-medium">
                  <Move className="h-3 w-3" /> Drag cards to reorder
                </div>
              </div>

              {pages.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-950/40 border border-[#ffffff08] text-center text-zinc-500 text-xs leading-normal">
                  All pages have been deleted. Click &quot;Clear File&quot; above to load another PDF.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {pages.map((originalIndex, index) => (
                    <div
                      key={`${originalIndex}-${index}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      onDragEnd={handleDragEnd}
                      className={`group relative rounded-2xl border bg-zinc-900/20 p-3 hover:bg-zinc-900/40 hover:border-[#ffffff30] flex flex-col justify-between gap-3 cursor-grab active:cursor-grabbing transition-all duration-200 select-none ${
                        draggedIndex === index
                          ? "opacity-30 border-[#007AFF] scale-95"
                          : "border-white/[0.08]"
                      }`}
                    >
                      <PageThumbnail pdfDoc={pdfDoc} pageNum={originalIndex + 1} />
                      
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] font-mono text-zinc-500">
                          Orig Page {originalIndex + 1}
                        </span>
                        <span className="text-xs font-bold text-white bg-zinc-900 border border-white/[0.08] h-5 w-5 rounded-full flex items-center justify-center font-mono">
                          {index + 1}
                        </span>
                      </div>

                      {/* Delete Page Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePage(index);
                        }}
                        type="button"
                        className="absolute top-2 right-2 h-7 w-7 rounded-lg bg-zinc-950/80 hover:bg-red-500/25 border border-white/[0.08] hover:border-red-500/40 flex items-center justify-center text-zinc-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all shadow-md"
                        title="Delete page"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* CTA Execute Button */}
              <button
                onClick={handleOrganizeExecute}
                disabled={pages.length === 0}
                className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
              >
                <Grid className="h-4 w-4" />
                Organize & Download
              </button>
            </div>
          ) : (
            /* Complete / Download Panel */
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-white text-sm">Organization Complete!</h4>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  Your PDF pages have been reordered and exported successfully.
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
                  Download Organized PDF
                </button>
                <button
                  onClick={resetWorkspace}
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
