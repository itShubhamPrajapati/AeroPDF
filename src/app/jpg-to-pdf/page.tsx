"use client";

import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import Link from "next/link";
import {
  FileText,
  Image as ImageIcon,
  Upload,
  CheckCircle,
  Download,
  FileUp,
  Cpu,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Plus,
  ArrowLeft
} from "lucide-react";

export default function JpgToPdfPage() {
  const {
    isProcessing,
    processingStep,
    processedFile,
    imagesToPdf,
    resetWorkspace
  } = usePdf();

  const [images, setImages] = useState<File[]>([]);

  // Clear workspace when mounting/unmounting
  useEffect(() => {
    resetWorkspace();
    return () => resetWorkspace();
  }, [resetWorkspace]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setImages((prev) => [...prev, ...acceptedFiles]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"]
    },
    multiple: true
  });

  const {
    getRootProps: getAddMoreProps,
    getInputProps: getAddMoreInputProps,
    isDragActive: isAddMoreDragActive
  } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"]
    },
    multiple: true
  });

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: "left" | "right") => {
    if (direction === "left" && index === 0) return;
    if (direction === "right" && index === images.length - 1) return;

    const newIndex = direction === "left" ? index - 1 : index + 1;
    const updated = [...images];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIndex, 0, moved);
    setImages(updated);
  };

  const handleConvert = () => {
    if (images.length === 0) return;
    imagesToPdf(images);
  };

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
            <ImageIcon className="h-3 w-3 text-indigo-400" />
            <span>Convert image assets into single document format</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent">
            Convert JPG to PDF
          </h1>
          <p className="text-zinc-400 text-sm max-w-lg mx-auto leading-relaxed">
            Upload images, drag to reorder pages, and assemble them into a single clean PDF file entirely client-side.
          </p>
        </section>

        <section className="max-w-4xl mx-auto w-full mb-12">
          <div className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 sm:p-8 shadow-2xl transition-all duration-300 hover:border-[#ffffff30] hover:shadow-indigo-500/5">
            <div className="absolute -inset-px bg-gradient-to-r from-indigo-500/15 to-blue-500/5 rounded-3xl -z-10 blur-2xl opacity-60 group-hover:opacity-100 transition-opacity duration-500"></div>

            {/* 1. Upload Dropzone */}
            {images.length === 0 && !isProcessing && !processedFile && (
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
                  <Upload className="h-6 w-6 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  Select your image files
                </h3>
                <p className="text-zinc-400 text-xs mb-6 max-w-xs leading-normal">
                  Drag & drop JPG, JPEG, or PNG files. You can upload multiple images at once.
                </p>
                <button
                  type="button"
                  className="px-5 py-2.5 rounded-xl bg-[#007AFF] text-white font-medium text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
                >
                  <FileUp className="h-4 w-4" />
                  Select Images
                </button>
              </div>
            )}

            {/* 2. Processing State */}
            {isProcessing && (
              <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="h-14 w-14 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                  <Cpu className="absolute h-5 w-5 text-indigo-400" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
                  Converting images to PDF...
                </h3>
                <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
                  {processingStep}
                </p>
              </div>
            )}

            {/* 3. Workspace Image Grid View */}
            {images.length > 0 && !isProcessing && !processedFile && (
              <div className="space-y-8 animate-fade-in">
                <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
                  <h3 className="font-semibold text-base text-white">
                    Workspace Images List
                  </h3>
                  <span className="text-xs text-zinc-400">
                    Arrange images in page sequence order
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {images.map((img, index) => {
                    const objectUrl = URL.createObjectURL(img);
                    return (
                      <div
                        key={`${img.name}-${index}`}
                        className="relative rounded-2xl border border-[#ffffff15] bg-zinc-900/10 backdrop-blur-sm p-4 flex flex-col justify-between min-h-[200px] shadow-lg hover:border-[#ffffff25] transition-all duration-300"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-[#ffffff10]">
                          <span className="text-[10px] font-bold tracking-wider text-indigo-455 uppercase bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                            Page {String(index + 1).padStart(2, "0")}
                          </span>
                          <button
                            onClick={() => removeImage(index)}
                            className="text-zinc-500 hover:text-red-400 p-1 rounded hover:bg-white/5 transition-colors"
                            title="Remove image"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Thumbnail Render */}
                        <div className="my-4 h-24 w-full rounded-lg overflow-hidden border border-white/[0.03] bg-zinc-950 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={objectUrl}
                            alt={img.name}
                            className="h-full w-full object-contain"
                          />
                        </div>

                        <div className="pb-3 text-left">
                          <h4 className="font-semibold text-xs text-white truncate" title={img.name}>
                            {img.name}
                          </h4>
                          <p className="text-[10px] text-zinc-400 mt-0.5">
                            {(img.size / 1024).toFixed(1)} KB
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#ffffff10]">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => moveImage(index, "left")}
                              disabled={index === 0}
                              className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all"
                              title="Move left"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => moveImage(index, "right")}
                              disabled={index === images.length - 1}
                              className="text-zinc-400 hover:text-white p-1 rounded hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-zinc-400 transition-all"
                              title="Move right"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                          <span className="text-[10px] font-medium text-zinc-500">
                            Index: {index + 1}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Inline Add More Images Card */}
                  <div
                    {...getAddMoreProps()}
                    className={`rounded-2xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 min-h-[200px] ${
                      isAddMoreDragActive
                        ? "border-[#007AFF] bg-[#007AFF]/5 text-white"
                        : "border-[#ffffff15] hover:border-[#ffffff30] hover:bg-white/[0.01] text-zinc-400 hover:text-white"
                    }`}
                  >
                    <input {...getAddMoreInputProps()} />
                    <div className="h-10 w-10 rounded-full bg-zinc-950/40 border border-[#ffffff15] flex items-center justify-center mb-3">
                      <Plus className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold">Add more images</span>
                    <span className="text-[10px] text-zinc-500 mt-1">Drag & drop or click</span>
                  </div>
                </div>

                {/* Submit Panel */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-[#ffffff15]">
                  <div className="text-sm text-zinc-400 text-left w-full sm:w-auto font-medium">
                    Total images: <span className="text-white font-semibold">{images.length}</span>
                  </div>
                  <div className="flex gap-3 w-full sm:w-auto justify-end">
                    <button
                      onClick={handleConvert}
                      className="px-6 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center gap-2"
                    >
                      <ImageIcon className="h-4 w-4" />
                      Convert to PDF
                    </button>
                    <button
                      onClick={() => setImages([])}
                      className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 4. Complete / Download Panel */}
            {processedFile && !isProcessing && (
              <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-emerald-400" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-white text-sm">Conversion Complete!</h4>
                  <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                    Your images have been converted into a single PDF document.
                  </p>
                  <p className="text-[10px] text-zinc-500 truncate max-w-xs pt-1 font-mono">
                    File: {processedFile.name}
                  </p>
                </div>
                <div className="flex gap-3 w-full justify-center">
                  <button
                    onClick={() => {
                      const element = document.createElement("a");
                      const fileObj = new Blob([processedFile.buffer as unknown as BlobPart], { type: "application/pdf" });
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
                    onClick={() => {
                      setImages([]);
                      resetWorkspace();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-zinc-900/40 hover:bg-zinc-900/60 border border-[#ffffff15] text-xs font-medium text-white transition-colors"
                  >
                    Reset Workspace
                  </button>
                </div>
              </div>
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
