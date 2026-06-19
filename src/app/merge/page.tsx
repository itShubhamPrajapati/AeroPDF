"use client";

import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import Link from "next/link";
import {
  FileText,
  Shield,
  Zap,
  Upload,
  CheckCircle,
  Download,
  FileUp,
  Lock,
  Cpu,
  Layers,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowLeft,
  Sparkles
} from "lucide-react";

export default function MergePage() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    removePdf,
    movePdf,
    mergePdfs,
    resetWorkspace
  } = usePdf();

  // Reset workspace when mounting/unmounting to ensure clean transitions
  useEffect(() => {
    resetWorkspace();
    return () => resetWorkspace();
  }, [resetWorkspace]);

  // Dropzone for initial/main upload
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles && acceptedFiles.length > 0) {
        addPdfs(acceptedFiles);
      }
    },
    [addPdfs]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: true,
  });

  // Dropzone for inline '+ Add more files' card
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
  });

  return (
    <div className="flex-1 flex flex-col justify-between bg-[#09090b] text-[#f4f4f5] overflow-x-hidden animate-fade-in">
      {/* Glassmorphism Header */}
      <header className="border-b border-[#ffffff20] bg-[#09090b]/50 backdrop-blur-xl sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#007AFF] to-[#00C6FF] flex items-center justify-center shadow-lg shadow-[#007AFF]/25 group-hover:scale-105 transition-transform">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                AeroPDF
              </span>
              <span className="text-[10px] font-semibold text-[#007AFF] tracking-wider uppercase bg-[#007AFF]/10 px-2 py-0.5 rounded border border-[#007AFF]/20">
                Workspace
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Secure Client Sandbox
            </div>
            <Link
              href="/"
              className="text-xs text-[#007AFF] hover:underline font-medium flex items-center gap-1"
            >
              <ArrowLeft className="h-3 w-3" /> Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20 w-full flex-1 flex flex-col justify-start">
        
        {/* Back Link */}
        <div className="text-left mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>

        {/* Minimal Tool Header */}
        <section className="text-center space-y-4 max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/40 border border-[#ffffff10] text-xs text-zinc-300 backdrop-blur-sm">
            <Layers className="h-3 w-3 text-[#007AFF]" />
            <span>Combine multiple files into a single document</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent">
            Merge PDF Files
          </h1>
          <p className="text-zinc-400 text-sm max-w-lg mx-auto leading-relaxed">
            Drag and drop your files in order, adjust positions, and combine them into a single PDF instantly in your browser memory.
          </p>
        </section>

        {/* Workspace Card with Pure CSS Glassmorphism */}
        <section className="max-w-4xl mx-auto w-full mb-12">
          <div className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 sm:p-8 shadow-2xl transition-all duration-300 hover:border-[#ffffff30] hover:shadow-[#007AFF]/5">
            {/* Ambient Electric Blue Glow */}
            <div className="absolute -inset-px bg-gradient-to-r from-[#007AFF]/15 to-indigo-500/5 rounded-3xl -z-10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            {/* 1. Large Drag & Drop Zone (if workspace is empty) */}
            {files.length === 0 && !isProcessing && (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${
                  isDragActive
                    ? "border-[#007AFF] bg-[#007AFF]/5"
                    : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01]"
                }`}
              >
                <input {...getInputProps()} />
                <div className="h-14 w-14 rounded-2xl bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center mb-6 group-hover:scale-105 transition-transform duration-200 shadow-inner">
                  <Upload className="h-6 w-6 text-zinc-400 group-hover:text-[#007AFF] transition-colors" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  Drag and drop your PDF files here
                </h3>
                <p className="text-zinc-400 text-xs mb-6 max-w-xs leading-normal">
                  Or click to select documents from your computer. You can upload multiple PDFs at once.
                </p>
                
                {/* Electric Blue CTA Button */}
                <button
                  type="button"
                  className="px-5 py-2.5 rounded-xl bg-[#007AFF] text-white font-medium text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
                >
                  <FileUp className="h-4 w-4" />
                  Select PDF Files
                </button>
              </div>
            )}

            {/* 2. Loading / Processing Panel */}
            {isProcessing && (
              <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="h-14 w-14 rounded-full border-2 border-[#007AFF]/20 border-t-[#007AFF] animate-spin"></div>
                  <Cpu className="absolute h-5 w-5 text-[#007AFF]" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
                  Processing PDF layers...
                </h3>
                <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
                  {processingStep}
                </p>
              </div>
            )}

            {/* 3. Workspace View (when files are loaded) */}
            {files.length > 0 && !isProcessing && (
              <div className="space-y-8 animate-fade-in">
                <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
                  <h3 className="font-semibold text-base text-white">
                    Workspace Document Grid
                  </h3>
                  <span className="text-xs text-zinc-400">
                    Arrange files in order before merging
                  </span>
                </div>

                {/* CSS Grid of PDF File Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {files.map((file, index) => (
                    <div 
                      key={file.id}
                      className="relative rounded-2xl border border-[#ffffff15] bg-zinc-900/10 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[160px] shadow-lg group hover:border-[#ffffff25] transition-all duration-300"
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-[#ffffff10]">
                        <span className="text-[10px] font-bold tracking-wider text-[#007AFF] uppercase bg-[#007AFF]/10 px-2 py-0.5 rounded border border-[#007AFF]/20">
                          File {String(index + 1).padStart(2, '0')}
                        </span>
                        <button
                          onClick={() => removePdf(file.id)}
                          className="text-zinc-500 hover:text-red-400 p-1 rounded hover:bg-white/5 transition-colors"
                          title="Remove file"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Card Content */}
                      <div className="py-4 text-left">
                        <h4 className="font-semibold text-sm text-white truncate mb-1" title={file.name}>
                          {file.name}
                        </h4>
                        <p className="text-xs text-zinc-400">
                          {file.size} • {file.pages} {file.pages === 1 ? 'page' : 'pages'}
                        </p>
                      </div>

                      {/* Card Controls */}
                      <div className="flex items-center justify-between pt-3 border-t border-[#ffffff10]">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => movePdf(index, "left")}
                            disabled={index === 0}
                            className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all"
                            title="Move left"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => movePdf(index, "right")}
                            disabled={index === files.length - 1}
                            className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all"
                            title="Move right"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                        <span className="text-[10px] font-medium text-zinc-500">
                          Position: {index + 1}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Inline '+ Add more files' card */}
                  <div
                    {...getAddMoreProps()}
                    className={`rounded-2xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 min-h-[160px] ${
                      isAddMoreDragActive
                        ? "border-[#007AFF] bg-[#007AFF]/5 text-white"
                        : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <input {...getAddMoreInputProps()} />
                    <div className="h-10 w-10 rounded-full bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center mb-3">
                      <Plus className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold">Add more files</span>
                    <span className="text-[10px] text-zinc-500 mt-1">Drag & drop or click</span>
                  </div>
                </div>

                {/* Summary Action Toolbar */}
                {!processedFile && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-[#ffffff15]">
                    <div className="text-sm text-zinc-400 text-left w-full sm:w-auto font-medium">
                      Total files: <span className="text-white font-semibold">{files.length}</span> • 
                      Total pages: <span className="text-white font-semibold">
                        {files.reduce((acc, f) => acc + f.pages, 0)}
                      </span>
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto justify-end">
                      {files.length >= 2 ? (
                        <button
                          onClick={mergePdfs}
                          className="px-6 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
                        >
                          <Layers className="h-4 w-4" />
                          Merge & Download
                        </button>
                      ) : (
                        <div className="text-xs text-zinc-500 flex items-center bg-zinc-900/30 px-3 py-2 rounded-lg border border-[#ffffff10]">
                          Upload at least 2 files to merge
                        </div>
                      )}
                      <button
                        onClick={resetWorkspace}
                        className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white transition-colors"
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
            )}
          </div>
        </section>

        {/* Informative Security Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto w-full">
          <div className="p-6 rounded-2xl border border-[#ffffff15] bg-zinc-900/10 backdrop-blur-sm relative overflow-hidden group hover:border-[#ffffff25] transition-all">
            <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-[#ffffff15] flex items-center justify-center mb-4 text-[#007AFF] group-hover:scale-105 transition-transform shadow-inner">
              <Shield className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2 text-left">Absolute Local Privacy</h3>
            <p className="text-zinc-400 text-xs leading-relaxed text-left font-medium">
              No files are sent to servers. Document reading, page splitting, merging and formatting runs entirely inside your browser memory context.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[#ffffff15] bg-zinc-900/10 backdrop-blur-sm relative overflow-hidden group hover:border-[#ffffff25] transition-all">
            <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-[#ffffff15] flex items-center justify-center mb-4 text-[#00C6FF] group-hover:scale-105 transition-transform shadow-inner">
              <Zap className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2 text-left">Hardware-Accelerated</h3>
            <p className="text-zinc-400 text-xs leading-relaxed text-left font-medium">
              Leveraging optimized WebAssembly engines compiled from Rust & C, AeroPDF splits and compresses documents at maximum speed.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[#ffffff15] bg-zinc-900/10 backdrop-blur-sm relative overflow-hidden group hover:border-[#ffffff25] transition-all">
            <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-[#ffffff15] flex items-center justify-center mb-4 text-violet-400 group-hover:scale-105 transition-transform shadow-inner">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-white mb-2 text-left">Clean User Experience</h3>
            <p className="text-zinc-400 text-xs leading-relaxed text-left font-medium">
              No clutter, ads, or signup paywalls. Just a fast, responsive dark-themed workspace built for streamlined document editing.
            </p>
          </div>
        </section>

      </main>

      {/* Glassmorphism Footer */}
      <footer className="border-t border-[#ffffff15] bg-[#09090b] py-8 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="font-semibold text-zinc-400">AeroPDF Workspace</span> • Built for local client-side processing.
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3 text-emerald-500" /> Secure Sandbox Verified
            </span>
            <span>No Cloud Database Connections</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
