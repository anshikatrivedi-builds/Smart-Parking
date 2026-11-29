import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Car,
  Clock,
  DollarSign,
  AlertTriangle,
  Wrench,
  LogOut,
  ShieldAlert,
  Cpu,
  User,
  Phone,
  Calendar,
  Layers,
  MapPin,
  Sparkles
} from 'lucide-react';
import { Slot } from '../types';

interface SlotDetailModalProps {
  slot: Slot | null;
  currencySymbol: string;
  onClose: () => void;
  onExitVehicle: (identifier: string) => void;
  onToggleMaintenance: (slotId: string) => void;
}

export const SlotDetailModal: React.FC<SlotDetailModalProps> = ({
  slot,
  currencySymbol,
  onClose,
  onExitVehicle,
  onToggleMaintenance,
}) => {
  if (!slot) return null;

  const isOccupied = slot.status === 'OCCUPIED';
  const isMaintenance = slot.status === 'MAINTENANCE';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="bg-[#0E1526] border border-slate-700/80 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl my-8 relative saas-card"
      >
        {/* Modal Header */}
        <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isOccupied
                  ? 'bg-rose-500 animate-pulse'
                  : isMaintenance
                  ? 'bg-amber-400'
                  : 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
              }`}
            />
            <h3 className="font-extrabold text-white text-base tracking-wide">
              Slot Inspection — <span className="font-mono text-cyan-400">{slot.slot_id}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Status & Size Grid */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">STATUS</span>
              <span
                className={`text-xs font-black ${
                  isOccupied
                    ? 'text-rose-400'
                    : isMaintenance
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {slot.status}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">BAY SIZE</span>
              <span className="text-xs font-black text-cyan-400 font-mono">
                {slot.size}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-mono">LOCATION</span>
              <span className="text-xs font-bold text-slate-200">
                L{slot.floor_number} • B{slot.row_number}
              </span>
            </div>
          </div>

          {/* Occupied Vehicle Information */}
          {isOccupied && (
            <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-cyan-400" />
                  Parked Vehicle Telemetry
                </span>
                <span className="font-mono font-black text-white text-sm bg-blue-500/15 text-cyan-300 px-2.5 py-0.5 rounded-lg border border-cyan-500/30">
                  {slot.vehicle_reg}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Vehicle Model</span>
                  <span className="text-slate-200 font-semibold">{slot.vehicle_type}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Vehicle Class</span>
                  <span className="text-slate-200 font-semibold">{slot.vehicle_size}</span>
                </div>
                {slot.owner_name && (
                  <div>
                    <span className="text-slate-500 block">Driver / Owner</span>
                    <span className="text-slate-200 font-semibold">{slot.owner_name}</span>
                  </div>
                )}
                {slot.contact_number && (
                  <div>
                    <span className="text-slate-500 block">Phone</span>
                    <span className="text-slate-200 font-mono font-semibold">{slot.contact_number}</span>
                  </div>
                )}
              </div>

              {/* Time & Fees */}
              <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" /> Elapsed Duration
                  </span>
                  <span className="text-white font-mono font-bold">
                    {Math.floor(slot.durationMinutes / 60)}h {slot.durationMinutes % 60}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block flex items-center gap-1">
                    <DollarSign className="w-3 h-3 text-emerald-400" /> Estimated Bill
                  </span>
                  <span className="text-emerald-400 font-mono font-black text-sm">
                    {currencySymbol}{slot.estimatedFee.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Overstay Warning Banner */}
              {slot.isOverstay && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center gap-2.5 text-xs text-rose-300 saas-glow-rose">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                  <div>
                    <span className="font-bold">Overstay Penalty Triggered!</span>
                    <p className="text-[11px] text-rose-400">
                      Elapsed time exceeded 8-hour limit. Overstay fine: +{currencySymbol}{slot.overstayFine.toFixed(2)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* C Engine Pointer & Memory Concept */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs font-mono space-y-1">
            <div className="flex items-center gap-1.5 text-cyan-400 font-sans font-bold">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>C Struct Memory Pointer Address</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Slot Pointer: <span className="text-slate-200">struct ParkingSlot* slot = &amp;lot-&gt;slots[...]</span>
            </p>
            <p className="text-[11px] text-slate-400">
              Vehicle Pointer:{' '}
              <span className={isOccupied ? 'text-emerald-400 font-bold' : 'text-slate-500 font-bold'}>
                {isOccupied ? 'slot->assignedVehicle != NULL' : 'NULL (0x00000000)'}
              </span>
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            {isOccupied && (
              <button
                onClick={() => {
                  onExitVehicle(slot.vehicle_reg || slot.slot_id);
                  onClose();
                }}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/25 transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-amber-300" />
                <span>Process Vehicle Exit & Settle Bill</span>
              </button>
            )}

            {!isOccupied && (
              <button
                onClick={() => {
                  onToggleMaintenance(slot.slot_id);
                  onClose();
                }}
                className={`w-full py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                  isMaintenance
                    ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                    : 'bg-amber-600/20 border-amber-500/40 text-amber-300 hover:bg-amber-600/30'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>{isMaintenance ? 'Restore Slot to Active Service' : 'Mark Slot for Maintenance'}</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
