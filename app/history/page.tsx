"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  History,
  Bookmark,
  Calendar,
  Sparkles,
  Camera,
  Trash2,
  ExternalLink,
  ChevronRight,
  Filter,
} from "lucide-react";
import { StoredLook, getLookHistory, getOrCreateAnonymousUser } from "@/lib/firebase";
import { CardSkeleton } from "@/components/LoadingSkeleton";

// Sample default looks so history is never boring on first visit
const SAMPLE_DEFAULT_LOOKS: StoredLook[] = [
  {
    id: "sample_1",
    userId: "demo",
    timestamp: "Today",
    eyeShape: "hooded",
    primaryStyle: "The Geometric Batwing Wing",
    wingAngle: 35,
    confidence: 94,
    undertone: "cool",
    colors: ["Midnight Obsidian", "Slate Navy Sapphire"],
    hasNemotronOpinion: true,
    notes: "Stepped wing calibrated for crease depth. Held up for 12 hours.",
  },
  {
    id: "sample_2",
    userId: "demo",
    timestamp: "Yesterday",
    eyeShape: "almond",
    primaryStyle: "The Classic Audrey Cat-Eye",
    wingAngle: 40,
    confidence: 96,
    undertone: "warm",
    colors: ["Rich Espresso Bronze", "Polished Copper Amber"],
    hasNemotronOpinion: false,
    notes: "Office-ready classic wing with rich bronze warmth.",
  },
  {
    id: "sample_3",
    userId: "demo",
    timestamp: "3 days ago",
    eyeShape: "monolid",
    primaryStyle: "Architectural Floating Liner",
    wingAngle: 30,
    confidence: 92,
    undertone: "neutral",
    colors: ["Midnight Obsidian", "Deep Burgundy Plum"],
    hasNemotronOpinion: true,
    notes: "Bold graphic floating wing above epicanthic fold.",
  },
];

export default function HistoryPage() {
  const [looks, setLooks] = useState<StoredLook[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShapeFilter, setSelectedShapeFilter] = useState<string>("all");

  useEffect(() => {
    async function loadHistory() {
      try {
        const user = await getOrCreateAnonymousUser();
        const userLooks = await getLookHistory(user.uid);
        if (userLooks && userLooks.length > 0) {
          setLooks(userLooks);
        } else {
          setLooks(SAMPLE_DEFAULT_LOOKS);
        }
      } catch (err) {
        console.warn("Could not fetch Firestore looks:", err);
        setLooks(SAMPLE_DEFAULT_LOOKS);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, []);

  const filteredLooks =
    selectedShapeFilter === "all"
      ? looks
      : looks.filter((l) => l.eyeShape.toLowerCase() === selectedShapeFilter.toLowerCase());

  const handleClearHistory = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("eyeliner_saved_looks");
    }
    setLooks(SAMPLE_DEFAULT_LOOKS);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-8 border-b border-pink-100">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="metallic-badge">Saved Archive</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
            Your Look Vault
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-600 mt-1">
            Revisit your personal eyeliner geometries, undertone palettes, and styling notes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/analyze" className="btn-metallic text-xs py-2.5 px-5">
            <Camera className="w-4 h-4" />
            <span>New Analysis</span>
          </Link>
          <button
            onClick={handleClearHistory}
            className="btn-outline-metallic text-xs py-2.5 px-4 text-charcoal-500 hover:text-rose-700"
            title="Reset cached looks"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="py-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          <span className="text-xs font-semibold text-charcoal-500 flex items-center gap-1.5 mr-2">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter Shape:</span>
          </span>
          {["all", "hooded", "almond", "monolid", "round", "downturned", "upturned"].map((shape) => (
            <button
              key={shape}
              onClick={() => setSelectedShapeFilter(shape)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-all ${
                selectedShapeFilter === shape
                  ? "bg-metallic-pink text-charcoal-900 font-bold shadow-xs border border-pink-300"
                  : "bg-pearl-100 text-charcoal-600 hover:bg-pink-100/60"
              }`}
            >
              {shape}
            </button>
          ))}
        </div>

        <span className="text-xs text-charcoal-400 font-mono">
          Showing {filteredLooks.length} looks
        </span>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredLooks.length === 0 ? (
        <div className="glass-card p-12 text-center max-w-md mx-auto my-12 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-pearl-200 flex items-center justify-center mx-auto text-metallic-500">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="font-serif font-bold text-lg text-charcoal">No Looks Saved Yet</h3>
          <p className="text-xs text-charcoal-600">
            Run an analysis in our camera studio to calculate your eye shape and save your first signature style.
          </p>
          <div className="pt-2">
            <Link href="/analyze" className="btn-metallic text-xs py-2.5 px-6">
              Launch Studio
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          {filteredLooks.map((look) => (
            <div
              key={look.id}
              className="glass-card p-6 bg-white/90 flex flex-col justify-between hover:shadow-pearl-lg transition-all border border-pink-200/80"
            >
              <div className="space-y-4">
                {/* Card Top */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-metallic-600 bg-pearl-100 px-3 py-1 rounded-full border border-pink-200/60 capitalize">
                    {look.eyeShape} Shape
                  </span>
                  <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {look.confidence}% Match
                  </div>
                </div>

                {/* Style Title */}
                <div>
                  <h3 className="font-serif text-xl font-bold text-charcoal">
                    {look.primaryStyle}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-charcoal-500 mt-1 font-mono">
                    <span>Wing: {look.wingAngle}°</span>
                    <span>•</span>
                    <span className="capitalize">{look.undertone} Undertone</span>
                  </div>
                </div>

                {/* Color swatches */}
                {look.colors && look.colors.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-charcoal-400">
                      Signature Pigments
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {look.colors.map((c, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-pearl-100 text-charcoal-800 border border-pink-100"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {look.notes && (
                  <p className="text-xs text-charcoal-600 italic bg-pearl-50 p-2.5 rounded-xl border border-pink-100/60">
                    &ldquo;{look.notes}&rdquo;
                  </p>
                )}
              </div>

              {/* Card Footer */}
              <div className="pt-4 mt-6 border-t border-pink-100/80 flex items-center justify-between text-xs text-charcoal-500">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-charcoal-400" />
                  <span className="text-[11px]">
                    {typeof look.timestamp === "string" ? look.timestamp : "Saved Look"}
                  </span>
                </div>

                {look.hasNemotronOpinion && (
                  <span className="text-[10px] font-semibold text-metallic-600 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Nemotron 2nd Opinion</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
