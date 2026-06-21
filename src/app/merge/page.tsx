"use client";

import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FileText,
  Shield,
  Zap,
  Upload,
  FileUp,
  Lock,
  ChevronLeft,
  ArrowLeft,
  Sparkles,
  Layers
} from "lucide-react";

const MergeWorkspace = dynamic(() => import("./MergeWorkspace"), {
  ssr: false,
});

export default function MergePage() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    removePdf,
    reorderPdfs,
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
            {/* Animated Ambient Blue Glow */}
            <div className="absolute -inset-px bg-gradient-to-r from-[#007AFF]/15 to-indigo-500/5 rounded-3xl -z-10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500 animate-pulse-glow"></div>
            
            {/* 1. Large Drag & Drop Zone (if workspace is empty) */}
            {files.length === 0 && (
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

            {/* 2. Workspace View (when files are loaded) */}
            {files.length > 0 && (
              <MergeWorkspace
                files={files}
                isProcessing={isProcessing}
                processingStep={processingStep}
                processedFile={processedFile}
                addPdfs={addPdfs}
                removePdf={removePdf}
                reorderPdfs={reorderPdfs}
                mergePdfs={mergePdfs}
                resetWorkspace={resetWorkspace}
              />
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
