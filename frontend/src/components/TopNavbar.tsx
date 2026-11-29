import React, { useState, useEffect } from 'react';
import {
  Clock,
  Sun,
  Moon,
  PlusCircle,
  LogOut,
  SunMedium,
  AlertTriangle,
  RotateCcw,
  GraduationCap,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Trash2,
  Cpu,
  Layers,
  Sparkles
} from 'lucide-react';
import { SystemStatus } from '../types';
import { sound } from '../services/audioService';
import { simulator } from '../services/simulationService';
import { api, onBackendModeChange } from '../api';
import { AddSlotModal } from './AddSlotModal';

interface TopNavbarProps {
  currentPage: string;
  status: SystemStatus | null;
  onNavigate: (page: string) => void;
  onAdvanceTime: (hours: number) => void;
  onResetDemo: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenDemoGuide?: () => void;
  onRefreshData?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  currentPage,
  status,
  onNavigate,
  onAdvanceTime,
  onResetDemo,
  theme,
  onToggleTheme,
  onOpenDemoGuide,
  onRefreshData,
}) => {
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [addSlotModalOpen, setAddSlotModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(sound.isMuted());
  const [simActive, setSimActive] = useState(simulator.isRunning());
  const [realtimeClock, setRealtimeClock] = useState<string>('');
  const [isNativeEngine, setIsNativeEngine] = useState<boolean>(api.isNativeBackend());

  // Listen for backend mode changes (Native C vs Standalone In-Browser)
  useEffect(() => {
    const unsubscribe = onBackendModeChange((isNative) => {
      setIsNativeEngine(isNative);
    });
    return unsubscribe;
  }, []);

  // Real-time ticking clock
  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setRealtimeClock(
        d.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleSound = () => {
    const newMuted = sound.toggleMute();
    setIsMuted(newMuted);
    if (!newMuted) {
      sound.playSuccessChime();
    }
  };

  const handleToggleSimulation = () => {
    const active = simulator.toggle(() => {
      if (onRefreshData) {
        onRefreshData();
      }
    });
    setSimActive(active);
  };

  const handleClearVehiclesOnly = async () => {
    try {
      await api.clearAllVehicles();
      sound.playPaymentChime();
      if (onRefreshData) onRefreshData();
      setResetModalOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Failed to clear vehicles');
    }
  };

  const handleResetPristineLot = async () => {
    try {
      await api.resetCleanLot();
      sound.playSuccessChime();
      if (onRefreshData) onRefreshData();
      setResetModalOpen(false);
    } catch (err: any) {
      alert(err?.message || 'Failed to reset clean lot');
    }
  };

  const getPageInfo = (page: string) => {
    switch (page) {
      case 'overview':
        return { title: 'Executive Command Center', badge: 'Live Metrics' };
      case 'live-parking':
        return { title: 'Live Bay Heatmap & Slot Matrix', badge: 'Real-Time Feed' };
      case 'vehicle-entry':
        return { title: 'Vehicle Entry & Slot Allocation', badge: 'Greedy Engine' };
      case 'vehicle-exit':
        return { title: 'Vehicle Exit & Billing Summary', badge: 'Automated Billing' };
      case 'greedy-visualizer':
        return { title: 'Greedy Allocation Algorithm Trace', badge: 'O(N) Step Visualizer' };
      case 'slot-management':
        return { title: 'Slot Management & Dynamic Expansion', badge: 'realloc() Demo' };
      case 'vehicle-directory':
        return { title: 'Registered Vehicle Directory', badge: 'Master Registry' };
      case 'billing':
        return { title: 'Billing Ledger & Tax Invoices', badge: 'Audit Trail' };
      case 'reports':
        return { title: 'Financial & Operational Analytics', badge: 'Recharts Visuals' };
      case 'settings':
        return { title: 'System Settings & Fee Configuration', badge: 'Rate Engine' };
      case 'about-project':
        return { title: 'BTech Syllabus & C Architecture', badge: 'Viva Examination' };
      default:
        return { title: 'Smart Parking Dashboard', badge: 'System' };
    }
  };

  const isNight = status?.simulated_clock.is_night ?? false;
  const timeFormatted = status?.simulated_clock.formatted || 'Syncing clock...';
  const pageInfo = getPageInfo(currentPage);

  return (
    <>
      <header className="h-16 px-4 md:px-6 bg-[#080D1A]/95 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between sticky top-0 z-30 select-none">
        {/* Page Title & Breadcrumb */}
        <div className="flex items-center gap-3 md:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h1 className="text-xs md:text-sm font-extrabold text-white tracking-wide truncate max-w-[200px] md:max-w-none">
                {pageInfo.title}
              </h1>
              <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-blue-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                {pageInfo.badge}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] md:text-[11px] text-slate-400 font-medium">
              <span>ParkOptima</span>
              <span>/</span>
              <span className="text-blue-400 capitalize">{currentPage.replace('-', ' ')}</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 font-mono text-[10px]">{realtimeClock}</span>
            </div>
          </div>
        </div>

        {/* Right Controls: Simulator, Audio, Clock, C Engine status, Actions */}
        <div className="flex items-center gap-2 md:gap-2.5">
          {/* Auto-Traffic Simulator Toggle */}
          <button
            onClick={handleToggleSimulation}
            className={`flex items-center gap-1.5 md:gap-2 px-2.5 md:px-3 py-1.5 rounded-xl border text-[11px] md:text-xs font-mono font-bold transition-all ${
              simActive
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow-lg shadow-emerald-500/30'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-cyan-500/50'
            }`}
            title="Toggle Autonomous Live Traffic Simulation (Automatic entries & exits)"
          >
            {simActive ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="hidden sm:inline">LIVE TRAFFIC: ON</span>
                <span className="sm:hidden">SIM ON</span>
                <Pause className="w-3.5 h-3.5 text-emerald-400" />
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">AUTO-SIM: OFF</span>
                <span className="sm:hidden">AUTO-SIM</span>
              </>
            )}
          </button>

          {/* Audio FX Toggle */}
          <button
            onClick={handleToggleSound}
            className={`flex items-center gap-1.5 px-2 md:px-2.5 py-1.5 rounded-xl border text-[11px] md:text-xs font-mono font-bold transition-all ${
              isMuted
                ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300 shadow-sm shadow-cyan-500/20'
            }`}
            title={isMuted ? 'Click to Enable Sound Effects' : 'Sound Effects Active (Click to Mute)'}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden md:inline">MUTED</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span className="hidden md:inline">SOUND</span>
              </>
            )}
          </button>

          {/* Simulated Master Clock Controller */}
          <div className="hidden lg:flex items-center gap-2 bg-slate-900/90 border border-slate-700/70 rounded-xl px-2.5 py-1.5 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-slate-200">
              {isNight ? (
                <span className="flex items-center gap-1 text-indigo-400 font-bold text-[10px]">
                  <Moon className="w-3.5 h-3.5 text-indigo-400" /> NIGHT
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-400 font-bold text-[10px]">
                  <Sun className="w-3.5 h-3.5 text-amber-400" /> DAY
                </span>
              )}
              <div className="h-3 w-px bg-slate-700 mx-0.5" />
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span className="tracking-wide font-semibold text-white text-xs">{timeFormatted}</span>
            </div>

            <div className="h-3 w-px bg-slate-700 mx-0.5" />

            {/* Quick Time Advancement Buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => onAdvanceTime(1)}
                className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono font-semibold transition-all hover:scale-105 active:scale-95"
                title="Advance simulated clock by 1 hour"
              >
                +1h
              </button>
              <button
                onClick={() => onAdvanceTime(6)}
                className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono font-semibold transition-all hover:scale-105 active:scale-95"
                title="Advance time by 6 hours (day/night change)"
              >
                +6h
              </button>
            </div>
          </div>

          {/* C Engine Online Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
              isNativeEngine
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-sm shadow-emerald-500/20'
                : 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
            }`}
            title={
              isNativeEngine
                ? 'Connected to Native C Backend Engine (Winsock HTTP Server on Port 8000)'
                : 'Running In-Browser C-Algorithmic Engine with LocalStorage Persistence (WASM/Standalone Mode)'
            }
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isNativeEngine ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400 animate-pulse'
              }`}
            />
            <Cpu className="w-3 h-3" />
            <span className="hidden xl:inline font-mono tracking-wider text-[10px] uppercase font-bold">
              {isNativeEngine ? 'C-ENGINE (NATIVE)' : 'C-ENGINE (BROWSER)'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5">
            {/* Demo Mode Guide Button */}
            {onOpenDemoGuide && (
              <button
                onClick={onOpenDemoGuide}
                className="hidden sm:flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 text-cyan-300 text-xs font-bold border border-cyan-400/40 shadow-sm transition-all hover:scale-[1.03] active:scale-95"
                title="Open College Project Demonstration & Viva Voce Guide"
              >
                <GraduationCap className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span className="font-semibold">Demo Guide</span>
              </button>
            )}

            {/* Add Slot Button */}
            <button
              onClick={() => setAddSlotModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl bg-slate-900 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 hover:text-white text-xs font-bold transition-all hover:scale-[1.03] active:scale-95 shadow-sm shadow-cyan-500/20"
              title="Add a custom parking slot (Small, Medium, Large)"
            >
              <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Add Slot</span>
            </button>

            {/* Park Vehicle Button */}
            <button
              onClick={() => onNavigate('vehicle-entry')}
              className="flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-blue-600/25 transition-all hover:scale-[1.03] active:scale-95 border border-blue-400/20"
              title="Park an incoming vehicle"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Park Car</span>
            </button>

            {/* Exit Desk Button */}
            <button
              onClick={() => onNavigate('vehicle-exit')}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all hover:scale-[1.03] active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-400" />
              <span>Exit Desk</span>
            </button>

            {/* Facility Control / Reset Options */}
            <button
              onClick={() => setResetModalOpen(true)}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 border border-slate-700/80 transition-all active:scale-95"
              title="Facility Maintenance: Clear cars or reset slots"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition-all active:scale-95"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {theme === 'dark' ? (
                <SunMedium className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-blue-400" />
              )}
            </button>
          </div>
        </div>

        {/* Facility Maintenance & Reset Dialog */}
        {resetModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-[#0B132B] border border-cyan-500/30 rounded-3xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in zoom-in-95">
              <div className="flex items-center gap-3 text-cyan-400 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">Facility State Management</h3>
                  <p className="text-xs text-slate-400">Choose how you want to configure or reset the parking lot</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {/* Option 1: Empty Lot (0 Vehicles) */}
                <button
                  onClick={handleClearVehiclesOnly}
                  className="w-full text-left p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 transition-all group flex items-start gap-3"
                >
                  <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 group-hover:scale-105 transition-transform">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                      Empty All Parked Vehicles (0 Cars)
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clears every currently parked vehicle, setting all existing slots to AVAILABLE without modifying your custom slots.
                    </p>
                  </div>
                </button>

                {/* Option 2: Reset to Clean Facility */}
                <button
                  onClick={handleResetPristineLot}
                  className="w-full text-left p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/50 transition-all group flex items-start gap-3"
                >
                  <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 group-hover:scale-105 transition-transform">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                      Reset to Pristine 32 Slots (0 Cars, Fresh DB)
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Creates a clean 32-slot facility (12 Small, 12 Medium, 8 Large) with zero parked vehicles and empty transaction history.
                    </p>
                  </div>
                </button>

                {/* Option 3: Optional Demo Seed */}
                <button
                  onClick={() => {
                    onResetDemo();
                    setResetModalOpen(false);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800/60 hover:border-purple-500/50 transition-all group flex items-start gap-3"
                >
                  <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 group-hover:scale-105 transition-transform">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-300 group-hover:text-purple-300 transition-colors">
                      Load Sample Demo Data (Optional for Viva)
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Populates 10 sample vehicles (including 2 overstay vehicles) and 25 historical transactions for examiner demonstration.
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setResetModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Slot Modal */}
        <AddSlotModal
          isOpen={addSlotModalOpen}
          onClose={() => setAddSlotModalOpen(false)}
          onSuccess={() => {
            if (onRefreshData) onRefreshData();
          }}
          existingSlotCount={32}
        />
      </header>
    </>
  );
};
