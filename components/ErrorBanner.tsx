"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export default function ErrorBanner({
  title = "Something went wrong",
  message,
  onRetry,
  className = "",
}: ErrorBannerProps) {
  return (
    <div
      className={`bg-rose-50/90 border border-rose-200/90 rounded-2xl p-5 shadow-xs text-rose-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
      role="alert"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 bg-rose-100 rounded-xl shrink-0 mt-0.5 sm:mt-0">
          <AlertCircle className="w-5 h-5 text-rose-700" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-rose-950">{title}</h4>
          <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="btn-outline-metallic border-rose-300 text-rose-800 hover:bg-rose-100 text-xs py-2 px-4 shrink-0 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}
