import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Car,
  LogIn,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  User,
  Phone,
  Clock,
  Zap,
  MapPin,
  Compass,
  Camera,
  Scan,
  Radio,
  Eye
} from 'lucide-react';
import { api } from '../api';
import { EntryResponse, GreedyTrace, SlotSize } from '../types';
import { sound } from '../services/audioService';
import { telemetry } from '../services/telemetryService';
import { BoomBarrierGate } from '../components/BoomBarrierGate';

interface VehicleEntryPageProps {
  onEntrySuccess: (entryResponse: EntryResponse) => void;
  currencySymbol: string;
}

const VEHICLE_TYPES = [
  { type: 'Motorcycle', defaultSize: 'SMALL', icon: '🏍️', desc: 'Compact 2-Wheeler' },
  { type: 'Scooter', defaultSize: 'SMALL', icon: '🛵', desc: 'Light 2-Wheeler' },
  { type: 'Hatchback', defaultSize: 'SMALL', icon: '🚗', desc: 'Compact City Car' },
  { type: 'Sedan', defaultSize: 'MEDIUM', icon: '🚘', desc: 'Mid-size Family Sedan' },
  { type: 'SUV', defaultSize: 'LARGE', icon: '🚙', desc: 'Full-size SUV' },
  { type: 'Van', defaultSize: 'LARGE', icon: '🚐', desc: 'Passenger / Cargo Van' },
  { type: 'Bus', defaultSize: 'LARGE', icon: '🚌', desc: 'Commercial Coach' },
  { type: 'Truck', defaultSize: 'LARGE', icon: '🚛', desc: 'Heavy Transport' },
];

const ANPR_PRESETS = [
  { plate: 'DL-01-AB-1234', type: 'Sedan', size: 'MEDIUM', owner: 'Rahul Sharma', phone: '+91 98110 22334', model: 'Honda City (White)' },
  { plate: 'MH-12-PQ-5544', type: 'SUV', size: 'LARGE', owner: 'Vikram Malhotra', phone: '+91 98220 55441', model: 'Toyota Fortuner (Black)' },
  { plate: 'KA-05-MJ-9988', type: 'Motorcycle', size: 'SMALL', owner: 'Priya Nair', phone: '+91 98450 11223', model: 'Royal Enfield Hunter' },
  { plate: 'TS-09-EV-3030', type: 'Hatchback', size: 'SMALL', owner: 'Karthik Rao', phone: '+91 98880 77665', model: 'Tata Nexon EV (Teal)' },
  { plate: 'HR-26-TR-7711', type: 'Van', size: 'LARGE', owner: 'Metro Logistics', phone: '+91 98120 99887', model: 'Force Traveller 12S' },
];

export const VehicleEntryPage: React.FC<VehicleEntryPageProps> = ({
  onEntrySuccess,
  currencySymbol,
}) => {
  const [regNumber, setRegNumber] = useState('');
  const [selectedType, setSelectedType] = useState('Sedan');
  const [selectedSize, setSelectedSize] = useState<SlotSize>('MEDIUM');
  const [ownerName, setOwnerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [durationEstimate, setDurationEstimate] = useState('2');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ANPR Scanner States
  const [isScanning, setIsScanning] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [detectedModel, setDetectedModel] = useState<string | null>(null);
  const [barrierOpen, setBarrierOpen] = useState(false);

  // Live greedy preview
  const [greedyPreview, setGreedyPreview] = useState<GreedyTrace | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Auto-map size when vehicle type changes
  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    const found = VEHICLE_TYPES.find((v) => v.type === type);
    if (found) {
      setSelectedSize(found.defaultSize as SlotSize);
    }
  };

  // Simulate Optical Camera ANPR Plate Recognition
  const handleScanPlate = (preset?: typeof ANPR_PRESETS[0]) => {
    setIsScanning(true);
    sound.playCameraShutter();

    const selected = preset || ANPR_PRESETS[Math.floor(Math.random() * ANPR_PRESETS.length)];
    const plateToUse = preset ? preset.plate : `${selected.plate.slice(0, -2)}${Math.floor(10 + Math.random() * 89)}`;

    setTimeout(() => {
      setRegNumber(plateToUse);
      setSelectedType(selected.type);
      setSelectedSize(selected.size as SlotSize);
      setOwnerName(selected.owner);
      setContactNumber(selected.phone);
      setDetectedModel(selected.model);
      const conf = Math.round(980 + Math.random() * 19) / 10;
      setOcrConfidence(conf);
      setIsScanning(false);

      telemetry.addLog(
        'ANPR',
        'INFO',
        `OCR Camera 01: License plate '${plateToUse}' recognized`,
        `Confidence: ${conf}% • Make: ${selected.model}`
      );
    }, 600);
  };

  // Fetch greedy preview whenever selectedSize changes
  useEffect(() => {
    let isMounted = true;
    const fetchPreview = async () => {
      setPreviewLoading(true);
      try {
        const trace = await api.previewAllocation(selectedSize);
        if (isMounted) setGreedyPreview(trace);
      } catch (e) {
        console.error('Greedy preview error:', e);
      } finally {
        if (isMounted) setPreviewLoading(false);
      }
    };

    fetchPreview();
    return () => {
      isMounted = false;
    };
  }, [selectedSize]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Form Validation
    const cleanPlate = regNumber.trim().toUpperCase();
    if (!cleanPlate) {
      setErrorMessage('Vehicle Registration Number is required.');
      return;
    }
    if (!ownerName.trim()) {
      setErrorMessage('Driver or Owner Name is required.');
      return;
    }

    setLoading(true);
    try {
      telemetry.addLog(
        'C-ENGINE',
        'INFO',
        `Dispatching VehicleEntry: ${cleanPlate} (${selectedType}, ${selectedSize}) to C engine`
      );

      const response = await api.vehicleEntry({
        regNumber: cleanPlate,
        vehicleType: selectedType,
        vehicleSize: selectedSize,
        ownerName: ownerName.trim(),
        contactNumber: contactNumber.trim(),
      });

      // Raise Boom Barrier with Sound
      setBarrierOpen(true);
      sound.playBarrierMove();

      telemetry.addLog(
        'BARRIER',
        'SUCCESS',
        `Inflow Boom Gate A Raised: ${cleanPlate} authorized for Bay ${response.session.slotId}`
      );
      telemetry.addLog(
        'C-ENGINE',
        'SUCCESS',
        `Greedy Allocation Complete: Allocated Slot ${response.session.slotId} (${response.session.slotSize})`,
        `Session: ${response.session.sessionId}`
      );

      // Play success chime
      sound.playSuccessChime();

      // Fire celebratory confetti!
      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#06B6D4', '#3B82F6', '#10B981'],
        });
      } catch (e) {}

      // Reset form
      setRegNumber('');
      setOwnerName('');
      setContactNumber('');
      setOcrConfidence(null);
      setDetectedModel(null);

      // Trigger GatePassModal
      onEntrySuccess(response);

      // Automatically lower barrier after 5 seconds
      setTimeout(() => {
        setBarrierOpen(false);
      }, 5000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to process vehicle entry.');
      sound.playAlert();
      telemetry.addLog('C-ENGINE', 'ERROR', `VehicleEntry Rejected: ${err.message}`);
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
        className="p-6 rounded-3xl bg-gradient-to-r from-[#0B132B]/90 via-[#0F1D38]/80 to-[#070B14] border border-blue-500/25 shadow-xl backdrop-blur-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-semibold mb-2">
            <Zap className="w-3.5 h-3.5" />
            <span>ANPR GATE ALPHA &amp; GREEDY C-ALLOCATOR</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <LogIn className="w-6 h-6 text-blue-400" />
            Vehicle Entry Gate &amp; Intelligent Slot Assignment
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Features real-time optical ANPR camera scanning, mechanical boom barrier relay control, and greedy smallest-adequate-slot assignment in C.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-blue-500/10 border border-blue-500/25 text-xs font-mono text-cyan-400 font-bold">
          <span>O(N) Dynamic Search</span>
        </div>
      </motion.div>

      {/* Real-time Physical Barrier Gate Visual */}
      <BoomBarrierGate
        gateName="GATE ALPHA — INFLOW TERMINAL 01"
        gateType="ENTRY"
        isOpen={barrierOpen}
        isProcessing={loading}
        vehiclePlate={regNumber || undefined}
        onToggleManual={() => setBarrierOpen(!barrierOpen)}
      />

      {/* Main Form and Preview Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Entry Form (2 Cols) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 lg:p-8 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-6 backdrop-blur-xl"
        >
          {/* ANPR Live Camera Viewfinder & Presets */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-[#0A101D] border border-cyan-500/30 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-white flex items-center gap-1.5">
                    <span>ANPR Optical Scanner Feed</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">CAM-GATE-A1 (1080p 60FPS)</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleScanPlate()}
                disabled={isScanning}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-mono font-bold shadow-lg shadow-cyan-500/25 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <Scan className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                <span>{isScanning ? 'Scanning OCR...' : 'Scan Live Feed'}</span>
              </button>
            </div>

            {/* Quick 1-Click ANPR Presets */}
            <div className="pt-2 border-t border-slate-800/80">
              <span className="text-[10px] text-slate-400 font-mono block mb-1.5">
                Target Vehicle Presets (1-Click Auto Recognition):
              </span>
              <div className="flex flex-wrap gap-2">
                {ANPR_PRESETS.map((p) => (
                  <button
                    key={p.plate}
                    type="button"
                    onClick={() => handleScanPlate(p)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-blue-600/20 text-slate-300 hover:text-cyan-300 border border-slate-800 hover:border-cyan-500/40 text-[11px] font-mono transition-all hover:scale-105 active:scale-95 text-left flex items-center gap-1.5"
                  >
                    <span className="font-bold text-white">{p.plate}</span>
                    <span className="text-[9px] text-slate-400">({p.type})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Recognition telemetry pill */}
            {ocrConfidence && (
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>OCR Confidence: <strong className="text-white">{ocrConfidence}%</strong></span>
                </span>
                {detectedModel && (
                  <span className="text-slate-400 text-[11px]">
                    Vehicle: <strong className="text-cyan-300">{detectedModel}</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3 saas-glow-rose">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* License Plate Number */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Vehicle Registration Number *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. DL-01-AB-1234 or MH-02-CP-8899"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-white font-mono text-lg font-black tracking-widest placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all uppercase"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                  PLATE ID
                </span>
              </div>
            </div>

            {/* Vehicle Type Grid Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Select Vehicle Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {VEHICLE_TYPES.map((v) => {
                  const isSelected = selectedType === v.type;
                  return (
                    <button
                      type="button"
                      key={v.type}
                      onClick={() => handleTypeChange(v.type)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'bg-blue-600/25 border-cyan-500 shadow-md shadow-blue-900/30 saas-glow-cyan'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xl mb-1">{v.icon}</div>
                      <div className="font-bold text-xs text-white">{v.type}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Size: {v.defaultSize}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slot Size Category */}
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Required Slot Category
              </label>
              <div className="grid grid-cols-3 gap-3">
                {(['SMALL', 'MEDIUM', 'LARGE'] as SlotSize[]).map((sz) => (
                  <button
                    type="button"
                    key={sz}
                    onClick={() => setSelectedSize(sz)}
                    className={`py-3 px-4 rounded-2xl border font-mono text-xs font-bold transition-all text-center ${
                      selectedSize === sz
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-cyan-600/20'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {sz} SLOT
                  </button>
                ))}
              </div>
            </div>

            {/* Owner & Contact Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Driver / Owner Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full pl-10 pr-3 py-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Contact Phone (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-3 py-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white font-bold text-sm shadow-xl shadow-cyan-600/25 transition-all hover:scale-[1.01] active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>C Engine Allocating Slot &amp; Raising Gate...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Authorize Vehicle &amp; Open Barrier Gate</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Live Slot Allocation Preview Sidebar (1 Col) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="space-y-6"
        >
          {/* Target Allocation Card */}
          <div className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-4 backdrop-blur-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Live Greedy Preview
              </h3>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                Next In Line
              </span>
            </div>

            {greedyPreview?.chosenSlotId ? (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-blue-950/40 border border-cyan-500/40 text-center saas-glow-cyan">
                  <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-mono font-bold block mb-1">
                    TARGET ASSIGNED SLOT
                  </span>
                  <div className="text-3xl font-black text-white font-mono tracking-wider">
                    {greedyPreview.chosenSlotId}
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 text-xs font-mono font-bold border border-cyan-500/20">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Bay Size: {greedyPreview.chosenSlotSize}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Base Hourly Rate:</span>
                    <span className="text-white font-mono font-bold">{currencySymbol}20.00/hr</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Free Grace Period:</span>
                    <span className="text-emerald-400 font-mono font-bold">15 Minutes</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Night Hours Surcharge:</span>
                    <span className="text-amber-400 font-mono font-bold">+25% (22:00-06:00)</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center rounded-2xl bg-rose-950/20 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-6 h-6 text-rose-400 mx-auto mb-2" />
                <p className="font-bold">Lot At Capacity</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  No available slot can accommodate {selectedSize} vehicles right now.
                </p>
              </div>
            )}
          </div>

          {/* Allocation Invariant Card */}
          <div className="p-6 rounded-3xl bg-[#0E1526]/85 border border-slate-800/90 shadow-xl space-y-3 backdrop-blur-xl">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Automated Memory Verification
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              When confirmed, the C binary links <code className="text-cyan-300 font-mono">slot-&gt;assignedVehicle = &amp;lot-&gt;activeVehicles[i]</code> and records binary transaction state directly to disk.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
