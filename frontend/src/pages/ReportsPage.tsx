import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Calendar,
  Download,
  TrendingUp,
  DollarSign,
  Car,
  Clock,
  ShieldAlert,
  Printer,
  FileSpreadsheet,
  PieChart as PieIcon,
  Layers,
  Activity,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { api } from '../api';
import { AnalyticsData } from '../types';

interface ReportsPageProps {
  currencySymbol: string;
}

const COLORS = ['#06B6D4', '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#6366F1'];

export const ReportsPage: React.FC<ReportsPageProps> = ({ currencySymbol }) => {
  const [rangeType, setRangeType] = useState<'today' | '7d' | '30d' | 'all'>('7d');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async (range: string) => {
    setLoading(true);
    try {
      const data = await api.getAnalytics(range);
      setAnalytics(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(rangeType);
  }, [rangeType]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!analytics || analytics.dailyRevenue.length === 0) return;

    const headers = ['Date', 'Base Revenue', 'Fine Revenue', 'Total Revenue', 'Transactions Count'];
    const rows = analytics.dailyRevenue.map((d) => [
      d.date,
      d.baseRevenue,
      d.fineRevenue,
      d.totalRevenue,
      d.transactions
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `parking_analytics_${rangeType}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const summary = analytics?.summary || {
    totalEntries: 0,
    totalExits: 0,
    totalRevenue: 0,
    averageDurationMinutes: 0,
    overstayCount: 0,
    totalFinesCollected: 0,
  };

  // Custom Glassmorphic Tooltip for Recharts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 rounded-xl bg-slate-950/95 border border-slate-700 shadow-2xl backdrop-blur-xl text-xs space-y-1">
          <p className="font-mono font-bold text-white mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-white">
                {entry.name.toLowerCase().includes('revenue') ? `${currencySymbol}${entry.value}` : entry.value}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-3xl bg-gradient-to-r from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-blue-500/25 shadow-xl backdrop-blur-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-cyan-400 text-xs font-mono font-semibold mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>EXECUTIVE ANALYTICS SUITE</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            Financial Reports & Operational Analytics
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Live metrics and financial aggregations generated directly from completed transactions and multi-interval C billing records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Range Selector */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 text-xs font-medium">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'all', label: 'All Time' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRangeType(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  rangeType === tab.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            <span>Print Report</span>
          </button>
        </div>
      </motion.div>

      {/* 4 Executive Analytics Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="p-5 rounded-2xl bg-[#0E1526]/85 border border-slate-800/90 saas-card">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Total Revenue</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {currencySymbol}{summary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-emerald-400 font-medium mt-1">
            Settled via UPI, Card & Cash
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0E1526]/85 border border-slate-800/90 saas-card">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Overstay Penalties</span>
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {currencySymbol}{summary.totalFinesCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-rose-400 font-medium mt-1">
            {summary.overstayCount} overstay violations
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0E1526]/85 border border-slate-800/90 saas-card">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Completed Sessions</span>
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Car className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {summary.totalExits}
          </div>
          <p className="text-[11px] text-cyan-400 font-medium mt-1">
            {summary.totalEntries} total check-ins
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0E1526]/85 border border-slate-800/90 saas-card">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Average Dwell Time</span>
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {Math.floor(summary.averageDurationMinutes / 60)}h {summary.averageDurationMinutes % 60}m
          </div>
          <p className="text-[11px] text-purple-400 font-medium mt-1">
            Per parked vehicle
          </p>
        </div>
      </motion.div>

      {/* Main Charts: Revenue Trend & Hourly Peak Occupancy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Area Chart (2 Cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                Revenue Distribution & Collection Trend
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Breakdown of base parking fees vs overstay penalty fines.
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            {analytics?.dailyRevenue && analytics.dailyRevenue.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailyRevenue}>
                  <defs>
                    <linearGradient id="baseRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="fineRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(val) => `${currencySymbol}${val}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="baseRevenue"
                    name="Base Revenue"
                    stroke="#06B6D4"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#baseRevGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="fineRevenue"
                    name="Fine Revenue"
                    stroke="#EF4444"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#fineRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-slate-500 font-mono">
                No revenue entries recorded for this range.
              </div>
            )}
          </div>
        </motion.div>

        {/* Vehicle Category Distribution Donut (1 Col) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-purple-400" />
              Vehicle Type Distribution
            </h3>
          </div>

          <div className="h-64 w-full">
            {analytics?.vehicleTypeDistribution && analytics.vehicleTypeDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.vehicleTypeDistribution}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {analytics.vehicleTypeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-slate-500 font-mono">
                No vehicles recorded.
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs font-mono">
            {analytics?.vehicleTypeDistribution?.slice(0, 4).map((entry, idx) => {
              const totalV = analytics.vehicleTypeDistribution.reduce((acc, curr) => acc + curr.count, 0) || 1;
              const pct = Math.round((entry.count / totalV) * 100);
              return (
                <div key={entry.type} className="flex justify-between items-center text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    {entry.type}
                  </span>
                  <span className="font-bold text-white">{entry.count} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Hourly Peak Utilization Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              Hourly Peak Occupancy & Traffic Distribution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Hourly frequency of vehicle check-ins and check-outs across 24-hour smart facility operations.
            </p>
          </div>
        </div>

        <div className="h-64 w-full pt-4">
          {analytics?.hourlyActivity && analytics.hourlyActivity.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.hourlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="hour" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  dataKey="entries"
                  name="Check-ins"
                  fill="#06B6D4"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="exits"
                  name="Check-outs"
                  fill="#3B82F6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-xs text-slate-500 font-mono">
              No hourly traffic recorded.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
