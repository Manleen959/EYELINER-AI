"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  History,
  Bookmark,
  Calendar,
  Sparkles,
  Upload,
  Trash2,
  ExternalLink,
  ChevronRight,
  Filter,
  ShieldCheck,
  Eye,
  CheckCircle2,
} from "lucide-react";
import {
  AnalysisRecord,
  getLookHistory,
  getOrCreateAnonymousUser,
  deleteAllUserData,
} from "@/lib/firebase";
import { CardSkeleton } from "@/components/LoadingSkeleton";

const DEMO_RECORDS: AnalysisRecord[] = [
  {
    id: "sample_1",
    createdAt: new Date().toISOString(),
    mstLevel: 4,
    undertone: "neutral",
    eyeShape: "hooded",
    confidences: { mst: 0.92, eyeShape: 0.95 },
    questionnaire: { sensitiveEyes: false, contactLenses: false },
    recommendation: {
      styleName: "Batwing Eyeliner",
      primaryColor: "Midnight Obsidian",
      formulaType: "gel",
      smudgeResistance: "High",
    },
    tryOnStyle: "winged",
    tryOnColor: "#1A1A1A",
    nemotronUsed: true,
    agreement: true,
    appVersion: "1.0.0-final",
  },
  {
    id: "sample_2",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    mstLevel: 2,
    undertone: "cool",
    eyeShape: "almond",
    confidences: { mst: 0.88, eyeShape: 0.96 },
    questionnaire: { sensitiveEyes: true, contactLenses: true },
    recommendation: {
      styleName: "Classic Audrey Cat-Eye",
      primaryColor: "Espresso Bronze",
      formulaType: "soft pencil",
      smudgeResistance: "Medium",
    },
    tryOnStyle: "classic",
    tryOnColor: "#3D2B1F",
    nemotronUsed: false,
    agreement: null,
    appVersion: "1.0.0-final",
  },
];

export default function HistoryPage() {
  const [records, setRecords] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [shapeFilter, setShapeFilter] = useState<string>("all");
  const [userId, setUserId] = useState<string>("");
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    async function loadHistory() {
      try {
        const user = await getOrCreateAnonymousUser();
        setUserId(user.uid);
        const history = await getLookHistory(user.uid);
        if (history && history.length > 0) {
          setRecords(history);
        } else {
          setRecords(DEMO_RECORDS);
        }
      } catch (err) {
        console.warn("Could not fetch Firestore records:", err);
        setRecords(DEMO_RECORDS);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, []);

  const handleDeleteAll = async () => {
    if (!userId) return;
    setDeleting(true);
    try {
      await deleteAllUserData(userId);
      setRecords([]);
      setConfirmDelete(false);
    } catch (err) {
      console.error("Deletion error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const filteredRecords =
    shapeFilter === "all"
      ? records
      : records.filter((r) => r.eyeShape?.toLowerCase() === shapeFilter.toLowerCase());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 border-b border-pink-100 gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pearl-100 border border-pink-200 text-xs font-semibold text-metallic-600 mb-2">
            <History className="w-3.5 h-3.5" />
            <span>Encrypted Firestore History Vault</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal">
            Saved Looks & Analysis History
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-600 mt-1">
            Review your personalized eyeliner profiles. Only anonymized prediction data is stored — zero photos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/analyze"
            className="btn-metallic text-xs py-2.5 px-5 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            <span>New Photo Analysis</span>
          </Link>
          {records.length > 0 && (
            <button
              onClick={() => setConfirmDelete(true)}
              className="btn-outline-metallic text-xs py-2.5 px-4 text-rose-700 border-rose-300 hover:bg-rose-50 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All My Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="my-6 p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-bold text-sm">Permanently wipe all your saved analysis data?</div>
            <div className="text-xs text-rose-800">
              This action cannot be undone and deletes all records associated with your anonymous user session.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-charcoal-700"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteAll}
              disabled={deleting}
              className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
            >
              {deleting ? "Wiping..." : "Yes, Delete Everything"}
            </button>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mt-8 mb-6">
        <div className="flex items-center gap-2 text-xs text-charcoal-600">
          <Filter className="w-3.5 h-3.5 text-metallic-500" />
          <span className="font-medium">Filter by Eye Shape:</span>
          <div className="flex flex-wrap gap-1">
            {["all", "hooded", "almond", "monolid", "round", "downturned", "upturned"].map((shape) => (
              <button
                key={shape}
                onClick={() => setShapeFilter(shape)}
                className={`px-3 py-1 rounded-full text-xs capitalize transition-all ${
                  shapeFilter === shape
                    ? "bg-metallic-pink text-white font-semibold shadow-xs"
                    : "bg-white border border-pink-100 text-charcoal-600 hover:bg-pearl-100"
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>No Images Stored In Cloud</span>
        </div>
      </div>

      {/* Records Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="text-center py-16 bg-pearl-100 rounded-3xl border border-pink-200 p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center mx-auto text-charcoal-400 border border-pink-200 shadow-xs">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-xl font-bold text-charcoal">
            No Looks Found
          </h3>
          <p className="text-xs text-charcoal-600 max-w-sm mx-auto">
            You have not saved any looks matching this filter yet. Run an analysis on your face photo to save your signature look!
          </p>
          <Link
            href="/analyze"
            className="btn-metallic text-xs py-2 px-5 inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Photo Now</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecords.map((item) => (
            <div
              key={item.id}
              className="glass-card p-6 rounded-3xl space-y-4 hover:border-pink-300 transition-all shadow-pearl"
            >
              <div className="flex items-center justify-between text-xs text-charcoal-400">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(item.createdAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span className="text-[10px] font-semibold bg-pearl-200 text-metallic-600 px-2.5 py-0.5 rounded-full capitalize">
                  {item.eyeShape}
                </span>
              </div>

              <div>
                <h4 className="font-serif text-lg font-bold text-charcoal">
                  {item.recommendation?.styleName || "Signature Eyeliner"}
                </h4>
                <div className="text-xs text-charcoal-600 mt-1">
                  Formula:{" "}
                  <strong className="text-charcoal-800 capitalize">
                    {item.recommendation?.formulaType}
                  </strong>{" "}
                  • Smudge: {item.recommendation?.smudgeResistance}
                </div>
              </div>

              {/* Attributes Chips */}
              <div className="flex flex-wrap gap-2 text-[11px] pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-pink-100 font-medium text-charcoal-700">
                  MST Level {item.mstLevel}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-pink-100 font-medium text-charcoal-700 capitalize">
                  {item.undertone} undertone
                </span>
                {item.nemotronUsed && (
                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 font-medium">
                    Nemotron Verified
                  </span>
                )}
              </div>

              {/* Try on CTA */}
              <div className="pt-3 border-t border-pink-100 flex items-center justify-between">
                <span className="text-[11px] text-charcoal-500">
                  Primary Shade: {item.recommendation?.primaryColor}
                </span>
                <Link
                  href="/tryon"
                  className="text-xs font-semibold text-metallic-600 hover:text-metallic-700 flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Try On</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
