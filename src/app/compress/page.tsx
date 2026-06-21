"use client";

import { useCallback, useEffect, useState } from "react";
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
  Minimize2,
  ChevronLeft,
  ArrowLeft,
  Sparkles
} from "lucide-react";

interface CompressWorkspaceProps {
  activeFile: { id: string; name: string; size: string; pages: number; arrayBuffer: ArrayBuffer };
  compressPdf: (fileId: string, level: "low" | "medium" | "high") => Promise<void>;
  resetWorkspace: () => void;
  processedFile: { 
    name: string; 
    buffer: Uint8Array; 
    originalSize?: string; 
    compressedSize?: string;
    ratio?: string;
  } | null;
}

function CompressWorkspace({ activeFile, compressPdf, resetWorkspace, processedFile }: CompressWorkspaceProps) {
  const [sliderVal, setSliderVal] = useState(2); // 1 = Max Compression (Low Quality), 2 = Balanced, 3 = Low Compression (Max Quality)

  const getLevel = (val: number): "low" | "medium" | "high" => {
    if (val === 1) return "high";
    if (val === 3) return "low";
    return "medium";
  };

  const getLabel = (val: number): string => {
    if (val === 1) return "Max Compression (Low Quality)";
    if (val === 3) return "Low Compression (Max Quality)";
    return "Balanced Compression (Medium Quality)";
  };

  const handleCompressExecute = () => {
    compressPdf(activeFile.id, getLevel(sliderVal));
  };

  const originalSizeVal = parseFloat(activeFile.size) || 0;
  const reductionPercent = sliderVal === 1 ? 70 : sliderVal === 2 ? 50 : 20;
  const remainingPercent = 100 - reductionPercent;
  const estimatedSizeVal = originalSizeVal * (remainingPercent / 100);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* File Metadata Info */}
      <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15] text-left">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-[#00C6FF]/10 border border-[#00C6FF]/20 flex items-center justify-center">
            <Minimize2 className="h-6 w-6 text-[#00C6FF]" />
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

      {!processedFile ? (
        /* Form Slider & CTA Option */
        <div className="space-y-8 text-left">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <label htmlFor="compress-slider" className="block text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Compression Level
              </label>
              <span className="text-xs font-semibold text-[#00C6FF] bg-[#00C6FF]/10 border border-[#00C6FF]/20 px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                {getLevel(sliderVal) === "high" ? "High (Smallest Size)" : getLevel(sliderVal) === "medium" ? "Medium (Balanced)" : "Low (Best Quality)"}
              </span>
            </div>
            
            <div className="relative pt-1">
              <input
                id="compress-slider"
                type="range"
                min="1"
                max="3"
                step="1"
                value={sliderVal}
                onChange={(e) => setSliderVal(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#007AFF] hover:accent-[#00C6FF] transition-colors focus:outline-none"
              />
              
              <div className="flex justify-between text-[10px] text-zinc-500 font-bold px-1 mt-2 tracking-wide uppercase">
                <span className={sliderVal === 1 ? "text-[#00C6FF] transition-colors duration-300" : "transition-colors duration-300"}>High Compression</span>
                <span className={sliderVal === 2 ? "text-[#00C6FF] transition-colors duration-300" : "transition-colors duration-300"}>Balanced</span>
                <span className={sliderVal === 3 ? "text-[#00C6FF] transition-colors duration-300" : "transition-colors duration-300"}>Max Quality</span>
              </div>
            </div>

            {/* Dynamic Shrinking Progress Bar */}
            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs text-zinc-400 font-mono">
                <span>Original File Size: 100%</span>
                <span className="text-[#00C6FF] font-semibold">Estimated: {remainingPercent}% size</span>
              </div>
              <div className="w-full h-3.5 bg-zinc-950 rounded-full border border-white/5 overflow-hidden p-0.5 relative">
                <div
                  style={{ width: `${remainingPercent}%` }}
                  className="h-full bg-gradient-to-r from-[#007AFF] to-[#00C6FF] rounded-full transition-all duration-500 ease-out shadow-[0_0_12px_rgba(0,198,255,0.4)]"
                />
              </div>
            </div>

            {/* Premium Metrics Comparison Card */}
            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-zinc-950/40 border border-white/5 font-mono text-center relative overflow-hidden group">
              <div className="absolute -inset-px bg-gradient-to-r from-[#00C6FF]/5 to-indigo-500/5 rounded-2xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              
              <div className="space-y-1">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Original</span>
                <span className="block text-sm font-bold text-zinc-350">
                  {originalSizeVal.toFixed(2)} MB
                </span>
              </div>
              
              <div className="space-y-1 border-x border-white/5">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Estimated</span>
                <span className="block text-sm font-bold text-white transition-all duration-500">
                  {estimatedSizeVal.toFixed(2)} MB
                </span>
              </div>
              
              <div className="space-y-1">
                <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Saving</span>
                <span className="block text-sm font-extrabold text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.2)] transition-all duration-500">
                  -{reductionPercent}%
                </span>
              </div>
            </div>

            {/* Mode Details Info */}
            <div className="p-4 rounded-xl bg-zinc-950/40 border border-[#ffffff08] text-xs text-zinc-450 leading-relaxed font-mono">
              Mode: <span className="text-white">{getLabel(sliderVal)}</span>
              <br />
              Optimization Target: <span className="text-zinc-350">{sliderVal === 1 ? "Maximum reduction, image subsampling active" : sliderVal === 3 ? "Lossless structural optimizations only" : "Balanced compression and high visual fidelity"}</span>
            </div>
          </div>

          {/* Compress Exec Button */}
          <button
            onClick={handleCompressExecute}
            className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
          >
            <Minimize2 className="h-4 w-4" />
            Compress & Download
          </button>
        </div>
      ) : (
        /* Download / Complete Panel showing size comparison */
        <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-white text-sm">Compression Complete!</h4>
            <div className="text-xs text-zinc-400 font-mono flex items-center justify-center gap-3 bg-black/30 px-3 py-1.5 rounded-lg border border-[#ffffff08]">
              <span>Original: <strong className="text-zinc-350">{processedFile.originalSize}</strong></span>
              <span className="text-zinc-650">→</span>
              <span>Compressed: <strong className="text-emerald-450">{processedFile.compressedSize}</strong></span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">
                Saved {processedFile.ratio}
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 truncate max-w-xs pt-1">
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

export default function CompressPage() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    compressPdf,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;

  // Reset workspace when mounting/unmounting
  useEffect(() => {
    resetWorkspace();
    return () => resetWorkspace();
  }, [resetWorkspace]);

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

        {/* Tool Header */}
        <section className="text-center space-y-4 max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/40 border border-[#ffffff10] text-xs text-zinc-300 backdrop-blur-sm">
            <Minimize2 className="h-3 w-3 text-[#00C6FF]" />
            <span>Optimize and compress file size structurally</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent">
            Compress PDF Size
          </h1>
          <p className="text-zinc-400 text-sm max-w-lg mx-auto leading-relaxed">
            Optimize objects and metadata structures directly inside your browser. No files are uploaded to cloud servers.
          </p>
        </section>

        {/* Workspace Card with Pure CSS Glassmorphism */}
        <section className="max-w-xl mx-auto w-full mb-12">
          <div className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 sm:p-8 shadow-2xl transition-all duration-300 hover:border-[#ffffff30] hover:shadow-[#007AFF]/5">
            
            {/* Ambient Cyan Glow */}
            <div className="absolute -inset-px bg-gradient-to-r from-[#00C6FF]/10 to-indigo-500/5 rounded-3xl -z-10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"></div>

            {/* 1. File Upload Dropzone */}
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
                  <Upload className="h-6 w-6 text-zinc-400 group-hover:text-[#00C6FF] transition-colors" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  Select your PDF file
                </h3>
                <p className="text-zinc-400 text-xs mb-6 max-w-xs leading-normal">
                  Drag & drop a single PDF here or browse files. Max file size is unlimited.
                </p>
                
                {/* Electric Blue CTA Button */}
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
            {isProcessing && (
              <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="h-14 w-14 rounded-full border-2 border-[#00C6FF]/20 border-t-[#00C6FF] animate-spin"></div>
                  <Cpu className="absolute h-5 w-5 text-[#00C6FF]" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
                  Optimizing object streams...
                </h3>
                <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
                  {processingStep}
                </p>
              </div>
            )}

            {/* 3. Workspace Panel (when file is loaded) */}
            {activeFile && !isProcessing && (
              <CompressWorkspace
                key={activeFile.id}
                activeFile={activeFile}
                compressPdf={compressPdf}
                resetWorkspace={resetWorkspace}
                processedFile={processedFile}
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
