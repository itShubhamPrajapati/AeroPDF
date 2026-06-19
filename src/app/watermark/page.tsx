"use client";

import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import Link from "next/link";
import {
  FileText,
  Type,
  Upload,
  CheckCircle,
  Download,
  FileUp,
  Cpu,
  ChevronLeft,
  ArrowLeft
} from "lucide-react";

interface WatermarkWorkspaceProps {
  activeFile: { 
    id: string; 
    name: string; 
    size: string; 
    pages: number; 
    arrayBuffer: ArrayBuffer;
  };
  watermarkPdf: (fileId: string, text: string, position: string) => Promise<void>;
  resetWorkspace: () => void;
  processedFile: { 
    name: string; 
    buffer: Uint8Array; 
  } | null;
}

function WatermarkWorkspace({ activeFile, watermarkPdf, resetWorkspace, processedFile }: WatermarkWorkspaceProps) {
  const [text, setText] = useState("");
  const [position, setPosition] = useState("center");

  const handleWatermarkExecute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    watermarkPdf(activeFile.id, text, position);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* File Metadata Info */}
      <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <Type className="h-6 w-6 text-cyan-400" />
          </div>
          <div className="truncate max-w-[200px] sm:max-w-[300px]">
            <h3 className="font-semibold text-white truncate">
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

      {!processedFile ? (
        /* Configuration Form */
        <form onSubmit={handleWatermarkExecute} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="watermark-text" className="block text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              Watermark Text
            </label>
            <input
              id="watermark-text"
              type="text"
              placeholder="e.g. DRAFT, CONFIDENTIAL, DO NOT COPY"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-zinc-950/40 border border-[#ffffff15] rounded-xl px-4 py-3.5 text-white text-sm focus:outline-none focus:border-[#007AFF] focus:ring-1 focus:ring-[#007AFF] transition-all"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="watermark-position" className="block text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              Watermark Placement
            </label>
            <select
              id="watermark-position"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full bg-zinc-950/80 border border-[#ffffff15] rounded-xl px-4 py-3.5 text-white text-sm focus:outline-none focus:border-[#007AFF] focus:ring-1 focus:ring-[#007AFF] transition-all"
            >
              <option value="center">Center Diagonal (Recommended)</option>
              <option value="top-left">Top Left</option>
              <option value="top-right">Top Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-right">Bottom Right</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={!text.trim()}
            className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
          >
            <Type className="h-4 w-4" />
            Add Watermark & Download
          </button>
        </form>
      ) : (
        /* Complete Panel */
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-white text-sm">Watermark Added Successfully!</h4>
            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
              Your watermarked PDF document is ready to download.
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

export default function WatermarkPage() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    watermarkPdf,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;

  useEffect(() => {
    resetWorkspace();
    return () => resetWorkspace();
  }, [resetWorkspace]);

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
    <div className="flex-1 flex flex-col justify-between bg-[#09090b] text-[#f4f4f5] overflow-x-hidden animate-fade-in">
      {/* Header */}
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

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20 w-full flex-1 flex flex-col justify-start">
        <div className="text-left mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </div>

        <section className="text-center space-y-4 max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/40 border border-[#ffffff10] text-xs text-zinc-300 backdrop-blur-sm">
            <Type className="h-3 w-3 text-cyan-400" />
            <span>Stamps text overlays securely in your browser</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent">
            Watermark PDF Document
          </h1>
          <p className="text-zinc-400 text-sm max-w-lg mx-auto leading-relaxed">
            Apply visual watermark text over your PDF pages. Fast, secure, and completed entirely locally.
          </p>
        </section>

        <section className="max-w-xl mx-auto w-full mb-12">
          <div className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 sm:p-8 shadow-2xl transition-all duration-300 hover:border-[#ffffff30] hover:shadow-cyan-500/5">
            <div className="absolute -inset-px bg-gradient-to-r from-cyan-500/10 to-blue-500/5 rounded-3xl -z-10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"></div>

            {!activeFile && !isProcessing && (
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
                  <Upload className="h-6 w-6 text-zinc-400 group-hover:text-cyan-400 transition-colors" />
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

            {isProcessing && (
              <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="h-14 w-14 rounded-full border-2 border-cyan-500/20 border-t-cyan-500 animate-spin"></div>
                  <Cpu className="absolute h-5 w-5 text-cyan-400" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
                  Stamping watermark...
                </h3>
                <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
                  {processingStep}
                </p>
              </div>
            )}

            {activeFile && !isProcessing && (
              <WatermarkWorkspace
                key={activeFile.id}
                activeFile={activeFile}
                watermarkPdf={watermarkPdf}
                resetWorkspace={resetWorkspace}
                processedFile={processedFile}
              />
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ffffff15] bg-[#09090b] py-8 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <span className="font-semibold text-zinc-400">AeroPDF Workspace</span> • Built for local client-side processing.
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-emerald-500" /> Secure Sandbox Verified
            </span>
            <span>No Cloud Database Connections</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
