import React from 'react';
import { motion } from 'framer-motion';
import { Car, ShieldCheck, AlertCircle, ArrowUp } from 'lucide-react';
import { sound } from '../services/audioService';

interface BoomBarrierGateProps {
  gateName: string;
  gateType: 'ENTRY' | 'EXIT';
  isOpen: boolean;
  isProcessing?: boolean;
  vehiclePlate?: string;
  onToggleManual?: () => void;
}

export const BoomBarrierGate: React.FC<BoomBarrierGateProps> = ({
  gateName,
  gateType,
  isOpen,
  isProcessing = false,
  vehiclePlate,
  onToggleManual,
}) => {
  return (
    <div className="p-4 rounded-3xl bg-[#090E1A]/90 border border-slate-800 shadow-xl relative overflow-hidden backdrop-blur-xl">
      {/* Header telemetry */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              isOpen
                ? 'bg-emerald-400 shadow-lg shadow-emerald-400/80 animate-pulse'
                : 'bg-rose-500 shadow-lg shadow-rose-500/80'
            }`}
          />
          <div>
            <h4 className="text-xs font-extrabold text-white font-mono tracking-wider">
              {gateName}
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">
              {gateType === 'ENTRY' ? 'INFLOW BOOM ARM #01' : 'OUTFLOW TOLL BOOM #02'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
              isOpen
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : isProcessing
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
            }`}
          >
            {isOpen ? 'BARRIER OPEN' : isProcessing ? 'MOTOR ACTIVE...' : 'BARRIER LOCKED'}
          </span>

          {onToggleManual && (
            <button
              onClick={() => {
                sound.playBarrierMove();
                onToggleManual();
              }}
              className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono transition-colors"
              title="Manual override test"
            >
              Toggle
            </button>
          )}
        </div>
      </div>

      {/* Visual Barrier Canvas */}
      <div className="relative h-40 bg-gradient-to-b from-slate-950 via-[#0B101E] to-slate-950 rounded-2xl border border-slate-800/90 flex items-end justify-between p-4 overflow-hidden">
        {/* Asphalt road line background */}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-slate-900 border-t-2 border-dashed border-yellow-500/40 flex items-center justify-around px-8">
          <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
            <span className="text-yellow-400 font-bold">▲</span>
            <span>{gateType === 'ENTRY' ? 'LANE 01 IN' : 'LANE 02 OUT'}</span>
          </div>
          <div className="text-[9px] font-mono text-slate-400">
            Loop D1: {vehiclePlate ? 'VEHICLE ENGAGED' : 'STANDBY'}
          </div>
        </div>

        {/* Traffic Light Column */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-7 bg-slate-900 border border-slate-700 rounded-lg p-1 flex flex-col gap-1.5 shadow-lg">
            {/* Red LED */}
            <div
              className={`w-5 h-5 rounded-full transition-all duration-300 border ${
                !isOpen
                  ? 'bg-rose-500 shadow-lg shadow-rose-500/90 border-rose-300'
                  : 'bg-rose-950/40 border-rose-900'
              }`}
            />
            {/* Green LED */}
            <div
              className={`w-5 h-5 rounded-full transition-all duration-300 border ${
                isOpen
                  ? 'bg-emerald-400 shadow-lg shadow-emerald-400/90 border-emerald-200'
                  : 'bg-emerald-950/40 border-emerald-900'
              }`}
            />
          </div>
          {/* Post pole */}
          <div className="w-1.5 h-12 bg-slate-700" />
        </div>

        {/* Boom Barrier Mechanism */}
        <div className="relative z-10 flex items-end ml-4">
          {/* Main Housing / Cabinet */}
          <div className="w-10 h-20 bg-gradient-to-t from-slate-800 to-slate-700 rounded-t-lg border-t-2 border-x-2 border-yellow-500 relative flex flex-col items-center justify-between p-1 shadow-2xl">
            <div className="w-4 h-4 rounded-full bg-slate-900 border border-slate-600 flex items-center justify-center">
              <div
                className={`w-2 h-2 rounded-full ${
                  isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
              />
            </div>
            {/* Hazard Warning Stripes */}
            <div
              className="w-full h-8 rounded opacity-80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #000, #000 4px, #eab308 4px, #eab308 8px)',
              }}
            />
          </div>

          {/* Pivot Point & Animated Boom Arm */}
          <div className="absolute left-7 bottom-12 w-6 h-6 rounded-full bg-slate-900 border-2 border-slate-500 z-20 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />

            {/* Arm Bar with red & white hazard stripes */}
            <motion.div
              initial={false}
              animate={{ rotate: isOpen ? -72 : 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14 }}
              style={{ originX: 0.05, originY: 0.5 }}
              className="absolute left-2.5 w-48 sm:w-64 h-3.5 rounded-r-md border border-slate-600 shadow-xl flex items-center overflow-hidden"
              style-rotate={isOpen ? '-72deg' : '0deg'}
            >
              <div
                className="w-full h-full"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #ef4444, #ef4444 14px, #ffffff 14px, #ffffff 28px)',
                }}
              />
            </motion.div>
          </div>
        </div>

        {/* Vehicle approaching or parked representation */}
        <div className="relative z-10 flex flex-col items-center mr-2">
          {vehiclePlate ? (
            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-[9px] font-mono font-bold text-cyan-400 bg-slate-950/90 px-2 py-0.5 rounded border border-cyan-500/30">
                {vehiclePlate}
              </span>
              <div className="p-2 rounded-xl bg-blue-500/20 border border-blue-500/40 text-blue-300">
                <Car className="w-6 h-6 text-cyan-400" />
              </div>
            </motion.div>
          ) : (
            <div className="text-[10px] text-slate-500 font-mono italic">No vehicle at loop</div>
          )}
        </div>
      </div>

      {/* Sensor / Loop Detector status footer */}
      <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">Fastag / RFID:</span>
          <span className="text-emerald-400 font-semibold">915MHz ACTIVE</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500">Optical Cam:</span>
          <span className="text-cyan-400 font-semibold">1080p 60FPS</span>
        </div>
      </div>
    </div>
  );
};
