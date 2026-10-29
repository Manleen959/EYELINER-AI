"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sparkles, ScanFace, Eye, History, BarChart3, Info, Menu, X, ShieldCheck, Upload } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: "Home", href: "/", icon: Sparkles },
    { name: "Analyze", href: "/analyze", icon: ScanFace },
    { name: "Virtual Try-On", href: "/tryon", icon: Eye },
    { name: "Look Vault", href: "/history", icon: History },
    { name: "Evaluation", href: "/evaluation", icon: BarChart3 },
    { name: "Method & Ethics", href: "/about", icon: Info },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/85 backdrop-blur-md border-b border-pink-100 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-2xl bg-metallic-pink flex items-center justify-center shadow-md shadow-pink-300/40 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-tight text-charcoal">
                EyeLiner<span className="metallic-gradient-text ml-1">AI</span>
              </span>
              <span className="text-[10px] tracking-widest uppercase font-medium text-charcoal-400">
                Precision Vision Studio
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-pearl-100/80 p-1.5 rounded-full border border-pink-200/50 shadow-inner">
            {navLinks.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide transition-all ${
                    isActive
                      ? "bg-white text-metallic-600 shadow-sm border border-pink-200"
                      : "text-charcoal-600 hover:text-charcoal-900 hover:bg-white/50"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-metallic-400" : "text-charcoal-400"}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Right CTA & Privacy Pill */}
          <div className="hidden lg:flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px] text-charcoal-600 bg-white border border-emerald-200/80 px-3 py-1.5 rounded-full shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>In-Browser Vision • No Photos Saved</span>
            </div>
            <Link href="/analyze" className="btn-metallic text-xs uppercase tracking-wider py-2.5 px-5">
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <Link href="/analyze" className="btn-metallic text-xs py-2 px-3.5">
              <Upload className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl bg-pearl-100 text-charcoal hover:bg-pink-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-pink-100 bg-white/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-pearl-100 text-metallic-600 font-semibold border border-pink-200"
                    : "text-charcoal-600 hover:bg-pearl-50"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-metallic-400" : "text-charcoal-400"}`} />
                {item.name}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-pink-100/80">
            <div className="flex items-center gap-2 text-xs text-charcoal-600 bg-pearl-100 px-3 py-2 rounded-lg mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Zero Photo Storage • On-Device MediaPipe</span>
            </div>
            <Link
              href="/analyze"
              onClick={() => setMobileMenuOpen(false)}
              className="btn-metallic w-full text-center text-sm py-3 justify-center"
            >
              Upload & Analyze Face
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
