"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { Reorder } from "framer-motion";
import {
  Layers,
  CheckCircle,
  Download,
  Trash2,
  Plus,
  GripVertical
} from "lucide-react";
import { PdfFile } from "../context/PdfContext";
import { useDropzone } from "react-dropzone";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

function PageThumbnail({ file }: { file: PdfFile }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderTask: any;
    let isMounted = true;

    const renderPdf = async () => {
      try {
        setIsLoading(true);
        // STRICT FIX: Wrap sliced buffer in Uint8Array
        const data = new Uint8Array(file.arrayBuffer.slice(0)); 
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        
        if (!isMounted) return;
        const page = await pdf.getPage(1);
        
        // Scale down for thumbnail to save memory
        const viewport = page.getViewport({ scale: 0.5 }); 
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        renderTask = page.render({ canvasContext: context, viewport, canvas });
        await renderTask.promise;
        
        if (isMounted) setIsLoading(false);
      } catch (error: unknown) {
        const errName = error && typeof error === "object" && "name" in error ? (error as { name?: string }).name : "";
        if (errName !== "RenderingCancelledException" && isMounted) {
          console.error("Thumbnail render error:", error);
          setIsLoading(false);
        }
      }
    };

    renderPdf();

    return () => {
      isMounted = false;
      if (renderTask) renderTask.cancel();
    };
  }, [file]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-white/5 rounded overflow-hidden">
      {isLoading && <span className="absolute animate-pulse text-white/50 text-xs">Loading...</span>}
      <canvas ref={canvasRef} className={`max-w-full max-h-full object-contain ${isLoading ? 'opacity-0' : 'opacity-100 transition-opacity duration-300'}`} />
    </div>
  );
}

interface MergeWorkspaceProps {
  files: PdfFile[];
  isProcessing: boolean;
  processingStep: string;
  processedFile: { name: string; buffer: Uint8Array } | null;
  addPdfs: (rawFiles: File[]) => Promise<void>;
  removePdf: (id: string) => void;
  reorderPdfs: (newFiles: PdfFile[]) => void;
  mergePdfs: () => Promise<void>;
  resetWorkspace: () => void;
}

export default function MergeWorkspace({
  files,
  isProcessing,
  processingStep,
  processedFile,
  addPdfs,
  removePdf,
  reorderPdfs,
  mergePdfs,
  resetWorkspace
}: MergeWorkspaceProps) {
  const [prevFiles, setPrevFiles] = useState<PdfFile[]>(files);
  const [activeFiles, setActiveFiles] = useState<PdfFile[]>(files);

  if (files !== prevFiles) {
    setPrevFiles(files);
    setActiveFiles(files);
  }

  const handleReorder = (newOrder: PdfFile[]) => {
    setActiveFiles(newOrder);
    reorderPdfs(newOrder);
  };

  // Dropzone for inline '+ Add more files' card
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (isProcessing) return;
      if (acceptedFiles && acceptedFiles.length > 0) {
        addPdfs(acceptedFiles);
      }
    },
    [addPdfs, isProcessing]
  );

  const {
    getRootProps: getAddMoreProps,
    getInputProps: getAddMoreInputProps,
    isDragActive: isAddMoreDragActive
  } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: true,
    disabled: isProcessing
  });

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
        <h3 className="font-semibold text-base text-white">
          Workspace Document List
        </h3>
        <span className="text-xs text-zinc-400">
          Drag and drop files to reorder before merging
        </span>
      </div>

      {/* Framer Motion Reorderable list of PDF File Cards */}
      <Reorder.Group
        axis="y"
        values={activeFiles}
        onReorder={handleReorder}
        className="flex flex-col gap-4"
      >
        {activeFiles.map((file, index) => (
          <Reorder.Item
            key={file.id}
            value={file}
            id={file.id}
            dragListener={!isProcessing}
            whileDrag={{
              scale: 1.02,
              boxShadow: "0 10px 25px -5px rgba(0, 122, 255, 0.2)",
              borderColor: "rgba(0, 122, 255, 0.4)",
              backgroundColor: "rgba(20, 20, 25, 0.95)"
            }}
            whileHover={{ scale: isProcessing ? 1 : 1.01 }}
            className={`relative flex items-center justify-between gap-4 p-4 rounded-2xl border border-white/[0.08] bg-zinc-900/10 backdrop-blur-sm shadow-lg hover:border-white/15 transition-all select-none cursor-grab active:cursor-grabbing ${
              isProcessing ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            <div className="flex items-center gap-4 w-full sm:w-auto overflow-hidden">
              {/* Drag Handle */}
              <div className={`text-zinc-500 ${isProcessing ? "opacity-30" : "hover:text-zinc-350"}`}>
                <GripVertical className="h-5 w-5" />
              </div>

              {/* Page Thumbnail */}
              <div className="w-16 h-20 flex-shrink-0">
                <PageThumbnail file={file} />
              </div>

              {/* File Details */}
              <div className="text-left space-y-1 truncate max-w-[200px] sm:max-w-[400px]">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold tracking-wider text-[#007AFF] uppercase bg-[#007AFF]/10 px-2 py-0.5 rounded border border-[#007AFF]/20">
                    File {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] font-medium text-zinc-500">
                    Position: {index + 1}
                  </span>
                </div>
                <h4 className="font-semibold text-sm text-white truncate" title={file.name}>
                  {file.name}
                </h4>
                <p className="text-xs text-zinc-400">
                  {file.size} • {file.pages} {file.pages === 1 ? 'page' : 'pages'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end sm:justify-start">
              <button
                onClick={() => !isProcessing && removePdf(file.id)}
                disabled={isProcessing}
                className="text-zinc-500 hover:text-red-400 p-2 rounded-xl hover:bg-red-500/10 border border-transparent hover:border-red-500/20 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-500 transition-all duration-200"
                title="Remove file"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>

      {/* Inline '+ Add more files' card as a row */}
      {!processedFile && (
        <div
          {...getAddMoreProps()}
          className={`rounded-2xl border-2 border-dashed p-4 flex items-center justify-center gap-3 cursor-pointer transition-all duration-200 min-h-[72px] ${
            isProcessing ? "opacity-30 cursor-not-allowed border-white/5" :
            isAddMoreDragActive
              ? "border-[#007AFF] bg-[#007AFF]/5 text-white"
              : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01] text-zinc-400 hover:text-white"
          }`}
        >
          <input {...getAddMoreInputProps()} />
          <div className="h-8 w-8 rounded-full bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center">
            <Plus className="h-4 w-4" />
          </div>
          <div className="text-left">
            <span className="text-xs font-semibold block">Add more files</span>
            <span className="text-[10px] text-zinc-500">Drag & drop or click here to add more documents</span>
          </div>
        </div>
      )}

      {/* Summary Action Toolbar */}
      {!processedFile && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-[#ffffff15]">
          <div className="text-sm text-zinc-400 text-left w-full sm:w-auto font-medium">
            Total files: <span className="text-white font-semibold">{files.length}</span> • 
            Total pages: <span className="text-white font-semibold">
              {files.reduce((acc, f) => acc + f.pages, 0)}
            </span>
            {isProcessing && (
              <span className="block sm:inline sm:ml-4 text-xs font-mono text-[#00C6FF] animate-pulse">
                • {processingStep}
              </span>
            )}
          </div>
          <div className="flex gap-3 w-full sm:w-auto justify-end">
            {files.length >= 2 ? (
              isProcessing ? (
                <button
                  disabled
                  className="px-6 py-2.5 rounded-xl bg-[#007AFF]/50 text-white/70 font-semibold text-sm cursor-not-allowed flex items-center gap-2"
                >
                  <div className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
                  Merging...
                </button>
              ) : (
                <button
                  onClick={mergePdfs}
                  className="px-6 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
                >
                  <Layers className="h-4 w-4" />
                  Merge & Download
                </button>
              )
            ) : (
              <div className="text-xs text-zinc-500 flex items-center bg-zinc-900/30 px-3 py-2 rounded-lg border border-[#ffffff10]">
                Upload at least 2 files to merge
              </div>
            )}
            <button
              onClick={resetWorkspace}
              disabled={isProcessing}
              className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white disabled:opacity-30 disabled:hover:bg-zinc-900/40 disabled:hover:text-white transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>
      )}

      {/* Operation Completed Panel */}
      {processedFile && (
        <div className="mt-8 p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col sm:flex-row items-center sm:justify-between gap-6 animate-fade-in">
          <div className="flex items-center gap-4 text-left">
            <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="font-medium text-white text-sm">Merge Completed!</h4>
              <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-xs sm:max-w-md font-mono">
                {processedFile.name} (Combined PDF document)
              </p>
            </div>
          </div>
          <div className="flex gap-3 w-full sm:w-auto justify-end">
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
              Download Merged PDF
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
