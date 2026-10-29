import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#FFF7FA",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "EyeLiner AI — Camera-Based Geometric Eyeliner Recommendation",
  description:
    "Production-grade, on-device eyeliner recommender using MediaPipe 468-point face mesh, eye shape geometry, and optional NVIDIA Nemotron vision refinement. Edge-first and privacy-preserving.",
  keywords: [
    "eyeliner recommendation",
    "eye shape detector",
    "hooded eye makeup",
    "monolid eyeliner",
    "almond eyes",
    "AI beauty studio",
    "MediaPipe FaceLandmarker",
    "NVIDIA Nemotron",
    "cosmetic color theory",
  ],
  authors: [{ name: "EyeLiner AI Studio" }],
  openGraph: {
    title: "EyeLiner AI — Precision Camera-Based Eyeliner Recommendation",
    description:
      "Find your signature wing and contour tailored to your exact ocular geometry, tilt, and skin undertone. 100% on-device vision processing.",
    type: "website",
    locale: "en_US",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-charcoal selection:bg-pink-200 selection:text-charcoal-900 antialiased">
        <Navbar />
        <main className="flex-1 w-full">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
