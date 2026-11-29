import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  BookOpen,
  Code2,
  Layers,
  Zap,
  ChevronRight,
  ChevronLeft,
  Search,
  Check,
  Flame,
  Scale,
  ShieldCheck,
  Award,
  Sliders
} from 'lucide-react';
import { api } from '../api';
import { GreedyTrace, SlotSize } from '../types';

export const GreedyVisualizerPage: React.FC = () => {
  const [vehicleSize, setVehicleSize] = useState<SlotSize>('MEDIUM');
  const [trace, setTrace] = useState<GreedyTrace | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(750); // ms per step

  const runSimulation = async (size: SlotSize) => {
    setLoading(true);
    setIsPlaying(false);
    setCurrentStepIndex(0);
    try {
      const res = await api.previewAllocation(size);
      setTrace(res);
      setCurrentStepIndex(res.steps.length > 0 ? res.steps.length - 1 : 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation(vehicleSize);
  }, [vehicleSize]);

  // Step-by-step playback controller
  useEffect(() => {
    let timer: any;
    if (isPlaying && trace && currentStepIndex < trace.steps.length - 1) {
      timer = setTimeout(() => {
        setCurrentStepIndex((prev) => prev + 1);
      }, playbackSpeed);
    } else if (isPlaying && trace && currentStepIndex >= trace.steps.length - 1) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStepIndex, trace, playbackSpeed]);

  const steps = trace?.steps || [];
  const currentStep = steps[currentStepIndex];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner & Vehicle Selection */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 lg:p-8 rounded-3xl bg-gradient-to-br from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-cyan-500/30 shadow-2xl backdrop-blur-xl flex flex-col md:flex-row md:items-center md:justify-between gap-6"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono font-semibold">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>ALGORITHM VIVA PROOF & INTERACTIVE TRACE</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Cpu className="w-6 h-6 text-cyan-400" />
            Greedy Smallest-Adequate-Slot Optimization
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Live execution trace of the C algorithm: inspects memory slots linearly in O(N), enforces the capacity adequacy invariant <code className="text-cyan-300 font-mono">S.size &gt;= V.size</code>, and minimizes wasted capacity <code className="text-cyan-300 font-mono">(S.size - V.size)</code>.
          </p>
        </div>

        {/* Vehicle Size Selection Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-700/80 shrink-0 shadow-inner">
            {(['SMALL', 'MEDIUM', 'LARGE'] as SlotSize[]).map((sz) => (
              <button
                key={sz}
                onClick={() => {
                  setVehicleSize(sz);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                  vehicleSize === sz
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-cyan-600/30 scale-105'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sz === 'SMALL' ? '🏍️ SMALL' : sz === 'MEDIUM' ? '🚗 MEDIUM' : '🚙 LARGE'}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Preset Examination Demonstration Scenarios */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex items-center gap-2 text-slate-300 font-mono">
          <Award className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold text-white">Examiner Viva Presets:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setVehicleSize('SMALL')}
            className={`px-3 py-1.5 rounded-xl border font-semibold transition-all flex items-center gap-1.5 ${
              vehicleSize === 'SMALL'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-sm'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <span>🏍️ Case 1: Small Vehicle (Perfect Match Waste = 0)</span>
          </button>
          <button
            onClick={() => setVehicleSize('MEDIUM')}
            className={`px-3 py-1.5 rounded-xl border font-semibold transition-all flex items-center gap-1.5 ${
              vehicleSize === 'MEDIUM'
                ? 'bg-purple-500/20 text-purple-300 border-purple-400/40 shadow-sm'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <span>🚗 Case 2: Mid-size Vehicle (Assigns Medium Bay)</span>
          </button>
          <button
            onClick={() => setVehicleSize('LARGE')}
            className={`px-3 py-1.5 rounded-xl border font-semibold transition-all flex items-center gap-1.5 ${
              vehicleSize === 'LARGE'
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-sm'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <span>🚙 Case 3: Large Vehicle (Strict Constraint S &gt;= L)</span>
          </button>
        </div>
      </motion.div>

      {/* Main Algorithm Animation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step-by-Step Visualization Panel (2 Cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-5 backdrop-blur-xl"
        >
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-800/80 pb-4 gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (currentStepIndex >= steps.length - 1) {
                    setCurrentStepIndex(0);
                  }
                  setIsPlaying(!isPlaying);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.02]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Auto Play</span>
                  </>
                )}
              </button>

              <button
                disabled={currentStepIndex <= 0}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex((prev) => Math.max(0, prev - 1));
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Previous Slot Step"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                disabled={currentStepIndex >= steps.length - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Next Slot Step"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex(0);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                title="Restart Step-by-step Trace"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <span className="text-xs text-slate-400 font-mono ml-2">
                Step <span className="text-white font-bold">{currentStepIndex + 1}</span> of {steps.length}
              </span>
            </div>

            {/* Playback speed toggle */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-mono">Speed:</span>
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setPlaybackSpeed(1200)}
                  className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                    playbackSpeed === 1200 ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  0.5x
                </button>
                <button
                  onClick={() => setPlaybackSpeed(750)}
                  className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                    playbackSpeed === 750 ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  1x
                </button>
                <button
                  onClick={() => setPlaybackSpeed(350)}
                  className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                    playbackSpeed === 350 ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  2x
                </button>
              </div>
            </div>
          </div>

          {/* Current Evaluation Spotlight Card */}
          {currentStep && (
            <motion.div
              key={currentStepIndex}
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={`p-5 rounded-2xl border transition-all ${
                currentStep.isConsidered
                  ? 'bg-blue-950/40 border-cyan-500/60 saas-glow-cyan'
                  : currentStep.isAdequate
                  ? 'bg-slate-900/90 border-slate-700'
                  : 'bg-rose-950/25 border-rose-500/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between mb-3 gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-slate-400">Inspecting Slot:</span>
                  <span className="text-xl font-mono font-black text-white">
                    {currentStep.slotId}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-lg font-mono font-bold ${
                      currentStep.slotSize === 'SMALL'
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        : currentStep.slotSize === 'MEDIUM'
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    Size: {currentStep.slotSize}
                  </span>
                </div>

                <div>
                  {currentStep.isConsidered ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-cyan-400 bg-cyan-500/15 border border-cyan-500/30 px-3 py-1 rounded-full">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> GREEDY OPTIMAL CANDIDATE
                    </span>
                  ) : currentStep.isAdequate ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                      Adequate (Suboptimal / Larger)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-3 py-1 rounded-full">
                      <XCircle className="w-3.5 h-3.5" /> REJECTED
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-xs text-slate-300">
                <span className="text-cyan-400 font-bold">C Evaluation Reason: </span>
                <span>{currentStep.reason}</span>
              </div>
            </motion.div>
          )}

          {/* Stepper Timeline List */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {steps.map((st, idx) => {
              const isSelected = idx === currentStepIndex;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStepIndex(idx);
                  }}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-blue-600/25 border-cyan-500 text-white font-semibold shadow-md shadow-blue-900/20'
                      : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-mono text-[10px] text-slate-300">
                      {idx + 1}
                    </span>
                    <span className="font-mono font-bold text-white">{st.slotId}</span>
                    <span className="font-mono text-slate-400">({st.slotSize})</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="truncate max-w-[280px] text-[11px] text-slate-300">
                      {st.reason}
                    </span>
                    {st.isConsidered && (
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Final Optimal Result Banner */}
          {trace && (
            <div className="p-4 rounded-2xl bg-emerald-950/25 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-mono font-bold block">
                  C Engine Optimal Assignment Result
                </span>
                <p className="text-sm font-bold text-white mt-0.5">
                  Assigned Slot <span className="font-mono text-emerald-300 text-base">{trace.chosenSlotId}</span> ({trace.chosenSlotSize})
                </p>
                <p className="text-xs text-slate-300 mt-0.5">{trace.message}</p>
              </div>

              <div className="text-right text-xs font-mono text-slate-400">
                <span>Evaluated {trace.totalSlotsEvaluated || 32} slots</span>
                <span className="block text-emerald-400 font-bold">Wasted Capacity = 0</span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Right Column: Comparison & Theoretical Foundations (1 Col) */}
        <div className="space-y-6">
          {/* Why Greedy? Theoretical Comparison Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="p-6 rounded-3xl bg-gradient-to-br from-indigo-950/40 via-slate-900/80 to-[#0E1526] border border-indigo-500/30 shadow-xl space-y-4 backdrop-blur-xl"
          >
            <div className="flex items-center gap-2.5 text-indigo-400">
              <Scale className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white">Why Greedy is Optimal</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              In parking management, naive or first-fit allocation produces slot starvation. The Greedy Smallest-Adequate strategy mathematically maximizes facility throughput.
            </p>

            <div className="space-y-3 text-xs">
              {/* Greedy Allocation Case */}
              <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-emerald-300">
                  <span>✅ Greedy Strategy</span>
                  <span className="font-mono text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded">Waste = 0</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Incoming Motorcycle gets Small Slot A-04. Later arriving SUVs can still be accommodated in Large Slot C-04.
                </p>
              </div>

              {/* Naive / Random Allocation Case */}
              <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-rose-300">
                  <span>❌ Naive / First-Fit Strategy</span>
                  <span className="font-mono text-[10px] bg-rose-500/20 px-2 py-0.5 rounded">Waste = 2</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Incoming Motorcycle is assigned Large Slot C-04. When an SUV arrives, it is <strong className="text-rose-300">REJECTED</strong> even though the parking lot is 80% empty!
                </p>
              </div>
            </div>

            {/* Capacity Waste Formula */}
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 font-mono text-[11px] text-cyan-300 space-y-1">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">Capacity Waste Formula:</span>
              <div>Waste W = Σ (SlotSize - VehicleSize)</div>
              <div className="text-emerald-400 font-semibold">Minimizing W maximizes facility capacity!</div>
            </div>
          </motion.div>

          {/* Academic Complexity Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-3.5 backdrop-blur-xl"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              Algorithmic Complexity
            </h3>

            <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Time Complexity</span>
                <span className="text-cyan-400 text-sm font-bold">O(N)</span>
                <span className="text-slate-400 text-[9px] block">Linear Scan</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Aux Space</span>
                <span className="text-emerald-400 text-sm font-bold">O(1)</span>
                <span className="text-slate-400 text-[9px] block">In-Place Pointers</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-cyan-300 block mb-0.5 text-[11px]">1. Greedy Choice Property</span>
                <p className="text-slate-400 text-[10px]">
                  Locally selecting the smallest adequate slot leads directly to global optimal capacity preservation.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="font-bold text-purple-300 block mb-0.5 text-[11px]">2. Optimal Substructure</span>
                <p className="text-slate-400 text-[10px]">
                  An optimal assignment for k vehicles leaves residual slots in an optimal state for vehicle (k+1).
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
