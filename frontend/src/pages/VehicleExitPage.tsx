import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut,
  Search,
  Car,
  Clock,
  DollarSign,
  ShieldAlert,
  CreditCard,
  QrCode,
  Banknote,
  CheckCircle2,
  AlertCircle,
  Receipt,
  ArrowRight,
  User,
  Zap,
  Radio,
  Coins,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { api } from '../api';
import { ExitResponse, Slot } from '../types';
import { sound } from '../services/audioService';
import { telemetry } from '../services/telemetryService';
import { BoomBarrierGate } from '../components/BoomBarrierGate';

interface VehicleExitPageProps {
  slots: Slot[];
  currencySymbol: string;
  onExitSuccess: (exitResponse: ExitResponse) => void;
  preselectedIdentifier?: string;
}

export const VehicleExitPage: React.FC<VehicleExitPageProps> = ({
  slots,
  currencySymbol,
  onExitSuccess,
  preselectedIdentifier,
}) => {
  const [identifier, setIdentifier] = useState(preselectedIdentifier || '');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'UPI' | 'CARD' | 'CASH'>('UPI');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cash tender calculator
  const [cashTendered, setCashTendered] = useState<string>('');

  // Boom barrier state
  const [barrierOpen, setBarrierOpen] = useState(false);

  // Filter occupied slots for the quick picker
  const activeSlots = slots.filter((s) => s.status === 'OCCUPIED');

  // Currently selected active slot based on identifier
  const currentSlot = activeSlots.find(
    (s) =>
      s.vehicle_reg?.toUpperCase() === identifier.trim().toUpperCase() ||
      s.slot_id.toUpperCase() === identifier.trim().toUpperCase()
  );

  const estimatedDue = currentSlot ? currentSlot.estimatedFee : 0;
  const changeDue =
    parseFloat(cashTendered) > estimatedDue
      ? (parseFloat(cashTendered) - estimatedDue).toFixed(2)
      : '0.00';

  useEffect(() => {
    if (preselectedIdentifier) {
      setIdentifier(preselectedIdentifier);
    }
  }, [preselectedIdentifier]);

  const handleProcessExit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanId = identifier.trim().toUpperCase();
    if (!cleanId) {
      setErrorMessage('Please enter a Vehicle Registration Number or Slot ID.');
      return;
    }

    setLoading(true);
    try {
      telemetry.addLog(
        'C-ENGINE',
        'INFO',
        `Processing VehicleExit: ${cleanId} via ${selectedPaymentMethod} to C engine`
      );

      const response = await api.vehicleExit(cleanId, selectedPaymentMethod);

      // Trigger Barrier and Audio
      setBarrierOpen(true);
      sound.playPaymentDing();
      sound.playBarrierMove();

      telemetry.addLog(
        'BILLING',
        'SUCCESS',
        `Exit Settled: ${cleanId} Paid ${currencySymbol}${response.receipt.totalAmount.toFixed(2)} (${response.receipt.durationFormatted})`,
        `Receipt: ${response.receipt.receiptNumber}`
      );
      telemetry.addLog(
        'BARRIER',
        'SUCCESS',
        `Outflow Boom Gate B Raised: ${cleanId} released from Bay ${response.receipt.slotId}`
      );

      setIdentifier('');
      setCashTendered('');
      onExitSuccess(response);

      // Automatically lower barrier after 5 seconds
      setTimeout(() => {
        setBarrierOpen(false);
      }, 5000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to process vehicle exit.');
      sound.playAlert();
      telemetry.addLog('C-ENGINE', 'ERROR', `VehicleExit Failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-3xl bg-gradient-to-r from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-amber-500/25 shadow-xl backdrop-blur-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-semibold mb-2">
            <Clock className="w-3.5 h-3.5" />
            <span>REAL-TIME TOLL DESK &amp; OUTFLOW BARRIER</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <LogOut className="w-6 h-6 text-amber-400" />
            Vehicle Exit &amp; Automated Billing Desk
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Releases parking slot in C, computes multi-interval day/night parking fees, applies overstay fines, and prints an ESC/POS tax invoice.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs font-mono text-amber-300 font-bold">
          <span>Active Parked: {activeSlots.length}</span>
        </div>
      </motion.div>

      {/* Outflow Boom Barrier Gate Graphic */}
      <BoomBarrierGate
        gateName="GATE BETA — OUTFLOW TOLL BARRIER 02"
        gateType="EXIT"
        isOpen={barrierOpen}
        isProcessing={loading}
        vehiclePlate={identifier || undefined}
        onToggleManual={() => setBarrierOpen(!barrierOpen)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Search & Exit Form (2 Cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 lg:p-8 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-6 backdrop-blur-xl"
        >
          <form onSubmit={handleProcessExit} className="space-y-6">
            {/* Viva Voce Demonstration Presets */}
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-amber-400 font-bold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> Viva Demonstration Quick Pickers:
                </span>
                <span className="text-[10px] text-slate-400">1-click select for instant fee demonstration</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIdentifier('KA-01-MJ-4512')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/30 text-slate-300 hover:text-white border border-slate-700 hover:border-emerald-500/40 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                  ⚡ Regular: KA-01-MJ-4512 (A-01, ~45m)
                </button>
                <button
                  type="button"
                  onClick={() => setIdentifier('KA-05-NB-7788')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-blue-600/30 text-slate-300 hover:text-white border border-slate-700 hover:border-blue-500/40 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                  ⚡ Regular: KA-05-NB-7788 (B-01, ~3h)
                </button>
                <button
                  type="button"
                  onClick={() => setIdentifier('MH-02-ZZ-8899')}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                  🚨 OVERSTAY: MH-02-ZZ-8899 (&gt;10h, ₹50/hr Fine)
                </button>
                <button
                  type="button"
                  onClick={() => setIdentifier('DL-08-TR-4004')}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                >
                  🚨 OVERSTAY: DL-08-TR-4004 (&gt;12h, Heavy Fine)
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3 saas-glow-rose">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Input Identifier */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Search Vehicle / Slot ID *
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
                  placeholder="Enter License Plate (e.g. MH-12-AB-9821) or Slot (e.g. B-01)"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-white font-mono text-base font-black tracking-widest placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all uppercase"
                  required
                />
              </div>
            </div>

            {/* Quick Picker of currently parked vehicles */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Or Select from Currently Parked Vehicles ({activeSlots.length})
              </label>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {activeSlots.map((s) => (
                  <div
                    key={s.slot_id}
                    onClick={() => setIdentifier(s.vehicle_reg || s.slot_id)}
                    className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                      identifier.toUpperCase() === (s.vehicle_reg?.toUpperCase() || s.slot_id)
                        ? 'bg-amber-600/25 border-amber-500 text-white shadow-md shadow-amber-900/30'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-amber-400">
                        <Car className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-white">
                            {s.vehicle_reg}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 font-mono font-bold">
                            Slot {s.slot_id}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {s.owner_name} • {s.vehicle_type}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xs font-bold text-emerald-400 block">
                        {currencySymbol}{s.estimatedFee.toFixed(1)}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {Math.floor(s.durationMinutes / 60)}h {s.durationMinutes % 60}m
                      </span>
                    </div>
                  </div>
                ))}

                {activeSlots.length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-6">No vehicles currently parked in facility.</p>
                )}
              </div>
            </div>

            {/* Payment Method Selector & Interactive Experience */}
            <div className="space-y-4 pt-2 border-t border-slate-800">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Settlement Payment Mode
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'UPI', label: 'UPI / Fastag', icon: QrCode },
                  { id: 'CARD', label: 'Card / POS', icon: CreditCard },
                  { id: 'CASH', label: 'Cash Tender', icon: Banknote },
                ].map((pm) => {
                  const Icon = pm.icon;
                  const isSelected = selectedPaymentMethod === pm.id;
                  return (
                    <button
                      type="button"
                      key={pm.id}
                      onClick={() => setSelectedPaymentMethod(pm.id as any)}
                      className={`p-3.5 rounded-2xl border text-center transition-all ${
                        isSelected
                          ? 'bg-amber-600/25 border-amber-500 text-white shadow-md shadow-amber-900/30'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5 mx-auto mb-1 text-amber-400" />
                      <span className="text-xs font-bold font-mono">{pm.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Interactive Payment Terminal Preview */}
              {selectedPaymentMethod === 'UPI' && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/40 via-slate-900 to-[#0A101D] border border-cyan-500/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-cyan-400 font-mono font-bold uppercase block">
                      FASTAG &amp; BHARAT QR GATEWAY
                    </span>
                    <p className="text-xs text-white font-medium">
                      Scan QR or automatic Fastag RFID debit on plate detection.
                    </p>
                    <span className="text-[10px] text-slate-400 font-mono">VPA: metro.parking@icici • Fastag EPC Gen 2</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white text-black shrink-0 shadow-lg">
                    <QrCode className="w-12 h-12" />
                  </div>
                </div>
              )}

              {selectedPaymentMethod === 'CASH' && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-[#0A101D] border border-emerald-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">
                      CASH DRAWER TENDER CALCULATOR
                    </span>
                    <Coins className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Cash Received ({currencySymbol})</label>
                      <input
                        type="number"
                        value={cashTendered}
                        onChange={(e) => setCashTendered(e.target.value)}
                        placeholder="e.g. 100, 500"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-right">
                      <span className="text-[10px] text-slate-400 block">Change Due</span>
                      <span className="text-lg font-mono font-black text-emerald-400">
                        {currencySymbol}{changeDue}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {selectedPaymentMethod === 'CARD' && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-[#0A101D] border border-purple-500/30 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-purple-400 font-mono font-bold uppercase block">
                      CHIP &amp; CONTACTLESS POS
                    </span>
                    <p className="text-xs text-white">NFC Tap to Pay / EMV Chip reader ready.</p>
                    <span className="text-[10px] text-slate-400 font-mono">Terminal #04 • Batch #2026-B1</span>
                  </div>
                  <CreditCard className="w-8 h-8 text-purple-400 shrink-0" />
                </div>
              )}
            </div>

            {/* Submit Exit Processing */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold text-sm shadow-xl shadow-amber-600/25 transition-all hover:scale-[1.01] active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>C Engine Processing Settlement &amp; Raising Gate...</span>
                </>
              ) : (
                <>
                  <Receipt className="w-4 h-4" />
                  <span>Settle Bill, Open Barrier &amp; Print Tax Invoice</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Right Column: Live Billing Preview (1 Col) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="space-y-6"
        >
          {/* Estimated Payable Summary Card */}
          <div className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Live Invoice Calculation
              </h3>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                C Engine Math
              </span>
            </div>

            {currentSlot ? (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold block mb-1">
                    TOTAL ESTIMATED PAYABLE
                  </span>
                  <div className="text-3xl font-black text-emerald-400 font-mono tracking-wider">
                    {currencySymbol}{currentSlot.estimatedFee.toFixed(2)}
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-mono">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Duration: {Math.floor(currentSlot.durationMinutes / 60)}h {currentSlot.durationMinutes % 60}m</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Vehicle Reg:</span>
                    <span className="text-white font-mono font-bold">{currentSlot.vehicle_reg}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Assigned Slot:</span>
                    <span className="text-white font-mono font-bold">{currentSlot.slot_id} ({currentSlot.size})</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Driver Name:</span>
                    <span className="text-slate-300">{currentSlot.owner_name}</span>
                  </div>
                  {currentSlot.isOverstay && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Overstay Penalty applied (&gt;8 hours parked).</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center rounded-2xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs">
                <Search className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-300">No Vehicle Selected</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Type a plate number or pick a parked vehicle to preview accurate parking charges.
                </p>
              </div>
            )}
          </div>

          {/* Billing Rules Breakdown */}
          <div className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-3 backdrop-blur-xl text-xs">
            <h4 className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              Facility Tariff Specifications
            </h4>
            <div className="space-y-1.5 text-slate-400">
              <p>• Day Hours (06:00 - 22:00): ₹20.00 / hour</p>
              <p>• Night Surcharge (22:00 - 06:00): +25% rate</p>
              <p>• Free Grace Period: &lt;= 15 minutes</p>
              <p>• 24-Hour Max Cap: ₹250.00</p>
              <p>• Overstay Penalty: ₹50.00 / hour beyond 8 hours</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
