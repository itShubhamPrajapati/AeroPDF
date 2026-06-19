# 🛸 AeroPDF

[![Next.js](https://img.shields.io/badge/Next.js-16.2.9-black?logo=next.js)](https://nextjs.org/)
[![Wasm Processing](https://img.shields.io/badge/Engine-Local--First-007AFF)](https://github.com/pdfsmaller)
[![Security Sandbox](https://img.shields.io/badge/Privacy-100%25%20Offline-emerald)](https://github.com/pdfsmaller)

A premium, local-first SaaS PDF utility suite. **AeroPDF** processes every document alteration entirely within your browser memory. Your files are never uploaded to any cloud database, backend server, or external API. Absolute security, offline-ready, and hardware-accelerated.

Decorated in a gorgeous, glassmorphic **"Midnight Frost"** dark aesthetic with harmonious typography, micro-interactions, and vibrant ambient gradients.

---

## 💎 The 15 Local-First Tools

AeroPDF houses a comprehensive grid of 15 visual PDF utilities:

1. **Merge PDF**: Combine multiple PDF files into a single document in any custom order.
2. **Split PDF**: Extract custom page ranges or separate all pages into individual files.
3. **Compress PDF**: Optimize object streams and strip metadata locally to shrink file sizes.
4. **Organize PDF**: Render pages visually in a grid, drag-and-drop to reorder, and delete unwanted pages.
5. **Rotate PDF**: Rotate individual pages or all pages clockwise in 90-degree visual increments.
6. **Protect PDF**: Secure documents locally with strong password encryption.
7. **Unlock PDF**: Decrypt protected PDF documents by stripping password layers locally.
8. **Watermark PDF**: Add styled text watermarks on header, footer, or center regions.
9. **Page Numbers**: Add formatted page indices (`Page X of Y`) on margins.
10. **JPG to PDF**: Convert image sets (JPEG/PNG) and bundle them into a single PDF.
11. **PDF to JPG**: Extract all pages as standalone high-quality JPEG images bundled inside a ZIP file.
12. **Sign PDF**: Draw signatures on a custom canvas, auto-trim margins, and visually drag/resize onto the document.
13. **Crop PDF**: Crop visual document boundaries using a resizable box and darkening overlays.
14. **Scan to PDF**: Capture camera frames using media devices and compile them directly into a document.
15. **Fill PDF Forms**: Detect interactive fields (text/checkboxes), fill them in a clean sidebar, and flatten/lock elements permanently.

---

## 🛠️ Tech Stack

AeroPDF is built using state-of-the-art client-side technologies:

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router & Webpack sandbox)
- **Styling**: Tailwind CSS & Pure CSS Glassmorphism
- **Design Token System**: "Midnight Frost" curated dark theme (HSL tailored colors, translucent backdrops, and active micro-animations)
- **Document Engine**: `pdf-lib` (client-side PDF generation, encryption, form filling, flattening, and vector stamping)
- **Visual Renderer**: `pdfjs-dist` (client-side PDF page rendering to HTML5 Canvas)
- **Archiving Engine**: `jszip` (client-side image zip bundling)
- **Icons**: Lucide React

---

## 🚀 Local Development

Follow these steps to run the workspace sandbox on your local machine:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/AEROPDF.git
   cd AEROPDF
   ```

2. **Install node dependencies**:
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. **Compile production build**:
   ```bash
   npm run build
   ```

5. **Run ESLint validations**:
   ```bash
   npm run lint
   ```

---

## 🛡️ Sandbox Privacy & Security

Most PDF utilities require uploading files to remote servers, raising critical data leak risks for confidential documents. **AeroPDF solves this by operating entirely client-side:**

- **Zero API Endpoints**: The codebase contains no network requests to document-processing backends.
- **Ephemeral Sandbox**: Files loaded are stored as temporary `ArrayBuffer` instances in React state and wiped on reset or tab close.
- **Offline Capable**: Once loaded, AeroPDF works completely offline. You can disconnect your network and split, merge, encrypt, crop, or sign documents seamlessly.

---

*AeroPDF is designed and maintained as a premium open-source client-first platform.*
