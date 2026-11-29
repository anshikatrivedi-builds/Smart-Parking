import React, { useState } from 'react';
import { PlusCircle, X, Layers, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { api } from '../api';
import { SlotSize } from '../types';
import { sound } from '../services/audioService';

interface AddSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  existingSlotCount?: number;
}

export const AddSlotModal: React.FC<AddSlotModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  existingSlotCount = 32,
}) => {
  const [slotId, setSlotId] = useState(`D-${String(existingSlotCount + 1).padStart(2, '0')}`);
  const [size, setSize] = useState<SlotSize>('MEDIUM');
  const [floorNumber, setFloorNumber] = useState(1);
  const [rowNumber, setRowNumber] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanId = slotId.trim().toUpperCase();
    if (!cleanId) {
      setError('Slot ID is required (e.g. A-13, D-01).');
      return;
    }

    try {
      setLoading(true);
      await api.addSlot({
        slotId: cleanId,
        size,
        floorNumber,
        rowNumber,
      });
      sound.playSuccessChime();
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to add slot');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0B132B] border border-cyan-500/30 rounded-3xl max-w-md w-full p-6 shadow-2xl shadow-cyan-950/40 relative animate-in fade-in zoom-in-95">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-400 shadow-md shadow-cyan-500/20">
            <PlusCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
              Add Parking Slot
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                DYNAMIC
              </span>
            </h3>
            <p className="text-xs text-slate-400">Expand facility bays with custom size and floor positioning</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Slot ID */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Slot Identifier *
            </label>
            <input
              type="text"
              value={slotId}
              onChange={(e) => setSlotId(e.target.value.toUpperCase())}
              placeholder="e.g. A-13, B-15, D-01"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 text-white font-mono text-sm tracking-wider outline-none transition-all"
            />
            <p className="text-[11px] text-slate-500 mt-1">Must be unique across the facility</p>
          </div>

          {/* Size Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
              Slot Size Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['SMALL', 'MEDIUM', 'LARGE'] as SlotSize[]).map((sz) => (
                <button
                  type="button"
                  key={sz}
                  onClick={() => setSize(sz)}
                  className={`py-2 px-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1 transition-all ${
                    size === sz
                      ? sz === 'SMALL'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-lg shadow-emerald-500/20'
                        : sz === 'MEDIUM'
                        ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-lg shadow-blue-500/20'
                        : 'bg-purple-500/20 border-purple-400 text-purple-300 shadow-lg shadow-purple-500/20'
                      : 'bg-slate-900/60 border-slate-700/80 text-slate-400 hover:text-white hover:border-slate-600'
                  }`}
                >
                  <span>{sz}</span>
                  <span className="text-[10px] font-normal opacity-80">
                    {sz === 'SMALL' ? 'Bike/Hatch' : sz === 'MEDIUM' ? 'Sedan/SUV' : 'Bus/Truck'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Floor & Row Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Floor Level
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={floorNumber}
                onChange={(e) => setFloorNumber(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 text-white font-mono text-xs outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Bay / Row #
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={rowNumber}
                onChange={(e) => setRowNumber(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 text-white font-mono text-xs outline-none"
              />
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
              Visual Preview:
            </span>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#080D1A] border border-cyan-500/30">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono font-black text-white">{slotId || '???'}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-cyan-300 border border-blue-400/30">
                  {size}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Floor {floorNumber} • Row {rowNumber}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-black shadow-lg shadow-cyan-600/30 transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Creating...' : 'Create Slot'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
