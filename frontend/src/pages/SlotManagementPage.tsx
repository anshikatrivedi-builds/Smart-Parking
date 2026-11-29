import React, { useState } from 'react';
import {
  Grid,
  PlusCircle,
  Wrench,
  Trash2,
  Maximize2,
  Cpu,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Search,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { api } from '../api';
import { ExpansionResponse, Slot, SlotSize } from '../types';

interface SlotManagementPageProps {
  slots: Slot[];
  onRefreshSlots: () => void;
  currencySymbol: string;
}

export const SlotManagementPage: React.FC<SlotManagementPageProps> = ({
  slots,
  onRefreshSlots,
  currencySymbol,
}) => {
  const [search, setSearch] = useState('');
  const [sizeFilter, setSizeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Add slot modal
  const [addSlotOpen, setAddSlotOpen] = useState(false);
  const [newSlotId, setNewSlotId] = useState('');
  const [newSlotSize, setNewSlotSize] = useState<SlotSize>('MEDIUM');
  const [newFloor, setNewFloor] = useState(1);
  const [newRow, setNewRow] = useState(1);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Dynamic Expansion state
  const [additionalSlots, setAdditionalSlots] = useState(6);
  const [expandLoading, setExpandLoading] = useState(false);
  const [expansionResult, setExpansionResult] = useState<ExpansionResponse | null>(null);
  const [expandError, setExpandError] = useState<string | null>(null);

  // Delete/Action messages
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredSlots = slots.filter((slot) => {
    if (sizeFilter !== 'ALL' && slot.size !== sizeFilter) return false;
    if (statusFilter !== 'ALL' && slot.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        slot.slot_id.toLowerCase().includes(q) ||
        slot.vehicle_reg?.toLowerCase().includes(q) ||
        slot.size.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (!newSlotId.trim()) {
      setAddError('Slot ID is required.');
      return;
    }

    setAddLoading(true);
    try {
      await api.addSlot({
        slotId: newSlotId.trim().toUpperCase(),
        size: newSlotSize,
        floorNumber: newFloor,
        rowNumber: newRow,
      });
      setAddSlotOpen(false);
      setNewSlotId('');
      setActionMessage(`Slot ${newSlotId.toUpperCase()} created successfully.`);
      onRefreshSlots();
    } catch (err: any) {
      setAddError(err.message || 'Failed to add slot.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId: string, isOccupied: boolean) => {
    setActionError(null);
    setActionMessage(null);

    if (isOccupied) {
      setActionError(`Cannot delete Slot ${slotId}: Slot is currently occupied. Settle vehicle exit first.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to permanently delete slot ${slotId}?`)) {
      return;
    }

    try {
      await api.deleteSlot(slotId);
      setActionMessage(`Slot ${slotId} deleted successfully.`);
      onRefreshSlots();
    } catch (err: any) {
      setActionError(err.message || `Failed to delete slot ${slotId}.`);
    }
  };

  const handleToggleMaintenance = async (slotId: string) => {
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await api.toggleMaintenance(slotId);
      setActionMessage(`Slot ${slotId} is now ${res.status}.`);
      onRefreshSlots();
    } catch (err: any) {
      setActionError(err.message || `Failed to toggle maintenance for ${slotId}.`);
    }
  };

  const handleDynamicExpansion = async () => {
    setExpandError(null);
    setExpansionResult(null);
    setExpandLoading(true);

    try {
      const res = await api.expandParkingLot(additionalSlots);
      setExpansionResult(res);
      onRefreshSlots();
    } catch (err: any) {
      setExpandError(err.message || 'Dynamic expansion failed.');
    } finally {
      setExpandLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Title & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 rounded-3xl bg-[#111827]/80 border border-slate-800">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Grid className="w-5 h-5 text-blue-400" />
            Parking Slot Management & Facility Configuration
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure slots, toggle maintenance bays, and dynamically expand facility capacity in C using <code className="text-cyan-300 font-mono">realloc()</code>.
          </p>
        </div>

        <button
          onClick={() => setAddSlotOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Single Slot</span>
        </button>
      </div>

      {/* Dynamic Memory Expansion Card (C realloc() demonstration) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-[#111827] border border-cyan-500/30 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono font-semibold mb-1">
              <Cpu className="w-3.5 h-3.5" />
              <span>C SYLLABUS CORE: DYNAMIC ARRAY RESIZING</span>
            </div>
            <h3 className="text-lg font-bold text-white tracking-wide">
              Dynamic Parking Lot Expansion via C Engine <span className="font-mono text-cyan-300">realloc()</span>
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
              Demonstrates safe dynamic reallocation of heap memory. The C engine calls <code className="text-cyan-300 font-mono">realloc(lot-&gt;slots, newCapacity * sizeof(Slot))</code>, preserving existing slots and updating memory pointers.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
              <span className="text-xs text-slate-400">Add Slots:</span>
              <select
                value={additionalSlots}
                onChange={(e) => setAdditionalSlots(Number(e.target.value))}
                className="bg-transparent text-white font-mono text-xs font-bold focus:outline-none"
              >
                <option value={3}>+3 Slots</option>
                <option value={6}>+6 Slots</option>
                <option value={9}>+9 Slots</option>
                <option value={15}>+15 Slots</option>
              </select>
            </div>

            <button
              onClick={handleDynamicExpansion}
              disabled={expandLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/30 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              {expandLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>Reallocating Memory...</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span>Expand via realloc()</span>
                </>
              )}
            </button>
          </div>
        </div>

        {expandError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            {expandError}
          </div>
        )}

        {/* Dynamic Memory Details if expansion executed */}
        {expansionResult && (
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 space-y-3 font-mono text-xs animate-in fade-in">
            <div className="flex items-center justify-between text-cyan-300 font-bold border-b border-slate-800 pb-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Heap Reallocation Successful
              </span>
              <span className="text-slate-400 font-normal">
                New Capacity: <span className="text-white font-bold">{expansionResult.dynamicMemory.newCapacity} slots</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
              <div>
                <span className="text-slate-500 block">Old Heap Address:</span>
                <span className="text-amber-400">{expansionResult.dynamicMemory.oldMemoryAddress || '0x008F37E8'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">New Heap Address:</span>
                <span className="text-emerald-400">{expansionResult.dynamicMemory.newMemoryAddress || '0x008F6DE0'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Heap Block Relocated:</span>
                <span className={expansionResult.dynamicMemory.heapBlockRelocated ? 'text-cyan-400 font-bold' : 'text-slate-300'}>
                  {expansionResult.dynamicMemory.heapBlockRelocated ? 'YES (Moved to new heap page)' : 'NO (Expanded in-place)'}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 font-sans italic">
              All existing occupied slots, timestamps, and pointer mappings were safely preserved across dynamic memory reallocation.
            </p>
          </div>
        )}
      </div>

      {/* Alert Notices */}
      {actionMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-400 hover:text-white">✕</button>
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-rose-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Filter and Search Controls */}
      <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search slot ID or size..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'AVAILABLE', 'OCCUPIED', 'MAINTENANCE'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === st ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'SMALL', 'MEDIUM', 'LARGE'].map((sz) => (
              <button
                key={sz}
                onClick={() => setSizeFilter(sz)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  sizeFilter === sz ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Slots Table */}
      <div className="rounded-3xl bg-[#111827]/80 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Slot ID</th>
                <th className="py-3.5 px-4">Size</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Assigned Vehicle</th>
                <th className="py-3.5 px-4">Occupancy Duration</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredSlots.map((slot) => {
                const isOccupied = slot.status === 'OCCUPIED';
                const isMaint = slot.status === 'MAINTENANCE';

                return (
                  <tr key={slot.slot_id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white tracking-wide">
                      {slot.slot_id}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          slot.size === 'SMALL'
                            ? 'bg-blue-500/20 text-blue-400'
                            : slot.size === 'MEDIUM'
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        {slot.size}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-sans">
                      Floor {slot.floor_number}, Row {slot.row_number}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isOccupied
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : isMaint
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isOccupied ? 'bg-rose-500' : isMaint ? 'bg-amber-400' : 'bg-emerald-400'
                          }`}
                        />
                        {slot.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-sans">
                      {isOccupied ? (
                        <div>
                          <span className="font-mono font-bold text-white text-xs">{slot.vehicle_reg}</span>
                          <span className="text-[10px] text-slate-400 block">{slot.vehicle_type}</span>
                        </div>
                      ) : (
                        <span className="text-slate-600 font-mono">None</span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-sans text-slate-300">
                      {isOccupied ? (
                        <div>
                          <span>{Math.floor(slot.durationMinutes / 60)}h {slot.durationMinutes % 60}m</span>
                          {slot.isOverstay && (
                            <span className="text-[10px] text-rose-400 font-bold block">Overstay Active</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-600 font-mono">--</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleMaintenance(slot.slot_id)}
                          disabled={isOccupied}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title={isMaint ? 'Restore Slot' : 'Put Under Maintenance'}
                        >
                          <Wrench className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteSlot(slot.slot_id, isOccupied)}
                          disabled={isOccupied}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title={isOccupied ? 'Cannot delete occupied slot' : 'Delete Slot'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Single Slot Modal */}
      {addSlotOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-bold text-white text-base mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-blue-400" />
              Add Single Parking Slot
            </h3>

            {addError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs mb-4">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddSlot} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-300 font-semibold mb-1">Slot ID *</label>
                <input
                  type="text"
                  value={newSlotId}
                  onChange={(e) => setNewSlotId(e.target.value.toUpperCase())}
                  placeholder="e.g. D-01"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 font-semibold mb-1">Slot Size *</label>
                <select
                  value={newSlotSize}
                  onChange={(e) => setNewSlotSize(e.target.value as SlotSize)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="SMALL">SMALL (Bikes & Hatchbacks)</option>
                  <option value="MEDIUM">MEDIUM (Sedans & Compact SUVs)</option>
                  <option value="LARGE">LARGE (Full SUVs, Vans, Buses)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Floor Level</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newFloor}
                    onChange={(e) => setNewFloor(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Row / Bay</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newRow}
                    onChange={(e) => setNewRow(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAddSlotOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/30"
                >
                  {addLoading ? 'Creating...' : 'Create Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
