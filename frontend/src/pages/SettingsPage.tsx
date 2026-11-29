import React, { useState, useEffect } from 'react';
import {
  Settings,
  Clock,
  DollarSign,
  ShieldAlert,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Save,
  Sun,
  Moon,
  Zap,
  Calendar
} from 'lucide-react';
import { api } from '../api';
import { SettingsConfig } from '../types';

interface SettingsPageProps {
  onSettingsUpdated: () => void;
  onAdvanceTime: (hours: number) => void;
  onResetDemo: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onSettingsUpdated,
  onAdvanceTime,
  onResetDemo,
}) => {
  const [config, setConfig] = useState<SettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Time simulation inputs
  const [simTimeFormatted, setSimTimeFormatted] = useState('');
  const [customJumpHours, setCustomJumpHours] = useState(2);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await api.getSettings();
      setConfig(data.settings);
      setSimTimeFormatted(data.simulatedClock.formatted);
    } catch (e: any) {
      setErrorMessage(e.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    setSaving(true);
    setSaveSuccess(false);
    setErrorMessage(null);

    try {
      await api.updateSettings(config);
      setSaveSuccess(true);
      onSettingsUpdated();
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleCustomAdvance = async () => {
    try {
      await api.advanceTime(customJumpHours, 0);
      onAdvanceTime(0); // Trigger parent refresh
      fetchSettings();
    } catch (e: any) {
      alert(e.message || 'Failed to advance time');
    }
  };

  if (loading || !config) {
    return (
      <div className="py-20 text-center font-mono text-xs text-slate-400">
        Loading system configuration...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-400" />
            System Configuration & Rate Engine
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure dynamic billing rules, multi-interval day/night hourly rates, overstay penalties, and simulation clock.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
          Currency: <span className="font-bold text-white">{config.currency_symbol}</span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Facility rates and settings updated successfully. Applied to all future calculations.</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Facility Identity */}
        <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-400" />
            Facility Identification
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Parking Facility Name
              </label>
              <input
                type="text"
                value={config.parking_name}
                onChange={(e) => setConfig({ ...config, parking_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Currency Symbol
              </label>
              <input
                type="text"
                value={config.currency_symbol}
                onChange={(e) => setConfig({ ...config, currency_symbol: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 2: Time-based Hourly Billing Rates */}
        <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            Time-based Hourly Parking Rates
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-400" /> Day Hourly Rate ({config.currency_symbol}/hr)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={config.day_hourly_rate}
                onChange={(e) => setConfig({ ...config, day_hourly_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">06:00 to 22:00</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Moon className="w-3.5 h-3.5 text-indigo-400" /> Night Hourly Rate ({config.currency_symbol}/hr)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={config.night_hourly_rate}
                onChange={(e) => setConfig({ ...config, night_hourly_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">22:00 to 06:00</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Minimum Charge ({config.currency_symbol})
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={config.min_fee}
                onChange={(e) => setConfig({ ...config, min_fee: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Floor minimum</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Grace Period (Minutes Free)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={config.grace_period_minutes}
                onChange={(e) => setConfig({ ...config, grace_period_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Vehicles exiting within grace period pay $0</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Maximum 24-Hour Daily Cap ({config.currency_symbol})
              </label>
              <input
                type="number"
                step="5"
                min="0"
                value={config.max_daily_cap}
                onChange={(e) => setConfig({ ...config, max_daily_cap: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Ceiling charge per 24 hours</span>
            </div>
          </div>
        </div>

        {/* Section 3: Overstay Thresholds and Penalties */}
        <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            Overstay Detection & Penalty Fines
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Max Allowed Duration (Hours)
              </label>
              <input
                type="number"
                min="1"
                max="72"
                value={config.max_duration_hours}
                onChange={(e) => setConfig({ ...config, max_duration_hours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Overstay infraction flagged after this limit</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Overstay Fine Per Additional Hour ({config.currency_symbol}/hr)
              </label>
              <input
                type="number"
                step="5"
                min="0"
                value={config.overstay_fine_per_hour}
                onChange={(e) => setConfig({ ...config, overstay_fine_per_hour: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">Added directly to base bill</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Configuration Changes'}</span>
          </button>
        </div>
      </form>

      {/* Section 4: Global Simulated Time Controls */}
      <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white tracking-wide uppercase flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          Global Simulated Time Controller
        </h3>

        <p className="text-xs text-slate-400">
          The simulated clock drives all duration meters, day/night rate transitions, and overstay evaluations across both C engine and frontend in total synchronization.
        </p>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-[11px] text-slate-500 font-mono block">Current Master Clock</span>
            <div className="text-lg font-mono font-bold text-white tracking-wide mt-0.5">
              {simTimeFormatted}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onAdvanceTime(1)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono text-xs font-semibold transition-colors"
            >
              +1 Hour
            </button>
            <button
              onClick={() => onAdvanceTime(6)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono text-xs font-semibold transition-colors"
            >
              +6 Hours
            </button>
            <button
              onClick={() => onAdvanceTime(12)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono text-xs font-semibold transition-colors"
            >
              +12 Hours
            </button>
            <button
              onClick={() => onAdvanceTime(24)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 font-mono text-xs font-semibold transition-colors"
            >
              +24 Hours (Next Day)
            </button>
          </div>
        </div>

        {/* Custom Hours Jump */}
        <div className="flex items-center gap-3 pt-2">
          <span className="text-xs text-slate-400">Advance by custom hours:</span>
          <input
            type="number"
            min={1}
            max={72}
            value={customJumpHours}
            onChange={(e) => setCustomJumpHours(Number(e.target.value))}
            className="w-20 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none"
          />
          <button
            onClick={handleCustomAdvance}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            Advance Time
          </button>
        </div>
      </div>

      {/* Section 5: Reset Demo Data */}
      <div className="p-6 rounded-3xl bg-rose-950/20 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-white mb-1">Reset All Demo Data</h4>
          <p className="text-xs text-slate-400">
            Resets the facility to 32 slots, 10 active parked vehicles (including 2 overstay demonstration vehicles), and 25+ completed billing transactions.
          </p>
        </div>

        <button
          onClick={onResetDemo}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 transition-all hover:scale-[1.02] shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );
};
