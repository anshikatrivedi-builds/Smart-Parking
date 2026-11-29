import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Car,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  MapPin,
  ShieldAlert,
  Wrench,
  DollarSign,
  Maximize2,
  X,
  Compass,
  Building2,
  TrendingUp,
  Activity,
  Zap,
  Radio,
  LayoutGrid,
  Map,
  ArrowUp,
  ArrowDown,
  PlusCircle,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { Slot, SlotSize, SlotStatusType } from '../types';
import { api } from '../api';
import { sound } from '../services/audioService';
import { AddSlotModal } from '../components/AddSlotModal';

interface LiveParkingPageProps {
  slots: Slot[];
  currencySymbol: string;
  onSelectSlot: (slot: Slot) => void;
  onNavigate: (page: string) => void;
  onRefresh?: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.02,
    },
  },
};

const slotItemVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.2 },
  },
};

export const LiveParkingPage: React.FC<LiveParkingPageProps> = ({
  slots,
  currencySymbol,
  onSelectSlot,
  onNavigate,
  onRefresh,
}) => {
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [floorFilter, setFloorFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'GRID' | 'BLUEPRINT'>('GRID');
  const [addSlotModalOpen, setAddSlotModalOpen] = useState(false);

  const handleClearAllVehicles = async () => {
    if (window.confirm('Clear all parked vehicles? All slots will become AVAILABLE (0 parked cars).')) {
      try {
        await api.clearAllVehicles();
        sound.playPaymentChime();
        if (onRefresh) onRefresh();
      } catch (err: any) {
        alert(err?.message || 'Failed to clear vehicles');
      }
    }
  };

  const filteredSlots = slots.filter((slot) => {
    if (sizeFilter !== 'ALL' && slot.size !== sizeFilter) return false;
    if (statusFilter === 'AVAILABLE' && slot.status !== 'AVAILABLE') return false;
    if (statusFilter === 'OCCUPIED' && slot.status !== 'OCCUPIED') return false;
    if (statusFilter === 'MAINTENANCE' && slot.status !== 'MAINTENANCE') return false;
    if (statusFilter === 'OVERSTAY' && !slot.isOverstay) return false;
    if (floorFilter !== 'ALL' && String(slot.floor_number) !== floorFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSlot = slot.slot_id.toLowerCase().includes(q);
      const matchReg = slot.vehicle_reg?.toLowerCase().includes(q);
      const matchOwner = slot.owner_name?.toLowerCase().includes(q);
      if (!matchSlot && !matchReg && !matchOwner) return false;
    }

    return true;
  });

  const totalSlots = slots.length;
  const occupiedCount = slots.filter((s) => s.status === 'OCCUPIED').length;
  const availableCount = slots.filter((s) => s.status === 'AVAILABLE').length;
  const overstayCount = slots.filter((s) => s.isOverstay).length;
  const occupancyRate = totalSlots > 0 ? Math.round((occupiedCount / totalSlots) * 100) : 0;

  // Split bays for architectural blueprint (left wing / right wing)
  const leftWingSlots = filteredSlots.filter((_, idx) => idx % 2 === 0);
  const rightWingSlots = filteredSlots.filter((_, idx) => idx % 2 !== 0);

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics Bar */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-3xl bg-gradient-to-r from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-blue-500/25 shadow-xl backdrop-blur-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-semibold mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>INTERACTIVE SMART MATRIX &amp; BLUEPRINT</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Car className="w-6 h-6 text-cyan-400" />
            Live Parking Lot Grid &amp; Bays
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Real-time visual occupancy matrix showing architectural road lanes, ultrasonic sensor telemetry, vehicle plate readings, and overstay meters.
          </p>
        </div>

        {/* Live Counters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono font-bold text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" />
            <span>Open: {availableCount}</span>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-blue-500/10 border border-blue-500/25 text-xs font-mono font-bold text-blue-400">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
            <span>Parked: {occupiedCount}</span>
          </div>
          {overstayCount > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono font-bold saas-glow-rose">
              <ShieldAlert className="w-4 h-4 text-rose-400 animate-pulse" />
              <span>Overstay: {overstayCount}</span>
            </div>
          )}
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-800/80 border border-slate-700 text-xs font-mono text-slate-300 font-bold">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <span>Load: {occupancyRate}%</span>
          </div>
        </div>
      </motion.div>

      {/* Filter and View Mode Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="p-4 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl backdrop-blur-xl flex flex-wrap items-center justify-between gap-3"
      >
        {/* Search Input */}
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Slot ID, Plate, or Driver..."
            className="w-full pl-10 pr-9 py-2 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* View Mode Toggle: Grid Matrix vs Blueprint Layout */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-2xl border-2 border-cyan-500/40 shadow-lg shadow-cyan-500/10 text-xs font-mono">
          <button
            onClick={() => setViewMode('GRID')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
              viewMode === 'GRID'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Bay Matrix</span>
          </button>
          <button
            onClick={() => setViewMode('BLUEPRINT')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
              viewMode === 'BLUEPRINT'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/40'
                : 'text-slate-400 hover:text-cyan-300'
            }`}
          >
            <Map className="w-4 h-4 text-cyan-300" />
            <span>Blueprint Layout</span>
          </button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 text-xs">
            {['ALL', 'AVAILABLE', 'OCCUPIED', 'OVERSTAY', 'MAINTENANCE'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-all ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Size Filter */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 text-xs font-mono">
            {['ALL', 'SMALL', 'MEDIUM', 'LARGE'].map((sz) => (
              <button
                key={sz}
                onClick={() => setSizeFilter(sz)}
                className={`px-2 py-1 rounded-xl text-[11px] font-bold transition-all ${
                  sizeFilter === sz
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Floor Tabs */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 text-xs font-mono">
            {[
              { id: 'ALL', label: 'All Levels' },
              { id: '1', label: 'L1' },
              { id: '2', label: 'L2' },
              { id: '3', label: 'L3' },
            ].map((fl) => (
              <button
                key={fl.id}
                onClick={() => setFloorFilter(fl.id)}
                className={`px-2 py-1 rounded-xl text-[11px] font-bold transition-all ${
                  floorFilter === fl.id
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {fl.label}
              </button>
            ))}
          </div>

          {/* Dynamic Slot Operations */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAddSlotModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-600/30 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              title="Create custom parking slot"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Add Slot</span>
            </button>
            <button
              onClick={handleClearAllVehicles}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 border border-slate-700 text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              title="Clear all parked vehicles (empty lot with 0 cars)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Empty Lot</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* RENDER VIEW: BLUEPRINT SCHEMATIC vs GRID MATRIX */}
      {viewMode === 'BLUEPRINT' ? (
        <div className="p-6 rounded-3xl bg-[#090E1A]/95 border border-cyan-500/30 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          {/* Blueprint Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                <Map className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white tracking-wide">
                  Architectural Garage Blueprint — Level {floorFilter === 'ALL' ? '1-3 Combined' : floorFilter}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Scale 1:50 • Dual Inflow/Outflow Thoroughfare with Angled Bays &amp; Ultrasonic Transceivers
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Ultrasonic Sensor Range: 30-45cm (Occupied) / 220cm (Clear)
              </span>
            </div>
          </div>

          {/* Blueprint Spatial Floor Layout */}
          <div className="relative bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-8 overflow-x-auto min-w-[720px]">
            {/* Top Road Corridor: Entry Gate A & Inflow Lane */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold text-xs border border-emerald-500/40">
                  GATE A (ENTRY)
                </span>
                <span className="text-xs font-mono text-cyan-400 flex items-center gap-1 font-bold">
                  <ArrowUp className="w-4 h-4 text-emerald-400 animate-bounce" />
                  NORTHBOUND INFLOW LANE 01
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Max Clearance: 2.4 Meters • Speed Limit: 10 km/h
              </div>
            </div>

            {/* Left Wing Bays */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                NORTH CORRIDOR — WING A PARKING BAYS
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                {leftWingSlots.map((slot) => {
                  const isOcc = slot.status === 'OCCUPIED';
                  const isMaint = slot.status === 'MAINTENANCE';
                  return (
                    <div
                      key={slot.slot_id}
                      onClick={() => onSelectSlot(slot)}
                      className={`p-3 rounded-xl border text-center cursor-pointer transition-all hover:scale-105 select-none relative ${
                        isOcc
                          ? slot.isOverstay
                            ? 'bg-rose-950/40 border-rose-500 text-rose-300'
                            : 'bg-blue-950/40 border-cyan-500 text-white'
                          : isMaint
                          ? 'bg-amber-950/30 border-amber-500 text-amber-300'
                          : 'bg-emerald-950/30 border-emerald-500/60 text-emerald-300'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono mb-1">
                        <span className="font-bold">{slot.slot_id}</span>
                        <span className="text-[9px] opacity-75">{slot.size[0]}</span>
                      </div>
                      {isOcc ? (
                        <div>
                          <Car className="w-4 h-4 mx-auto my-0.5 text-cyan-400" />
                          <span className="text-[9px] font-mono block truncate font-bold text-white">
                            {slot.vehicle_reg ? slot.vehicle_reg.split('-').slice(-2).join('-') : 'PARKED'}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[10px] font-mono font-bold text-emerald-400 py-1">
                          OPEN
                        </div>
                      )}
                      <div className="mt-1 pt-1 border-t border-slate-800 text-[8px] font-mono text-slate-400 flex justify-between">
                        <span>US:</span>
                        <span className={isOcc ? 'text-amber-400' : 'text-emerald-400'}>
                          {isOcc ? '34cm' : '220cm'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Central Two-Way Road Thoroughfare with Yellow Road Lines */}
            <div className="h-16 bg-[#0E1526] rounded-xl border-y-2 border-dashed border-yellow-500/50 flex items-center justify-around px-6 relative">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="text-yellow-400 font-bold">▲ ▲ ▲</span>
                <span>CENTRAL ACCESS THOROUGHFARE (TWO-WAY DRIVEWAY)</span>
                <span className="text-yellow-400 font-bold">▼ ▼ ▼</span>
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/50 px-2.5 py-0.5 rounded border border-cyan-800/40">
                SURVEILLANCE CAM-03 ACTIVE
              </span>
            </div>

            {/* Right Wing Bays */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                SOUTH CORRIDOR — WING B PARKING BAYS
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                {rightWingSlots.map((slot) => {
                  const isOcc = slot.status === 'OCCUPIED';
                  const isMaint = slot.status === 'MAINTENANCE';
                  return (
                    <div
                      key={slot.slot_id}
                      onClick={() => onSelectSlot(slot)}
                      className={`p-3 rounded-xl border text-center cursor-pointer transition-all hover:scale-105 select-none relative ${
                        isOcc
                          ? slot.isOverstay
                            ? 'bg-rose-950/40 border-rose-500 text-rose-300'
                            : 'bg-blue-950/40 border-cyan-500 text-white'
                          : isMaint
                          ? 'bg-amber-950/30 border-amber-500 text-amber-300'
                          : 'bg-emerald-950/30 border-emerald-500/60 text-emerald-300'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-mono mb-1">
                        <span className="font-bold">{slot.slot_id}</span>
                        <span className="text-[9px] opacity-75">{slot.size[0]}</span>
                      </div>
                      {isOcc ? (
                        <div>
                          <Car className="w-4 h-4 mx-auto my-0.5 text-cyan-400" />
                          <span className="text-[9px] font-mono block truncate font-bold text-white">
                            {slot.vehicle_reg ? slot.vehicle_reg.split('-').slice(-2).join('-') : 'PARKED'}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[10px] font-mono font-bold text-emerald-400 py-1">
                          OPEN
                        </div>
                      )}
                      <div className="mt-1 pt-1 border-t border-slate-800 text-[8px] font-mono text-slate-400 flex justify-between">
                        <span>US:</span>
                        <span className={isOcc ? 'text-amber-400' : 'text-emerald-400'}>
                          {isOcc ? '38cm' : '215cm'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Road Corridor: Exit Gate B & Outflow Lane */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold text-xs border border-amber-500/40">
                  GATE B (TOLL EXIT)
                </span>
                <span className="text-xs font-mono text-amber-400 flex items-center gap-1 font-bold">
                  <ArrowDown className="w-4 h-4 text-amber-400 animate-bounce" />
                  SOUTHBOUND OUTFLOW TOLL LANE 02
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Fastag RFID &amp; UPI Automated Payment Booth Active
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Grid of Interactive Architectural Parking Slot Cards */
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5"
        >
          <AnimatePresence>
            {filteredSlots.map((slot) => {
              const isOccupied = slot.status === 'OCCUPIED';
              const isMaintenance = slot.status === 'MAINTENANCE';

              return (
                <motion.div
                  key={slot.slot_id}
                  variants={slotItemVariants}
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectSlot(slot)}
                  className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer select-none group relative overflow-hidden flex flex-col justify-between min-h-[180px] parking-bay saas-card ${
                    isOccupied
                      ? slot.isOverstay
                        ? 'bg-rose-950/30 border-rose-500/60 hover:border-rose-400 saas-glow-rose'
                        : 'bg-[#0E1526]/90 border-slate-700/80 hover:border-cyan-500/80 shadow-lg shadow-blue-950/20'
                      : isMaintenance
                      ? 'bg-amber-950/25 border-amber-500/40 opacity-80'
                      : 'bg-[#091C16]/70 border-emerald-500/40 hover:border-emerald-400/90 shadow-md shadow-emerald-950/30'
                  }`}
                >
                  {/* Top Header: Slot ID & Size Pill */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isOccupied
                            ? slot.isOverstay
                              ? 'bg-rose-500 animate-ping'
                              : 'bg-rose-500'
                            : isMaintenance
                            ? 'bg-amber-400'
                            : 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                        }`}
                      />
                      <span className="font-mono text-sm font-black text-white tracking-wider">
                        {slot.slot_id}
                      </span>
                    </div>

                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold tracking-wider ${
                        slot.size === 'SMALL'
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : slot.size === 'MEDIUM'
                          ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {slot.size}
                    </span>
                  </div>

                  {/* Center Content: Vehicle Details or Available Badge */}
                  {isOccupied ? (
                    <div className="my-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{slot.vehicle_type}</span>
                        <Car
                          className={`w-4 h-4 ${
                            slot.isOverstay ? 'text-rose-400 animate-pulse' : 'text-cyan-400'
                          }`}
                        />
                      </div>
                      <div className="bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800 text-center">
                        <p className="font-mono font-black text-xs text-white tracking-widest truncate">
                          {slot.vehicle_reg}
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate text-center">
                        {slot.owner_name || 'Driver'}
                      </p>
                    </div>
                  ) : isMaintenance ? (
                    <div className="my-auto text-center py-2">
                      <Wrench className="w-5 h-5 text-amber-400 mx-auto mb-1 animate-pulse" />
                      <span className="text-[10px] font-mono font-bold text-amber-300">
                        MAINTENANCE
                      </span>
                    </div>
                  ) : (
                    <div className="my-auto text-center py-2 space-y-1">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-mono font-black text-emerald-400 tracking-wider block">
                        AVAILABLE
                      </span>
                      <span className="text-[9px] text-emerald-400/70 font-mono">
                        Ready for allocation
                      </span>
                    </div>
                  )}

                  {/* Ultrasonic Sensor & Duration Footer */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[10px] font-mono">
                    <div className="flex items-center justify-between text-[9px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Radio className="w-2.5 h-2.5 text-cyan-400" />
                        <span>SEN:</span>
                      </span>
                      <span className={isOccupied ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                        {isOccupied ? '34cm' : '220cm'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      {isOccupied ? (
                        <>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3 text-slate-500" />
                            {Math.floor(slot.durationMinutes / 60)}h {slot.durationMinutes % 60}m
                          </span>
                          <span className="font-bold text-emerald-400">
                            {currencySymbol}{slot.estimatedFee.toFixed(0)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-500">Floor {slot.floor_number}</span>
                          <span className="text-cyan-400 font-semibold">{currencySymbol}20/hr</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Overstay Warning Ping */}
                  {slot.isOverstay && (
                    <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Add Slot Modal */}
      <AddSlotModal
        isOpen={addSlotModalOpen}
        onClose={() => setAddSlotModalOpen(false)}
        onSuccess={() => {
          if (onRefresh) onRefresh();
        }}
        existingSlotCount={slots.length}
      />
    </div>
  );
};
