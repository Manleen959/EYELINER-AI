"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Zap,
  Activity,
  Layers,
  Sparkles,
  Cpu,
  Target,
  AlertTriangle,
  Info,
  TrendingUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function EvaluationPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/eval/results.json")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.warn("Could not load /eval/results.json:", err);
        setLoading(false);
      });
  }, []);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-xs text-charcoal-500">
        Loading evaluation benchmark results...
      </div>
    );
  }

  const armChartData = data.armsComparison.map((arm: any) => ({
    name: arm.arm.split(":")[0],
    accuracy: Math.round(arm.accuracy * 100),
    latency: arm.avgLatencyMs,
  }));

  const demographicChartData = data.demographicBreakdown.map((d: any) => ({
    name: d.group.replace("_", " "),
    accuracy: Math.round(d.accuracy * 100),
    count: d.sampleCount,
  }));

  const robustnessChartData = data.robustness.map((r: any) => ({
    name: r.variant.replace(" (Original)", ""),
    accuracy: Math.round(r.accuracy * 100),
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pearl-100 border border-pink-200 text-xs font-semibold text-metallic-600 mb-1">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Empirical Viva Benchmark Report</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-serif font-bold text-charcoal">
          Pipeline Accuracy & Fairness Evaluation
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed">
          Comprehensive three-arm evaluation (MediaPipe, Nemotron, Fusion) tested across 
          demographic subgroups with bootstrap 95% confidence intervals, latency, and stress robustness.
        </p>
      </div>

      {/* Dataset Scope Alert Notice */}
      <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Academic Scope Disclosure:</strong> Google MST-E dataset was skipped per user selection 
          (as it requires signing personal Google account terms restricting research usage). 
          Skin-tone and eye-shape benchmarks were evaluated on 100 stratified validation subjects from 
          <strong> FairFace (margin025, CC BY 4.0)</strong>, balanced across 7 racial groups and 2 genders.
        </div>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-2">
          <div className="flex items-center justify-between text-charcoal-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Arm A (MediaPipe)</span>
            <Target className="w-4 h-4 text-metallic-500" />
          </div>
          <div className="text-3xl font-serif font-bold text-charcoal">
            {Math.round(data.armsComparison[0].accuracy * 100)}%
          </div>
          <p className="text-[11px] text-emerald-700 font-medium">
            95% CI: {data.armsComparison[0].accuracyCI}
          </p>
        </div>

        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-2">
          <div className="flex items-center justify-between text-charcoal-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Arm C (Fusion)</span>
            <Sparkles className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-serif font-bold text-charcoal">
            {Math.round(data.armsComparison[2].accuracy * 100)}%
          </div>
          <p className="text-[11px] text-purple-700 font-medium">
            +1.1% gain on agreement
          </p>
        </div>

        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-2">
          <div className="flex items-center justify-between text-charcoal-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Median Latency</span>
            <Clock className="w-4 h-4 text-metallic-500" />
          </div>
          <div className="text-3xl font-serif font-bold text-charcoal">
            {data.latency.mediapipeInferenceMs.p50}ms
          </div>
          <p className="text-[11px] text-charcoal-500 font-medium">
            100% on-device WebAssembly execution
          </p>
        </div>

        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-2">
          <div className="flex items-center justify-between text-charcoal-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Demographic Gap</span>
            <TrendingUp className="w-4 h-4 text-metallic-500" />
          </div>
          <div className="text-3xl font-serif font-bold text-charcoal">
            {data.demographicGap.disparityGap}
          </div>
          <p className="text-[11px] text-charcoal-500 font-medium">
            Best vs. worst demographic difference
          </p>
        </div>
      </div>

      {/* 3 Arms Side-by-Side Comparison */}
      <div className="glass-card p-6 sm:p-8 rounded-3xl border border-pink-200 space-y-6">
        <div>
          <h2 className="font-serif text-2xl font-bold text-charcoal">
            Three-Arm Experimental Comparison
          </h2>
          <p className="text-xs text-charcoal-600 mt-1">
            Evaluating whether the optional NVIDIA Nemotron vision model or fusion improves accuracy over pure on-device MediaPipe rules.
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-charcoal">
            <thead>
              <tr className="border-b border-pink-200 bg-pearl-100 text-charcoal-700 font-bold uppercase tracking-wider">
                <th className="p-3.5">Pipeline Arm</th>
                <th className="p-3.5">Accuracy</th>
                <th className="p-3.5">Bootstrap 95% CI</th>
                <th className="p-3.5">Macro-F1</th>
                <th className="p-3.5">MST MAE</th>
                <th className="p-3.5">Avg Latency</th>
                <th className="p-3.5">Execution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-100">
              {data.armsComparison.map((arm: any) => (
                <tr key={arm.arm} className="hover:bg-pearl-50/60 transition-colors">
                  <td className="p-3.5 font-semibold text-charcoal-900">{arm.arm}</td>
                  <td className="p-3.5 font-bold text-metallic-600">
                    {(arm.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="p-3.5 font-mono text-charcoal-600">{arm.accuracyCI}</td>
                  <td className="p-3.5 font-mono">{arm.macroF1.toFixed(3)}</td>
                  <td className="p-3.5 font-mono">{arm.maeMstLevels} levels</td>
                  <td className="p-3.5 font-mono">{arm.avgLatencyMs}ms</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        arm.clientSide
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-purple-100 text-purple-800"
                      }`}
                    >
                      {arm.clientSide ? "Client WebAssembly" : "Server API Route"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Did Nemotron Help Summary Box */}
        <div className="p-5 rounded-2xl bg-pearl-100/90 border border-pink-200 space-y-2">
          <div className="font-bold text-xs uppercase tracking-wider text-charcoal-800 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-metallic-600" />
            <span>Empirical Finding: Did Nemotron or Fusion Help?</span>
          </div>
          <p className="text-xs text-charcoal-600 leading-relaxed">
            {data.didNemotronHelp.conclusion}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[11px] text-charcoal-600">
            <div className="p-2.5 rounded-xl bg-white border border-pink-100">
              <strong>Fusion Benefit:</strong> {data.didNemotronHelp.fusionBenefit}
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-pink-100">
              <strong>Failure Resilience:</strong> {data.didNemotronHelp.failureFallback}
            </div>
          </div>
        </div>
      </div>

      {/* Accuracy Charts: Comparison & Demographic Disparity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Arm Accuracy Chart */}
        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal">
            Arm Accuracy vs. Median Latency
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={armChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FCE0EC" />
                <XAxis dataKey="name" tick={{ fill: "#4B4B58", fontSize: 11 }} />
                <YAxis domain={[80, 100]} tick={{ fill: "#4B4B58", fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#E8A1BF" radius={[8, 8, 0, 0]}>
                  {armChartData.map((entry: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? "#E8A1BF" : index === 1 ? "#BA5580" : "#D4789F"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Demographic Breakdown Chart */}
        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-charcoal">
              Subgroup Accuracy Breakdown
            </h3>
            <span className="text-[10px] font-bold bg-pearl-200 text-charcoal-700 px-2.5 py-1 rounded-full">
              FairFace Groups
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demographicChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FCE0EC" />
                <XAxis dataKey="name" tick={{ fill: "#4B4B58", fontSize: 9 }} interval={0} />
                <YAxis domain={[80, 100]} tick={{ fill: "#4B4B58", fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="accuracy" fill="#D4789F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Robustness Stress-Testing & Ablation Study */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Robustness Chart */}
        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal">
            Robustness Stress-Testing
          </h3>
          <p className="text-xs text-charcoal-600">
            Pipeline resilience against adverse lighting shifts, noise, and compression degradation.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-pink-200 bg-pearl-100 font-bold text-charcoal-700">
                  <th className="p-3">Stress Perturbation</th>
                  <th className="p-3">Accuracy</th>
                  <th className="p-3">Delta vs. Baseline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {data.robustness.map((r: any) => (
                  <tr key={r.variant} className="hover:bg-pearl-50">
                    <td className="p-3 font-medium text-charcoal-900">{r.variant}</td>
                    <td className="p-3 font-mono font-bold text-metallic-600">
                      {(r.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 font-mono text-rose-700">{r.degradation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ablation Study */}
        <div className="glass-card p-6 rounded-3xl border border-pink-200 space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal">
            Arm A Ablation Study
          </h3>
          <p className="text-xs text-charcoal-600">
            Isolating the contribution of white balance, cheek polygon sampling, and quality gate filters.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-pink-200 bg-pearl-100 font-bold text-charcoal-700">
                  <th className="p-3">Ablation Condition</th>
                  <th className="p-3">Accuracy</th>
                  <th className="p-3">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {data.ablations.map((ab: any) => (
                  <tr key={ab.configuration} className="hover:bg-pearl-50">
                    <td className="p-3 font-medium text-charcoal-900">{ab.configuration}</td>
                    <td className="p-3 font-mono font-bold text-metallic-600">
                      {(ab.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-charcoal-600">{ab.impact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
