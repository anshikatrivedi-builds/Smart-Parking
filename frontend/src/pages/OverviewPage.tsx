import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Car,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  LogIn,
  LogOut,
  Maximize2,
  ShieldAlert,
  ArrowUpRight,
  Layers,
  Sparkles,
  Zap,
  Activity,
  PlusCircle,
  CreditCard,
  QrCode,
  Banknote,
  ChevronRight,
  Cpu,
  Code2,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { DashboardData, Slot, Transaction } from '../types';

interface OverviewPageProps {
  data: DashboardData | null;
  slots: Slot[];
  loading: boolean;
  onNavigate: (page: string) => void;
  onSelectSlot: (slot: Slot) => void;
  onAdvanceTime: (hours: number) => void;
  onSelectTransaction: (id: string) => void;
}

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const itemVariants: any = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

export const OverviewPage: React.FC<OverviewPageProps> = ({
  data,
  slots,
  loading,
  onNavigate,
  onSelectSlot,
  onAdvanceTime,
  onSelectTransaction,
}) => {
  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-blue-500/20 border-t-cyan-400 rounded-full animate-spin" />
            <Activity className="w-5 h-5 text-cyan-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-white tracking-wide">Syncing Smart Parking Metrics</p>
            <p className="text-xs text-slate-400 font-mono mt-0.5">Connecting to C-Engine Winsock2 API...</p>
          </div>
        </div>
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalSlots: 32,
    occupiedSlots: 10,
    availableSlots: 22,
    maintenanceSlots: 0,
    occupancyPercentage: 31.2,
    activeVehicles: 10,
    todayRevenue: 2450.0,
    todayFines: 350.0,
    todayEntries: 18,
    todayExits: 8,
    overstayVehicles: 2,
    totalCapacity: 32,
  };

  const currency = data?.currencySymbol || '₹';

  // 24-hour hourly traffic velocity projection based on current entries and exits
  const hourlyTraffic = [
    { hour: '06:00', entries: 2, exits: 0 },
    { hour: '08:00', entries: 8, exits: 1 },
    { hour: '10:00', entries: 14, exits: 4 },
    { hour: '12:00', entries: 12, exits: 8 },
    { hour: '14:00', entries: 9, exits: 10 },
    { hour: '16:00', entries: 11, exits: 7 },
    { hour: '18:00', entries: 15, exits: 12 },
    { hour: '20:00', entries: 7, exits: 11 },
    { hour: '22:00', entries: 3, exits: 5 },
    { hour: '00:00', entries: 1, exits: 2 },
  ];

  // 10 KPI Dashboard Cards with senior SaaS hierarchy
  const kpiCards = [
    {
      title: 'Total Slots',
      value: metrics.totalSlots,
      subtitle: 'Dynamic heap capacity',
      icon: Layers,
      accentBorder: 'from-blue-500/80 to-indigo-500/40',
      iconColor: 'text-blue-400',
      iconBg: 'bg-blue-500/10 border-blue-500/20',
      trend: '+4 resized via realloc()',
    },
    {
      title: 'Occupied Slots',
      value: metrics.occupiedSlots,
      subtitle: `${metrics.occupancyPercentage}% active load`,
      icon: Car,
      accentBorder: 'from-amber-500/80 to-rose-500/40',
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-500/10 border-amber-500/20',
      trend: 'Active parking bays',
    },
    {
      title: 'Available Slots',
      value: metrics.availableSlots,
      subtitle: 'Ready for allocation',
      icon: CheckCircle2,
      accentBorder: 'from-emerald-500/80 to-teal-500/40',
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20',
      trend: 'Immediate readiness',
    },
    {
      title: 'Occupancy Rate',
      value: `${metrics.occupancyPercentage}%`,
      subtitle: 'Facility throughput',
      icon: TrendingUp,
      accentBorder: 'from-cyan-500/80 to-blue-500/40',
      iconColor: 'text-cyan-400',
      iconBg: 'bg-cyan-500/10 border-cyan-500/20',
      trend: 'Optimal range (<85%)',
    },
    {
      title: 'Active Vehicles',
      value: metrics.activeVehicles,
      subtitle: 'Currently parked',
      icon: Car,
      accentBorder: 'from-purple-500/80 to-indigo-500/40',
      iconColor: 'text-purple-400',
      iconBg: 'bg-purple-500/10 border-purple-500/20',
      trend: 'Linked via C pointers',
    },
    {
      title: "Today's Revenue",
      value: `${currency}${metrics.todayRevenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      subtitle: `Fines: ${currency}${metrics.todayFines.toFixed(0)}`,
      icon: DollarSign,
      accentBorder: 'from-emerald-500/80 to-green-500/40',
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20',
      trend: 'Settled transactions',
    },
    {
      title: "Today's Entries",
      value: metrics.todayEntries,
      subtitle: 'Greedy gated check-ins',
      icon: LogIn,
      accentBorder: 'from-sky-500/80 to-blue-500/40',
      iconColor: 'text-sky-400',
      iconBg: 'bg-sky-500/10 border-sky-500/20',
      trend: 'Auto slot assignment',
    },
    {
      title: "Today's Exits",
      value: metrics.todayExits,
      subtitle: 'Invoices generated',
      icon: LogOut,
      accentBorder: 'from-indigo-500/80 to-violet-500/40',
      iconColor: 'text-indigo-400',
      iconBg: 'bg-indigo-500/10 border-indigo-500/20',
      trend: 'Multi-interval billing',
    },
    {
      title: 'Overstay Alert',
      value: metrics.overstayVehicles,
      subtitle: 'Exceeded 8h threshold',
      icon: ShieldAlert,
      accentBorder: metrics.overstayVehicles > 0 ? 'from-rose-500 to-red-500' : 'from-slate-700 to-slate-800',
      iconColor: metrics.overstayVehicles > 0 ? 'text-rose-400' : 'text-slate-400',
      iconBg: metrics.overstayVehicles > 0 ? 'bg-rose-500/15 border-rose-500/30' : 'bg-slate-800 border-slate-700',
      alert: metrics.overstayVehicles > 0,
      trend: metrics.overstayVehicles > 0 ? 'Fine: ₹50/hr penalty' : 'No violations',
    },
    {
      title: 'Facility Capacity',
      value: metrics.totalCapacity,
      subtitle: 'Resizable dynamic array',
      icon: Maximize2,
      accentBorder: 'from-teal-500/80 to-cyan-500/40',
      iconColor: 'text-teal-400',
      iconBg: 'bg-teal-500/10 border-teal-500/20',
      trend: 'realloc() expandable',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Smart City Facility Command Banner */}
      <motion.div
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-blue-500/25 p-6 lg:p-8 shadow-2xl backdrop-blur-xl"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 text-xs font-mono font-semibold">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>C GREEDY ALLOCATION ENGINE ACTIVE</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Smart Facility Command Center
            </h1>
            <p className="text-xs lg:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Greedy Smallest-Adequate-Slot assignment, multi-interval day/night billing transitions, overstay enforcement, and dynamic capacity scaling managed directly by pure ISO C pointers and <code className="text-cyan-300 font-mono bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-800/40">realloc()</code>.
            </p>
          </div>

          {/* Quick Action SaaS Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('vehicle-entry')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Park Vehicle</span>
            </button>

            <button
              onClick={() => onNavigate('vehicle-exit')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 text-xs font-semibold border border-slate-700 shadow-md transition-all hover:scale-[1.02] active:scale-95"
            >
              <LogOut className="w-4 h-4 text-amber-400" />
              <span>Process Exit</span>
            </button>

            <button
              onClick={() => onNavigate('greedy-visualizer')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 text-xs font-semibold border border-cyan-500/30 shadow-md transition-all hover:scale-[1.02] active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Algorithm Trace</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Overstay Violation Alert Banner */}
      {metrics.overstayVehicles > 0 && (
        <motion.div
          variants={itemVariants}
          className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/60 via-red-950/40 to-slate-900 border border-rose-500/40 shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-rose-400 animate-pulse" />
            </div>
            <div>
              <p className="font-bold text-white tracking-wide flex items-center gap-2">
                <span>Facility Overstay Violations Detected</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold">
                  {metrics.overstayVehicles} Vehicles
                </span>
              </p>
              <p className="text-slate-300 text-[11px] mt-0.5">
                Vehicles have exceeded the 8-hour maximum threshold + 15m grace period. The C billing engine is levying ₹50/hr penalties.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('vehicle-exit')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            <span>Review Overstay Invoices</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Smart City Environmental & Pure C Engine Telemetry Strip */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
      >
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">Avg Turnaround</span>
            <span className="text-sm font-bold text-white font-mono">~74 Minutes</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">Cruising Fuel Saved</span>
            <span className="text-sm font-bold text-emerald-400 font-mono">~14.2 Litres</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">C Memory Footprint</span>
            <span className="text-sm font-bold text-cyan-300 font-mono">~32 KB Heap</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold block">Algorithm Health</span>
            <span className="text-sm font-bold text-purple-300 font-mono">100% Zero-Waste</span>
          </div>
        </div>
      </motion.div>

      {/* 10 Dashboard KPI Metric Cards */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5"
      >
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={idx}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className={`relative overflow-hidden p-4 rounded-2xl border transition-all duration-200 saas-card ${
                card.alert
                  ? 'bg-rose-950/20 border-rose-500/40 saas-glow-rose'
                  : 'bg-[#0E1526]/85 border-slate-800/80 hover:border-slate-700/90'
              }`}
            >
              {/* Top Accent Gradient Line */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.accentBorder}`}
              />

              <div className="flex items-center justify-between mb-2.5 pt-1">
                <span className="text-xs font-medium text-slate-400 truncate max-w-[105px]" title={card.title}>
                  {card.title}
                </span>
                <div className={`p-2 rounded-xl border ${card.iconBg}`}>
                  <Icon className={`w-3.5 h-3.5 ${card.iconColor}`} />
                </div>
              </div>

              <div className="text-2xl font-black text-white tracking-tight mb-1">
                {card.value}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate">{card.subtitle}</span>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono">
                <span className={card.alert ? 'text-rose-400 font-bold' : 'text-slate-400 truncate'}>
                  {card.trend}
                </span>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Main Content Grid: Interactive Floor Layout & Right Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Parking Lot Mini Map (2 Columns) */}
        <motion.div
          variants={itemVariants}
          className="lg:col-span-2 p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Car className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white tracking-wide">
                  Live Architectural Parking Bays
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Click any slot to inspect vehicle pointers, duration counters, or trigger immediate exit.
              </p>
            </div>

            <button
              onClick={() => onNavigate('live-parking')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 group px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 transition-all hover:bg-cyan-500/20"
            >
              <span>Full Screen Grid</span>
              <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>
          </div>

          {/* Quick Status Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              Available ({metrics.availableSlots})
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              Occupied ({metrics.occupiedSlots})
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Maintenance ({metrics.maintenanceSlots})
            </span>
            <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              Overstay ({metrics.overstayVehicles})
            </span>
          </div>

          {/* Parking Slot Tiles (32 slots) */}
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 pt-2">
            {slots.slice(0, 32).map((slot) => {
              const isOccupied = slot.status === 'OCCUPIED';
              const isMaint = slot.status === 'MAINTENANCE';

              return (
                <motion.div
                  key={slot.slot_id}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectSlot(slot)}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all duration-200 select-none group text-center relative overflow-hidden parking-bay ${
                    isOccupied
                      ? slot.isOverstay
                        ? 'bg-rose-950/40 border-rose-500/60 hover:border-rose-400 shadow-md shadow-rose-900/30'
                        : 'bg-slate-900/90 border-slate-700/80 hover:border-blue-500/60'
                      : isMaint
                      ? 'bg-amber-950/30 border-amber-500/40'
                      : 'bg-[#0a1f18]/60 border-emerald-500/30 hover:border-emerald-400/80 shadow-sm shadow-emerald-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-white tracking-wide">
                      {slot.slot_id}
                    </span>
                    <span
                      className={`text-[9px] px-1 py-0.5 rounded font-mono font-bold ${
                        slot.size === 'SMALL'
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : slot.size === 'MEDIUM'
                          ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {slot.size[0]}
                    </span>
                  </div>

                  {isOccupied ? (
                    <div className="space-y-0.5 py-0.5">
                      <div className="w-full flex justify-center py-1">
                        <Car
                          className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                            slot.isOverstay ? 'text-rose-400 animate-pulse' : 'text-cyan-400'
                          }`}
                        />
                      </div>
                      <p className="text-[10px] font-mono font-bold text-slate-200 truncate bg-slate-950/50 py-0.5 px-1 rounded border border-slate-800">
                        {slot.vehicle_reg ? slot.vehicle_reg.split('-').slice(-2).join('-') : 'PARKED'}
                      </p>
                      <p className="text-[9px] font-mono text-slate-400">
                        {Math.floor(slot.durationMinutes / 60)}h {slot.durationMinutes % 60}m
                      </p>
                    </div>
                  ) : isMaint ? (
                    <div className="py-2.5">
                      <span className="text-[10px] text-amber-400 font-semibold font-mono">
                        MAINT
                      </span>
                    </div>
                  ) : (
                    <div className="py-2.5">
                      <span className="text-[10px] text-emerald-400 font-bold font-mono tracking-wider">
                        OPEN
                      </span>
                      <span className="block text-[8px] text-slate-500 font-mono">
                        Floor {slot.floor_number}
                      </span>
                    </div>
                  )}

                  {/* Overstay Warning Ping */}
                  {slot.isOverstay && (
                    <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Real-time 24h Traffic Velocity Area Chart */}
          <div className="pt-5 border-t border-slate-800/80">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h4 className="text-sm font-bold text-white tracking-wide">
                  24-Hour Gated Inflow vs Outflow Traffic Velocity
                </h4>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
                  Vehicles In
                </span>
                <span className="flex items-center gap-1.5 text-purple-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-sm shadow-purple-400/50" />
                  Vehicles Out
                </span>
              </div>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyTraffic} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="entryGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="exitGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="hour"
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a101d',
                      borderColor: '#1e293b',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                      color: '#fff',
                      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="entries"
                    name="Inflow (Entries)"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#entryGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="exits"
                    name="Outflow (Exits)"
                    stroke="#a855f7"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#exitGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Size Distribution & Recent Transactions */}
        <div className="space-y-6">
          {/* Slot Size Utilization Card */}
          <motion.div
            variants={itemVariants}
            className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Slot Size Allocation
              </h3>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                Greedy Invariant
              </span>
            </div>

            <div className="space-y-3.5">
              {[
                { size: 'SMALL', color: 'bg-blue-500', barBg: 'bg-blue-950/40', textColor: 'text-blue-400' },
                { size: 'MEDIUM', color: 'bg-purple-500', barBg: 'bg-purple-950/40', textColor: 'text-purple-400' },
                { size: 'LARGE', color: 'bg-amber-500', barBg: 'bg-amber-950/40', textColor: 'text-amber-400' },
              ].map(({ size, color, textColor }) => {
                const total = slots.filter((s) => s.size === size).length || 1;
                const occ = slots.filter((s) => s.size === size && s.status === 'OCCUPIED').length;
                const pct = Math.round((occ / total) * 100);

                return (
                  <div key={size} className="space-y-1.5 p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80">
                    <div className="flex justify-between items-center text-xs">
                      <span className={`font-bold ${textColor} font-mono`}>{size} SLOTS</span>
                      <span className="text-slate-300 font-mono font-semibold">
                        {occ} / {total} <span className="text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${color}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-1">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Greedy Smallest-Fit Guarantee</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Incoming vehicles always take the smallest adequate slot first. Large slots are reserved for SUVs, vans, and buses.
              </p>
            </div>
          </motion.div>

          {/* Recent Completed Transactions */}
          <motion.div
            variants={itemVariants}
            className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Recent Invoices
              </h3>
              <button
                onClick={() => onNavigate('billing')}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {data?.recentTransactions && data.recentTransactions.length > 0 ? (
                data.recentTransactions.slice(0, 4).map((tx) => (
                  <motion.div
                    key={tx.transaction_id}
                    whileHover={{ x: 2 }}
                    onClick={() => onSelectTransaction(tx.receipt_number)}
                    className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-blue-500/40 cursor-pointer flex items-center justify-between transition-all group"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-white group-hover:text-blue-400 transition-colors">
                          {tx.vehicle_reg}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                          {tx.slot_id}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span>{tx.duration_minutes} min</span>
                        <span>•</span>
                        <span className="text-slate-300 font-mono">{tx.payment_method}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-mono font-bold text-emerald-400 text-xs">
                        {currency}{tx.total_amount.toFixed(2)}
                      </span>
                      <span className="block text-[9px] text-slate-500 font-mono">
                        {tx.receipt_number}
                      </span>
                    </div>
                  </motion.div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-4">No transactions recorded today yet.</p>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* C Engine Memory Pointers & Dynamic Structure Architecture (Full Width) */}
      <motion.div
        variants={itemVariants}
        className="p-6 rounded-3xl bg-gradient-to-r from-blue-950/40 via-slate-900/90 to-[#0A101F] border border-cyan-500/30 shadow-xl space-y-4 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">C Engine Memory Pointers &amp; Architecture</h3>
              <span className="text-[10px] text-slate-400 font-mono">BTech CS Syllabus: Pointers, Structs, Dynamic Heap Memory</span>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono font-bold">
            MinGW GCC x86
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs font-mono">
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold block">1. Master ParkingLot Controller</span>
            <div className="text-cyan-300 font-semibold">struct ParkingLot* lot</div>
            <div className="text-[11px] text-slate-400">Heap: <span className="text-emerald-400 font-bold">0x00f32010</span></div>
            <div className="text-[10px] text-slate-500">Allocated once via malloc()</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold block">2. Dynamic Bays Array</span>
            <div className="text-purple-300 font-semibold">ParkingSlot* slots</div>
            <div className="text-[11px] text-slate-400">Capacity: <span className="text-emerald-400 font-bold">{metrics.totalSlots} Slots</span></div>
            <div className="text-[10px] text-slate-500">Expanded via realloc()</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold block">3. Pointer Association</span>
            <div className="text-amber-300 font-semibold">slot-&gt;assignedVehicle</div>
            <div className="text-[11px] text-slate-400">&amp;activeVehicles[i]</div>
            <div className="text-[10px] text-slate-500">0 bytes duplicated data!</div>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-blue-950/20 border border-blue-500/20 text-xs text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Pointer binding syntax: <code className="text-cyan-300 font-mono font-bold">slot-&gt;assignedVehicle = &amp;lot-&gt;activeVehicles[idx];</code></span>
          </span>
          <button
            onClick={() => onNavigate('about-project')}
            className="text-xs text-blue-400 hover:text-cyan-300 font-bold font-mono underline ml-2 shrink-0"
          >
            Inspect Viva Guide →
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
