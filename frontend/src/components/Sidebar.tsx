import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Car,
  LogIn,
  LogOut,
  Grid,
  Cpu,
  BookOpen,
  Receipt,
  BarChart3,
  Settings,
  Info,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Zap,
  Activity
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  collapsed,
  onToggleCollapse,
}) => {
  const navItems = [
    { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
    { id: 'live-parking', label: 'Live Bay Grid', icon: Car, badge: 'Live' },
    { id: 'vehicle-entry', label: 'Vehicle Entry', icon: LogIn },
    { id: 'vehicle-exit', label: 'Vehicle Exit', icon: LogOut },
    { id: 'greedy-visualizer', label: 'Greedy Visualizer', icon: Cpu, badge: 'C-Core' },
    { id: 'slot-management', label: 'Slot Expansion', icon: Grid },
    { id: 'vehicle-directory', label: 'Vehicle Directory', icon: BookOpen },
    { id: 'billing', label: 'Billing & Ledger', icon: Receipt },
    { id: 'reports', label: 'Financial Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Rates', icon: Settings },
    { id: 'about-project', label: 'Viva & Architecture', icon: Info, badge: 'BTech' },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-40 transition-all duration-300 ease-in-out flex flex-col border-r ${
        collapsed ? 'w-20' : 'w-64'
      } bg-[#080D1A]/95 backdrop-blur-xl border-slate-800/80 text-slate-300 select-none shadow-2xl`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 bg-slate-950/40">
        <div
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-3 cursor-pointer overflow-hidden group"
        >
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/25 shrink-0 group-hover:scale-105 transition-transform duration-300">
            <Zap className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#080D1A] animate-pulse" />
          </div>

          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="leading-tight overflow-hidden"
            >
              <span className="font-extrabold text-white text-[15px] tracking-wider bg-gradient-to-r from-blue-400 via-cyan-300 to-white bg-clip-text text-transparent block">
                PARK-OPTIMA
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-blue-400/90 font-mono font-semibold tracking-wider uppercase">
                  Pure C Core
                </span>
              </div>
            </motion.div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all active:scale-95"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group relative ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/90 to-indigo-600/90 text-white shadow-lg shadow-blue-600/20 border border-blue-400/20'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              {/* Active Indicator Bar */}
              {isActive && (
                <motion.div
                  layoutId="activeSidebarIndicator"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-cyan-400 shadow-sm shadow-cyan-400"
                />
              )}

              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  isActive ? 'text-white scale-110' : 'text-slate-400 group-hover:text-blue-400 group-hover:scale-110'
                }`}
              />

              {!collapsed && (
                <span className="truncate flex-1 text-left tracking-wide">{item.label}</span>
              )}

              {!collapsed && item.badge && (
                <span
                  className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : item.badge === 'C-Core'
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                      : item.badge === 'Live'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  }`}
                >
                  {item.badge}
                </span>
              )}

              {/* Tooltip for collapsed mode */}
              {collapsed && (
                <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg shadow-xl border border-slate-700 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Info / C-Engine Verified Badge */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
        {!collapsed ? (
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="overflow-hidden">
              <p className="text-[11px] font-bold text-slate-200 truncate tracking-wide">Pure C Engine</p>
              <div className="flex items-center gap-1.5 text-[9px] text-emerald-400 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>MinGW GCC 6.3.0</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title="Pure C Engine: MinGW GCC 6.3.0 Online">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
