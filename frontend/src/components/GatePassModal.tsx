import React from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle2, QrCode, Printer, MapPin, Cpu, ArrowRight } from 'lucide-react';
import { EntryResponse } from '../types';

interface GatePassModalProps {
  entryData: EntryResponse | null;
  onClose: () => void;
}

export const GatePassModal: React.FC<GatePassModalProps> = ({ entryData, onClose }) => {
  if (!entryData) return null;

  const { session, cPointerLink, greedyTrace } = entryData;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-[#0E1526] border border-slate-700/80 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8 relative saas-card"
      >
        {/* Header */}
        <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="font-extrabold text-white text-xs tracking-wider uppercase font-mono">
              PARKING GATE PASS & ENTRY PERMIT
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div id="printable-receipt" className="p-6 text-slate-200 font-mono text-xs space-y-4">
          {/* Success Banner */}
          <div className="text-center pb-4 border-b border-dashed border-slate-700 space-y-1">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2 saas-glow-emerald">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-base font-black text-white tracking-widest uppercase">
              METRO SMART PARKING
            </h2>
            <p className="text-[11px] text-cyan-400 font-sans font-semibold">Entry Permitted & Slot Reserved</p>
            <p className="text-[10px] text-slate-400">Session ID: {session.sessionId}</p>
          </div>

          {/* Assigned Slot Spotlight */}
          <div className="py-5 text-center bg-blue-950/40 rounded-2xl border border-cyan-500/40 my-3 saas-glow-cyan">
            <p className="text-[10px] text-cyan-400 uppercase tracking-widest font-sans font-bold mb-1">
              PROCEED TO DESIGNATED BAY
            </p>
            <div className="text-4xl font-black text-white tracking-widest font-mono">
              {session.slotId}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-xs font-semibold border border-cyan-500/25">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>Bay Class: {session.slotSize}</span>
            </div>
          </div>

          {/* Vehicle & Session Details */}
          <div className="py-2 border-b border-dashed border-slate-700 space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">License Plate:</span>
              <span className="font-black text-white text-sm tracking-wider bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                {session.vehicleReg}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Vehicle Type:</span>
              <span className="text-slate-200">{session.vehicleType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Vehicle Category:</span>
              <span className="text-slate-200">{session.vehicleSize}</span>
            </div>
            {session.ownerName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Driver / Owner:</span>
                <span className="text-slate-300">{session.ownerName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Check-in Timestamp:</span>
              <span className="text-slate-300">{session.entryTimeFormatted}</span>
            </div>
          </div>

          {/* C Engine Pointer & Greedy Memory Proof */}
          <div className="py-3 border-b border-dashed border-slate-700 space-y-1.5 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-1.5 text-cyan-400 font-sans font-bold text-[11px]">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>C Memory Pointer Link Verification</span>
            </div>
            <p className="text-[10px] text-slate-400">
              Pointer syntax: <span className="text-slate-200 font-mono">{cPointerLink.cPointerSyntax}</span>
            </p>
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>Slot Pointer: <span className="text-emerald-400 font-bold">{cPointerLink.slotMemoryAddress}</span></span>
              <span>Vehicle Pointer: <span className="text-cyan-400 font-bold">{cPointerLink.vehicleMemoryAddress}</span></span>
            </div>
          </div>

          {/* Barcode graphic simulation */}
          <div className="pt-2 text-center">
            <div className="h-8 w-4/5 mx-auto bg-slate-900 rounded-lg border border-slate-700 flex items-center justify-between px-3 text-slate-400 font-mono text-[9px] tracking-widest">
              ||| | || |||| | ||| |||| | || |||| | ||| ||| | ||
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Display this slip on your dashboard. Overstay penalties apply after 8 hours.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Close Gate Pass
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/25 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Pass</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
