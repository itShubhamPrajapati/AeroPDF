import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { PdfProvider } from "./context/PdfContext";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AeroPDF - Modern Local PDF Workspace",
  description: "A secure, 100% client-side local PDF tool built for speed and privacy. No server uploads.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} dark h-full antialiased`}
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <PdfProvider>
          {children}
          <Toaster theme="dark" closeButton richColors position="bottom-right" />
        </PdfProvider>
      </body>
    </html>
  );
}
