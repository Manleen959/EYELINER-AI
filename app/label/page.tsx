/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Tag,
  Check,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { EyeShapeType } from "@/data/styles";

const SHAPE_OPTIONS: { id: EyeShapeType; name: string; key: string; color: string }[] = [
  { id: "almond", name: "Almond", key: "1", color: "border-pink-300 hover:bg-pink-50" },
  { id: "round", name: "Round", key: "2", color: "border-purple-300 hover:bg-purple-50" },
  { id: "hooded", name: "Hooded", key: "3", color: "border-indigo-300 hover:bg-indigo-50" },
  { id: "monolid", name: "Monolid", key: "4", color: "border-emerald-300 hover:bg-emerald-50" },
  { id: "upturned", name: "Upturned", key: "5", color: "border-amber-300 hover:bg-amber-50" },
  { id: "downturned", name: "Downturned", key: "6", color: "border-rose-300 hover:bg-rose-50" },
];

export default function LabelPage() {
  const [annotator, setAnnotator] = useState<"A" | "B">("A");
  const [images, setImages] = useState<string[]>([]);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch image list and existing labels for active annotator
  const fetchAnnotatorData = useCallback(async (ann: "A" | "B") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/label?annotator=${ann}`);
      const data = await res.json();
      setImages(data.images || []);
      setLabels(data.labels || {});

      // Find first unlabelled index
      const unlabelledIdx = (data.images || []).findIndex(
        (img: string) => !data.labels || !data.labels[img]
      );
      if (unlabelledIdx !== -1) {
        setCurrentIndex(unlabelledIdx);
      } else {
        setCurrentIndex(0);
      }
    } catch (err) {
      console.error("Failed to load annotator data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnotatorData(annotator);
  }, [annotator, fetchAnnotatorData]);

  const currentImage = images[currentIndex];
  const currentLabel = currentImage ? labels[currentImage] : undefined;

  // Save label and advance to next image
  const handleAssignLabel = useCallback(
    async (shape: EyeShapeType | "skip") => {
      if (!currentImage || saving) return;

      const newLabels = { ...labels, [currentImage]: shape };
      setLabels(newLabels);
      setSaving(true);

      try {
        await fetch("/api/label", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            annotator,
            filename: currentImage,
            eyeShape: shape,
          }),
        });

        // Advance to next image
        if (currentIndex < images.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        }
      } catch (err) {
        console.error("Failed to save label:", err);
      } finally {
        setSaving(false);
      }
    },
    [currentImage, labels, saving, annotator, currentIndex, images.length]
  );

  // Keyboard shortcut listener: keys 1 to 6 and Space for Skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === "1") handleAssignLabel("almond");
      else if (e.key === "2") handleAssignLabel("round");
      else if (e.key === "3") handleAssignLabel("hooded");
      else if (e.key === "4") handleAssignLabel("monolid");
      else if (e.key === "5") handleAssignLabel("upturned");
      else if (e.key === "6") handleAssignLabel("downturned");
      else if (e.key === " " || e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleAssignLabel("skip");
      } else if (e.key === "ArrowLeft") {
        if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
      } else if (e.key === "ArrowRight") {
        if (currentIndex < images.length - 1) setCurrentIndex((prev) => prev + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleAssignLabel, currentIndex, images.length]);

  const completedCount = Object.keys(labels).length;
  const progressPercent = images.length > 0 ? Math.round((completedCount / images.length) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Dev Header */}
      <div className="pb-6 border-b border-pink-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-900 mb-2">
            <Tag className="w-3.5 h-3.5" />
            <span>Dev Tool • Eye Shape Ground-Truth Annotation</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-charcoal">
            FairFace Eye Shape Labelling
          </h1>
          <p className="text-xs text-charcoal-600 mt-1">
            Blind annotation protocol for calculating inter-annotator agreement (Cohen&apos;s kappa).
          </p>
        </div>

        {/* Annotator Selector */}
        <div className="flex items-center gap-2 bg-pearl-100 p-1.5 rounded-2xl border border-pink-200">
          <span className="text-xs font-semibold text-charcoal-600 px-2">Annotator:</span>
          <button
            onClick={() => setAnnotator("A")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              annotator === "A"
                ? "bg-metallic-pink text-white shadow-xs"
                : "text-charcoal-700 hover:bg-white"
            }`}
          >
            Annotator A
          </button>
          <button
            onClick={() => setAnnotator("B")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              annotator === "B"
                ? "bg-metallic-pink text-white shadow-xs"
                : "text-charcoal-700 hover:bg-white"
            }`}
          >
            Annotator B
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-6 mb-8 space-y-2">
        <div className="flex justify-between text-xs font-semibold text-charcoal-700">
          <span>
            Image {images.length > 0 ? currentIndex + 1 : 0} of {images.length}
          </span>
          <span>
            {completedCount} labelled ({progressPercent}%)
          </span>
        </div>
        <div className="w-full h-3 bg-pearl-200 rounded-full overflow-hidden border border-pink-200">
          <div
            className="h-full bg-metallic-pink transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Labelling Workspace */}
      {loading ? (
        <div className="text-center py-20 text-xs text-charcoal-500">
          Loading FairFace validation images...
        </div>
      ) : images.length === 0 ? (
        <div className="text-center py-16 bg-pearl-100 rounded-3xl border border-pink-200 p-8 space-y-3">
          <h3 className="font-serif text-xl font-bold text-charcoal">No Images Found</h3>
          <p className="text-xs text-charcoal-600">
            Ensure the 100 validation images have been placed in /dataset/fairface.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Image Display */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="glass-card p-4 rounded-3xl border border-pink-200 w-full max-w-md shadow-pearl space-y-3">
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-charcoal-900 border border-charcoal-200 flex items-center justify-center">
                {currentImage && (
                  <img
                    src={`/api/label/image?file=${currentImage}`}
                    alt={`FairFace portrait ${currentImage}`}
                    className="w-full h-full object-cover"
                  />
                )}
                {currentLabel && (
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-charcoal-900 px-3 py-1 rounded-full text-xs font-bold shadow-md border border-pink-200 capitalize flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{currentLabel}</span>
                  </div>
                )}
              </div>

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="btn-outline-metallic text-xs py-1.5 px-3 flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="font-mono text-xs text-charcoal-500">
                  {currentImage}
                </span>
                <button
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(images.length - 1, prev + 1))
                  }
                  disabled={currentIndex === images.length - 1}
                  className="btn-outline-metallic text-xs py-1.5 px-3 flex items-center gap-1 disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Big Decision Buttons */}
          <div className="md:col-span-6 space-y-4">
            <div className="glass-card p-6 rounded-3xl space-y-4 border border-pink-200">
              <div className="flex items-center justify-between pb-2 border-b border-pink-100">
                <h3 className="font-serif text-lg font-bold text-charcoal">
                  Select Eye Shape
                </h3>
                <span className="text-[11px] text-charcoal-400">
                  Keyboard keys 1-6 or click
                </span>
              </div>

              {/* 6 Big Buttons */}
              <div className="grid grid-cols-2 gap-3">
                {SHAPE_OPTIONS.map((opt) => {
                  const isSelected = currentLabel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleAssignLabel(opt.id)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between h-24 ${
                        isSelected
                          ? "bg-metallic-pink text-white border-transparent shadow-md scale-102"
                          : `bg-white text-charcoal ${opt.color}`
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono text-xs font-bold opacity-70">
                          [{opt.key}]
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-white" />}
                      </div>
                      <div className="font-serif text-lg font-bold">{opt.name}</div>
                    </button>
                  );
                })}
              </div>

              {/* Skip Button */}
              <button
                onClick={() => handleAssignLabel("skip")}
                className="w-full py-3 rounded-2xl bg-pearl-100 hover:bg-pearl-200 border border-pink-200 text-xs font-semibold text-charcoal-600 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Skip Image [Space bar]</span>
              </button>
            </div>

            {/* Scientific Protocol Guidance */}
            <div className="p-4 rounded-2xl bg-white border border-pink-100 text-xs text-charcoal-600 space-y-2">
              <div className="font-semibold text-charcoal-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-metallic-500" />
                <span>Inter-Rater Reliability Protocol</span>
              </div>
              <p className="leading-relaxed text-[11px]">
                Annotator A and Annotator B label without observing each other&apos;s selections. 
                Running <code className="font-mono bg-pearl-200 px-1 py-0.5 rounded">npm run kappa</code> will 
                compute Cohen&apos;s kappa coefficient (target κ &gt; 0.70) and copy consensus ground truth into labels.csv.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
