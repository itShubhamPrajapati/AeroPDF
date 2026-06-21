"use client";

import Link from "next/link";
import {
  FileText,
  Shield,
  Zap,
  Lock,
  Unlock,
  Grid,
  RotateCw,
  Sparkles,
  Layers,
  Scissors,
  Minimize2,
  ArrowRight,
  Type,
  Hash,
  Image as ImageIcon,
  FileImage,
  Signature,
  Crop,
  Camera,
  FormInput
} from "lucide-react";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col justify-between bg-[#09090b] text-[#f4f4f5] overflow-x-hidden animate-fade-in">
      {/* Glassmorphism Header */}
      <header className="border-b border-[#ffffff20] bg-[#09090b]/50 backdrop-blur-xl sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#007AFF] to-[#00C6FF] flex items-center justify-center shadow-lg shadow-[#007AFF]/25">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
                AeroPDF
              </span>
              <span className="text-[10px] font-semibold text-[#007AFF] tracking-wider uppercase bg-[#007AFF]/10 px-2 py-0.5 rounded border border-[#007AFF]/20">
                v1.0 Local
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Secure Client Sandbox
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-6 py-16 md:py-28 w-full flex-1 flex flex-col justify-center gap-16 md:gap-20">
        
        {/* Modern SaaS Hero Section */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/40 border border-[#ffffff10] text-xs text-zinc-300 backdrop-blur-sm">
            <Lock className="h-3 w-3 text-[#007AFF]" />
            <span>Files are processed locally in your browser memory</span>
          </div>
          <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent leading-none">
            Local-First PDF Workspace
          </h1>
          <p className="text-zinc-400 text-sm sm:text-lg max-w-xl mx-auto leading-relaxed">
            Fast, secure, offline-ready PDF adjustments. Splits, merges, and optimization happen entirely client-side. Files never upload to any server.
          </p>
        </section>

        {/* CSS Tool Selector Grid */}
        <section className="max-w-5xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Flagship Card: AeroPDF Studio */}
          <Link href="/studio" className="relative group rounded-3xl border border-[#007AFF]/40 bg-[#007AFF]/5 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#00C6FF]/80 hover:shadow-[#007AFF]/10 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-[#007AFF]/20 to-[#00C6FF]/10 rounded-3xl -z-10 opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-[#007AFF]/20 border border-[#007AFF]/35 flex items-center justify-center text-[#00C6FF] mb-6">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left flex items-center gap-1.5">
                AeroPDF Studio
                <span className="text-[9px] font-bold text-white bg-[#007AFF] px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                  New
                </span>
              </h3>
              <p className="text-zinc-300 text-xs text-left leading-relaxed">
                Sequential multi-tool workspace. Rotate, watermark, delete pages, compress and protect in memory.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#00C6FF] font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Studio <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 1: Merge PDF */}
          <Link href="/merge" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-[#007AFF]/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-[#007AFF]/10 to-indigo-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-[#007AFF]/10 border border-[#007AFF]/20 flex items-center justify-center text-[#007AFF] mb-6">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Merge PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Combine multiple PDF documents into a single file in any order you choose.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#007AFF] font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 2: Split PDF */}
          <Link href="/split" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-violet-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-violet-500/10 to-purple-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-6">
                <Scissors className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Split PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Extract specified page ranges or split a single document into separate files.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-violet-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 3: Compress PDF */}
          <Link href="/compress" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-[#00C6FF]/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-[#00C6FF]/10 to-indigo-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-[#00C6FF]/10 border border-[#00C6FF]/20 flex items-center justify-center text-[#00C6FF] mb-6">
                <Minimize2 className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Compress PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Optimize objects and compress internal streams locally to reduce file size.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#00C6FF] font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 4: Organize PDF */}
          <Link href="/organize" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-amber-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-amber-500/10 to-yellow-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-6">
                <Grid className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Organize PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Render pages visually, drag and drop to reorder, and delete unwanted pages.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 5: Rotate PDF */}
          <Link href="/rotate" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-fuchsia-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-fuchsia-500/10 to-purple-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400 mb-6">
                <RotateCw className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Rotate PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Rotate individual pages or all pages of your PDF clockwise by 90 degrees.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-fuchsia-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 6: Protect PDF */}
          <Link href="/protect" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-emerald-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Protect PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Add a strong password and encrypt your PDF document locally in your browser.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 7: Unlock PDF */}
          <Link href="/unlock" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-rose-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-rose-500/10 to-pink-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-6">
                <Unlock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Unlock PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Remove password protection and encryption from your PDF documents.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-rose-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 8: Watermark PDF */}
          <Link href="/watermark" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-cyan-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-cyan-500/10 to-blue-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6">
                <Type className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Watermark PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Add text watermarks to your document pages in customized layout positions.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 9: Page Numbers PDF */}
          <Link href="/page-numbers" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-teal-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-teal-500/10 to-emerald-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-6">
                <Hash className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Page Numbers</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Add formatted page numbering labels dynamically on header or footer regions.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-teal-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 10: JPG to PDF */}
          <Link href="/jpg-to-pdf" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-indigo-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-indigo-500/10 to-blue-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6">
                <ImageIcon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">JPG to PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Convert your images (JPEG, PNG) into a cleanly formatted PDF document.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 11: PDF to JPG */}
          <Link href="/pdf-to-jpg" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-rose-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-rose-500/10 to-orange-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-6">
                <FileImage className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">PDF to JPG</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Render and extract all pages of your PDF document as standalone JPEG images.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-rose-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 12: Sign PDF */}
          <Link href="/sign" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-emerald-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
                <Signature className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Sign PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Draw or place your signature visually on the PDF document and download the signed copy.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 13: Crop PDF */}
          <Link href="/crop" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-[#007AFF]/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-[#007AFF]/10 to-indigo-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-[#007AFF]/10 border border-[#007AFF]/20 flex items-center justify-center text-[#007AFF] mb-6">
                <Crop className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Crop PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Define a visual crop region and crop pages of your PDF document to trim margins.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#007AFF] font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 14: Scan to PDF */}
          <Link href="/scan" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-[#00C6FF]/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-[#00C6FF]/10 to-indigo-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-[#00C6FF]/10 border border-[#00C6FF]/20 flex items-center justify-center text-[#00C6FF] mb-6">
                <Camera className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Scan to PDF</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Access your camera feed to scan pages visually and compile them into a PDF document.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#00C6FF] font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          {/* Card 15: Fill PDF Forms */}
          <Link href="/forms" className="relative group rounded-3xl border border-[#ffffff20] bg-zinc-900/10 backdrop-blur-md p-6 flex flex-col justify-between min-h-[220px] shadow-xl hover:border-[#ffffff40] hover:shadow-violet-500/5 transition-all duration-300">
            <div className="absolute -inset-px bg-gradient-to-tr from-violet-500/10 to-purple-500/5 rounded-3xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div>
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-6">
                <FormInput className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 text-left">Fill PDF Forms</h3>
              <p className="text-zinc-400 text-xs text-left leading-relaxed">
                Scan, edit, and fill interactive PDF form fields visually and flatten them locally.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-violet-400 font-semibold mt-6 group-hover:translate-x-1 transition-transform">
              Open Workspace <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        </section>

        {/* Feature Highlights with Thin Glassmorphism Borders */}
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
