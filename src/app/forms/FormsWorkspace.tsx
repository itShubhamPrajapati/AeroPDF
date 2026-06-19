"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { usePdf } from "../context/PdfContext";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import {
  CheckCircle,
  Download,
  FileUp,
  Cpu,
  FormInput,
  AlertCircle
} from "lucide-react";

// Configure local path for pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface FormFieldInfo {
  name: string;
  type: "text" | "checkbox";
  label: string;
}

export default function FormsWorkspace() {
  const {
    files,
    isProcessing,
    processingStep,
    processedFile,
    addPdfs,
    fillAndFlattenForm,
    resetWorkspace
  } = usePdf();

  const activeFile = files[0] || null;

  // Render & sizing states
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);

  // Form scanning states
  const [detectedFields, setDetectedFields] = useState<FormFieldInfo[]>([]);
  const [formValues, setFormValues] = useState<{ [fieldName: string]: string | boolean }>({});
  const [hasScannedFields, setHasScannedFields] = useState(false);

  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);

  // Load PDF and scan interactive fields
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!activeFile) {
        setPdfDoc(null);
        setDetectedFields([]);
        setFormValues({});
        setHasScannedFields(false);
        return;
      }

      setIsLoadingPdf(true);
      
      const scanFieldsAndLoad = async () => {
        try {
          // 1. Scan fields using pdf-lib
          const pdfLibDoc = await PDFDocument.load(activeFile.arrayBuffer.slice(0));
          const form = pdfLibDoc.getForm();
          const fields = form.getFields();

          const scanned: FormFieldInfo[] = [];
          const initialValues: { [key: string]: string | boolean } = {};

          fields.forEach((field) => {
            const name = field.getName();
            const constructorName = field.constructor.name;
            
            let type: "text" | "checkbox" = "text";
            if (constructorName === "PDFCheckBox" || constructorName === "PDFSignature") {
              type = "checkbox";
            }

            scanned.push({
              name,
              type,
              label: name.replace(/_/g, " ").replace(/\[\d+\]/g, "") // clean labels
            });

            initialValues[name] = type === "checkbox" ? false : "";
          });

          setDetectedFields(scanned);
          setFormValues(initialValues);
          setHasScannedFields(true);

          // 2. Load PDF document via pdfjs-dist for rendering
          const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(activeFile.arrayBuffer.slice(0)) });
          const doc = await loadingTask.promise;
          setPdfDoc(doc);
        } catch (error) {
          console.error("Error scanning fields or loading doc:", error);
        } finally {
          setIsLoadingPdf(false);
        }
      };

      scanFieldsAndLoad();
    }, 0);

    return () => clearTimeout(timer);
  }, [activeFile]);

  // Render preview of Page 1
  useEffect(() => {
    let active = true;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      if (!pdfDoc || !pdfCanvasRef.current) return;

      try {
        const page = await pdfDoc.getPage(1);
        const originalViewport = page.getViewport({ scale: 1.0 });

        // Calculate display dimensions (Letter/A4 fits cleanly in 420px max width column)
        const workspaceWidth = Math.min(420, window.innerWidth - 48);
        const scale = workspaceWidth / originalViewport.width;
        const viewport = page.getViewport({ scale });

        setDisplaySize({ width: viewport.width, height: viewport.height });

        if (!active) return;
        const canvas = pdfCanvasRef.current;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          canvas: canvas
        };

        renderTask = page.render(renderContext);
        await renderTask.promise;
      } catch (error: unknown) {
        const errName = error instanceof Error ? error.name : "";
        if (errName !== "RenderingCancelledException") {
          console.error("Error rendering PDF form preview:", error);
        }
      }
    };

    renderPage();

    return () => {
      active = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc]);

  const handleInputChange = (name: string, value: string | boolean) => {
    setFormValues((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFillExecute = () => {
    if (!activeFile) return;
    fillAndFlattenForm(activeFile.id, formValues);
  };

  // Dropzone Setup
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
    <div className="w-full">
      {/* 1. Upload Dropzone */}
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
            <FormInput className="h-6 w-6 text-zinc-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            Select your Form PDF file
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

      {/* 2. Loading State */}
      {(isProcessing || isLoadingPdf) && (
        <div className="py-16 flex flex-col items-center justify-center text-center animate-fade-in bg-zinc-900/10 border border-[#ffffff15] rounded-3xl backdrop-blur-md">
          <div className="relative flex items-center justify-center mb-6">
            <div className="h-14 w-14 rounded-full border-2 border-violet-500/20 border-t-violet-500 animate-spin"></div>
            <Cpu className="absolute h-5 w-5 text-violet-400" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2 animate-pulse">
            {isLoadingPdf ? "Scanning form fields..." : "Flattening PDF document..."}
          </h3>
          <p className="text-zinc-400 text-xs font-mono max-w-md truncate bg-black/30 px-4 py-1.5 rounded-xl border border-[#ffffff10]">
            {isLoadingPdf ? "Analyzing PDF form metadata structures..." : processingStep}
          </p>
        </div>
      )}

      {/* 3. Workspace Panel (when file is loaded) */}
      {activeFile && !isProcessing && !isLoadingPdf && (
        <div className="space-y-6 animate-fade-in text-left">
          {/* Metadata Bar */}
          <div className="flex items-center justify-between pb-4 border-b border-[#ffffff15]">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
                <FormInput className="h-6 w-6 text-violet-400" />
              </div>
              <div className="truncate max-w-[200px] sm:max-w-[300px]">
                <h3 className="font-semibold text-white truncate">
                  {activeFile.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {activeFile.size} • {detectedFields.length} interactive fields detected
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
            <div className="flex flex-col md:flex-row gap-6 items-start">
              
              {/* Left Column: Visual Preview Canvas */}
              <div className="w-full md:w-1/2 flex flex-col items-center">
                <div
                  className="border border-white/[0.08] rounded-2xl bg-zinc-950/40 overflow-hidden shadow-2xl"
                  style={{
                    width: displaySize.width || "auto",
                    height: displaySize.height || "auto",
                    maxWidth: "100%"
                  }}
                >
                  <canvas ref={pdfCanvasRef} className="block w-full h-full" />
                </div>
              </div>

              {/* Right Column: Form Editor Sidebar */}
              <div className="w-full md:w-1/2 flex flex-col gap-6">
                
                {hasScannedFields && detectedFields.length > 0 ? (
                  <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2 scrollbar-thin">
                    {detectedFields.map((field) => (
                      <div key={field.name} className="space-y-2">
                        {field.type === "checkbox" ? (
                          <label className="flex items-center gap-3 p-3 bg-zinc-950/20 hover:bg-zinc-950/40 border border-white/[0.04] rounded-xl transition-all cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={!!formValues[field.name]}
                              onChange={(e) => handleInputChange(field.name, e.target.checked)}
                              className="h-4 w-4 bg-zinc-900 border border-white/10 rounded focus:ring-offset-0 focus:ring-0 text-violet-500 cursor-pointer"
                            />
                            <span className="text-xs font-semibold text-zinc-300 capitalize">
                              {field.label}
                            </span>
                          </label>
                        ) : (
                          <div className="space-y-1.5 text-left">
                            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                              {field.label}
                            </label>
                            <input
                              type="text"
                              value={(formValues[field.name] as string) || ""}
                              onChange={(e) => handleInputChange(field.name, e.target.value)}
                              placeholder={`Enter ${field.label.toLowerCase()}`}
                              className="w-full bg-zinc-950/40 border border-[#ffffff15] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#007AFF] transition-all"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  /* No fields Warning state */
                  <div className="p-6 rounded-2xl bg-zinc-950/20 border border-white/[0.04] text-center space-y-3">
                    <div className="h-9 w-9 rounded-full bg-rose-500/10 flex items-center justify-center mx-auto text-rose-400">
                      <AlertCircle className="h-4.5 w-4.5" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-medium text-white text-sm">No Form Fields Found</h4>
                      <p className="text-xs text-zinc-500 max-w-xs mx-auto leading-relaxed">
                        This PDF has no fillable fields. You can still lock standard content structure using flattening.
                      </p>
                    </div>
                  </div>
                )}

                {/* Fill & Flatten CTA */}
                <button
                  onClick={handleFillExecute}
                  className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-[#0066d6] transition-all shadow-lg shadow-[#007AFF]/25 hover:shadow-[#007AFF]/35 flex items-center justify-center gap-2"
                >
                  <FormInput className="h-4 w-4" />
                  Fill, Flatten & Download
                </button>
              </div>

            </div>
          ) : (
            /* Complete / Download Panel */
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-6 flex flex-col items-center text-center animate-fade-in">
              <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-white text-sm">Form Locked Successfully!</h4>
                <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
                  The form fields have been written, flattened, and merged into the document page streams.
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
                  Download Filled PDF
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
