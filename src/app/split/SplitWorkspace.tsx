"use client";

import { useEffect, useState, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import {
  Scissors,
  CheckCircle,
  Download,
  Check
} from "lucide-react";
import { toast } from "sonner";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface PageThumbnailProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  pageNum: number;
}

function PageThumbnail({ pdfDoc, pageNum }: PageThumbnailProps) {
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

interface SplitWorkspaceProps {
  activeFile: { id: string; name: string; size: string; pages: number; arrayBuffer: ArrayBuffer };
  splitPdf: (fileId: string, pageIndices: number[]) => Promise<void>;
  resetWorkspace: () => void;
  processedFile: { name: string; buffer: Uint8Array } | null;
}

export default function SplitWorkspace({ activeFile, splitPdf, resetWorkspace, processedFile }: SplitWorkspaceProps) {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [selectedPages, setSelectedPages] = useState<number[]>(() =>
    Array.from({ length: activeFile.pages }, (_, i) => i)
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!activeFile) {
        setPdfDoc(null);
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

  const togglePageSelection = (idx: number) => {
    setSelectedPages((prev) =>
      prev.includes(idx) ? prev.filter((p) => p !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleSplitExecute = () => {
    if (selectedPages.length === 0) {
      toast.error("Please select at least one page to extract.");
      return;
    }
    splitPdf(activeFile.id, selectedPages);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* File Metadata Info */}
      <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15] text-left">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
            <Scissors className="h-6 w-6 text-violet-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white truncate max-w-[200px] sm:max-w-[300px]">
              {activeFile.name}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {activeFile.size} • {activeFile.pages} {activeFile.pages === 1 ? 'page' : 'pages'}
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

      {isLoadingPdf && (
        <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff08] rounded-2xl">
          <div className="h-10 w-10 rounded-full border-2 border-violet-500/20 border-t-violet-500 animate-spin mb-4"></div>
          <span className="text-xs text-zinc-400 font-medium">Loading page thumbnails...</span>
        </div>
      )}

      {!isLoadingPdf && !processedFile && (
        /* Form Input & CTA Options */
        <div className="space-y-6 text-left">
          <div className="flex justify-between items-center bg-zinc-950/20 px-4 py-2.5 rounded-xl border border-white/[0.04]">
            <div className="text-xs font-semibold text-zinc-400">
              Selected Pages: <span className="text-white font-mono">{selectedPages.length}</span> / {activeFile.pages}
            </div>
            <div className="text-[10px] text-zinc-500 flex items-center gap-1 font-medium">
              Click thumbnails to select
            </div>
          </div>

          {/* Grid of Page Thumbnails */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-h-[360px] overflow-y-auto pr-1">
            {Array.from({ length: activeFile.pages }, (_, idx) => {
              const isSelected = selectedPages.includes(idx);
              return (
                <div
                  key={idx}
                  onClick={() => togglePageSelection(idx)}
                  className={`group relative rounded-2xl border bg-zinc-900/20 p-3 hover:bg-zinc-900/40 hover:border-[#ffffff30] flex flex-col justify-between gap-3 cursor-pointer transition-all duration-200 select-none ${
                    isSelected
                      ? "border-[#007AFF] ring-2 ring-[#007AFF]/20 scale-[1.02]"
                      : "border-white/[0.08]"
                  }`}
                >
                  <PageThumbnail pdfDoc={pdfDoc} pageNum={idx + 1} />
                  
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] font-mono text-zinc-500">
                      Page {idx + 1}
                    </span>
                    
                    {/* Checkmark Badge */}
                    <div
                      className={`h-5 w-5 rounded-full flex items-center justify-center border transition-all ${
                        isSelected
                          ? "bg-[#007AFF] border-[#007AFF] text-white"
                          : "bg-zinc-950 border-white/[0.08] text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Split Exec Button */}
          <button
            onClick={handleSplitExecute}
            disabled={selectedPages.length === 0}
            className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
          >
            <Scissors className="h-4 w-4" />
            {selectedPages.length === 0
              ? "Select Pages to Extract"
              : selectedPages.length === 1
              ? `Extract Page ${selectedPages[0] + 1} & Download`
              : `Extract ${selectedPages.length} Pages & Download`}
          </button>
        </div>
      )}

      {processedFile && (
        /* Download Complete Panel */
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h4 className="font-medium text-white text-sm">Pages Extracted!</h4>
            <p className="text-xs text-zinc-400 mt-1 truncate max-w-xs font-mono">
              {processedFile.name}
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
              Download PDF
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
  );
}
