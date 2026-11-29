import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  X,
  CheckCircle2,
  Cpu,
  Layers,
  ArrowRight,
  Zap,
  Clock,
  Car,
  LogOut,
  TrendingUp,
  RotateCcw,
  ShieldAlert,
  Code2,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Maximize2
} from 'lucide-react';
import { api } from '../api';

interface DemoModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
  onResetDemo: () => void;
  onAdvanceTime: (hours: number) => void;
}

export const DemoModeModal: React.FC<DemoModeModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onResetDemo,
  onAdvanceTime,
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const showSuccessNotice = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(null), 3000);
  };

  const demoSteps = [
    {
      step: 1,
      title: 'Dashboard Overview & Real-Time KPIs',
      icon: TrendingUp,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10 border-cyan-500/20',
      page: 'overview',
      syllabusConcept: 'Structures, Dynamic Arrays & Real-Time Data Pipeline',
      examinerPitch:
        'Demonstrate how the system aggregates real-time metrics directly from the pure C backend. Point out the 10 KPI cards (Total Slots, Occupied, Available, Revenue, Overstay Count) calculated dynamically without hardcoded values.',
      actionLabel: 'Go to Executive Dashboard',
      actionFn: () => {
        onNavigate('overview');
        onClose();
      },
      cCodeSnippet: `// c_engine/http_server.c -> handleGetDashboard()
int totalSlots = lot->activeSlotsCount;
int occupied = lot->occupiedCount;
int available = totalSlots - occupied - maintenance;
double occPct = totalSlots > 0 ? ((double)occupied / totalSlots) * 100.0 : 0.0;`,
    },
    {
      step: 2,
      title: 'Vehicle Entry & Intelligent Auto-Mapping',
      icon: Car,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/20',
      page: 'vehicle-entry',
      syllabusConcept: 'Input Validation, Enums & Category Auto-Mapping',
      examinerPitch:
        'Show how vehicle categories (Motorcycle -> Small, Sedan -> Medium, SUV -> Large) are automatically categorized and validated. Upon entry, the C engine assigns the optimal slot and returns a gate pass with a memory address pointer.',
      actionLabel: 'Go to Vehicle Entry Gate',
      actionFn: () => {
        onNavigate('vehicle-entry');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.c -> vehicleEntry()
VehicleSize sz = stringToSize(vtype);
int slotIdx = allocateSlot(lot, v.size, &result.trace);
slot->status = SLOT_OCCUPIED;
slot->assignedVehicle = &lot->activeVehicles[vIdx];`,
    },
    {
      step: 3,
      title: 'Greedy Smallest-Adequate-Slot Allocation',
      icon: Cpu,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/20',
      page: 'greedy-visualizer',
      syllabusConcept: 'Greedy Algorithms, O(N) Linear Search & Optimal Substructure',
      examinerPitch:
        'Explain the greedy choice: A vehicle of size V receives the smallest adequate available slot (S.size >= V.size). This minimizes capacity waste (S.size - V.size), guaranteeing large bays remain open for trucks and SUVs. Demonstrate the interactive step-by-step trace.',
      actionLabel: 'Launch Greedy Visualizer',
      actionFn: () => {
        onNavigate('greedy-visualizer');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.c -> allocateSlot()
if (currentSlot->size >= size && currentSlot->size < bestSlotSize) {
    bestSlotSize = currentSlot->size; // Greedy Choice
    bestSlotIndex = i;
}`,
    },
    {
      step: 4,
      title: 'Vehicle-Slot Pointer Relationship in Memory',
      icon: Code2,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      page: 'live-parking',
      syllabusConcept: 'Pointers, Dereferencing & Direct Memory Linking',
      examinerPitch:
        'Crucial Viva Concept: Rather than duplicating vehicle structs inside slots, the C engine stores vehicles in activeVehicles[] and links the slot via a direct pointer: slot->assignedVehicle = &lot->activeVehicles[i]. This eliminates data redundancy and saves memory.',
      actionLabel: 'Inspect Bay Pointer Links',
      actionFn: () => {
        onNavigate('live-parking');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.h
typedef struct ParkingSlot {
    char slotId[16];
    VehicleSize size;
    SlotStatus status;
    Vehicle* assignedVehicle; // Direct pointer to vehicle
} ParkingSlot;`,
    },
    {
      step: 5,
      title: 'Vehicle Exit & Automated Billing Desk',
      icon: LogOut,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      page: 'vehicle-exit',
      syllabusConcept: 'Pointer Nullification, State Transitions & Invoicing',
      examinerPitch:
        'Demonstrate vehicle exit: Search by plate or slot. The C engine calculates parking duration, computes the tariff, safely resets the assigned vehicle pointer to NULL, and marks the slot available. A printable receipt is generated immediately.',
      actionLabel: 'Go to Exit Desk',
      actionFn: () => {
        onNavigate('vehicle-exit');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.c -> vehicleExit()
slot->assignedVehicle = NULL; // Safe pointer de-link
slot->status = SLOT_AVAILABLE;
lot->occupiedCount--;`,
    },
    {
      step: 6,
      title: 'Multi-Interval Day & Night Tariff Calculation',
      icon: Clock,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/20',
      page: 'settings',
      syllabusConcept: 'Time Arithmetic, Unix Epochs & Tiered Tariff Formulas',
      examinerPitch:
        'Show multi-interval billing: The day hourly rate is ₹20/hr (06:00 to 22:00) while the night hourly rate is ₹30/hr (22:00 to 06:00). A vehicle parked across the 22:00 boundary is billed proportionally for day hours and night hours.',
      actionLabel: 'View Rate Configurations',
      actionFn: () => {
        onNavigate('settings');
        onClose();
      },
      cCodeSnippet: `// c_engine/billing.c -> calculateFee()
double fee = (breakdown->dayHours * rates->dayHourlyRate) + 
             (breakdown->nightHours * rates->nightHourlyRate);
if (fee > rates->maxDailyCap) fee = rates->maxDailyCap;`,
    },
    {
      step: 7,
      title: 'Overstay Fine Calculation (8h Limit)',
      icon: ShieldAlert,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/20',
      page: 'vehicle-exit',
      syllabusConcept: 'Conditional Branching, Grace Periods & Penalty Levying',
      examinerPitch:
        'Showcase the overstay penalty: If duration exceeds maxDuration (8h) + gracePeriod (15m), an automatic penalty of ₹50/hr is levied. Use pre-seeded overstay vehicles MH-02-ZZ-8899 (>10h) or DL-08-TR-4004 (>12h) to demo.',
      actionLabel: 'Demo Overstay Vehicles in Exit Desk',
      actionFn: () => {
        onNavigate('vehicle-exit');
        onClose();
      },
      cCodeSnippet: `// c_engine/billing.c -> calculateFee()
long maxAllowedSec = (rates->maxDurationHours * 3600) + (rates->gracePeriodMinutes * 60);
if (durationSec > maxAllowedSec) {
    long overstaySec = durationSec - (rates->maxDurationHours * 3600);
    double overstayHours = ceil(overstaySec / 3600.0);
    breakdown->overstayFine = overstayHours * rates->overstayFinePerHour;
}`,
    },
    {
      step: 8,
      title: 'Dynamic Lot Expansion via C realloc()',
      icon: Maximize2,
      color: 'text-teal-400',
      bgColor: 'bg-teal-500/10 border-teal-500/20',
      page: 'slot-management',
      syllabusConcept: 'Dynamic Memory Allocation (malloc, realloc, free) & Pointer Rebinding',
      examinerPitch:
        'The centerpiece C memory demonstration: Show how expandParkingLot() resizes the slots array on the heap using realloc(). The UI displays the exact virtual memory hex addresses before and after reallocation, proving true heap operations.',
      actionLabel: 'Open Dynamic Slot Expansion',
      actionFn: () => {
        onNavigate('slot-management');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.c -> expandParkingLot()
int newCapacity = lot->totalCapacity + additionalSlots;
ParkingSlot* newSlots = (ParkingSlot*)realloc(lot->slots, newCapacity * sizeof(ParkingSlot));
if (!newSlots) return false;
lot->slots = newSlots;
lot->totalCapacity = newCapacity;`,
    },
    {
      step: 9,
      title: 'Revenue Analytics & Financial Audit Trail',
      icon: TrendingUp,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10 border-cyan-500/20',
      page: 'reports',
      syllabusConcept: 'Data Aggregation, Financial Auditing & File-Backed Persistence',
      examinerPitch:
        'Demonstrate revenue analytics: Filter financial records by Today, 7 Days, 30 Days, or All-Time. Showcase Recharts area charts, hourly cash inflows, vehicle revenue breakdowns, and 1-click CSV audit export.',
      actionLabel: 'Open Financial Reports',
      actionFn: () => {
        onNavigate('reports');
        onClose();
      },
      cCodeSnippet: `// c_engine/reports.c -> generateRevenueReport()
for (int i = 0; i < db->transactionCount; ++i) {
    totalRevenue += db->transactions[i].totalAmount;
    totalFines += db->transactions[i].overstayFine;
}`,
    },
    {
      step: 10,
      title: 'Daily Occupancy & Floor Utilization Heatmap',
      icon: Layers,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      page: 'live-parking',
      syllabusConcept: '2D Arrays, Spatial Coordinate Mapping & Heatmap Visuals',
      examinerPitch:
        'Display the full spatial parking lot across Floors 1, 2, and 3. Show color-coded occupancy indicators (Emerald = Available, Red = Occupied, Amber = Maintenance, Cyan = Selected). Click any bay for real-time diagnostics.',
      actionLabel: 'View Live Occupancy Heatmap',
      actionFn: () => {
        onNavigate('live-parking');
        onClose();
      },
      cCodeSnippet: `// c_engine/parking.c -> ParkingSlot
int floorNumber; // 1, 2, 3
int rowNumber;   // 1 to 6
SlotStatus status; // SLOT_AVAILABLE, SLOT_OCCUPIED, SLOT_MAINTENANCE`,
    },
  ];

  const currentStepData = demoSteps[activeStep - 1];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-[#0A101F] border border-cyan-500/40 rounded-3xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header Bar */}
        <div className="p-6 bg-gradient-to-r from-blue-950/80 via-slate-900/90 to-[#0A101F] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-400 shadow-lg shadow-cyan-500/10">
              <GraduationCap className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-wide">
                  College Project Demonstration & Viva Voce Guide
                </h2>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  BTech CS / AIML Syllabus
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Step-by-step presentation script covering all 10 core demonstration requirements.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Demo Controls Bar */}
        <div className="px-6 py-3 bg-slate-900/80 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300 font-mono">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-white">Instant Demo Triggers:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                onResetDemo();
                showSuccessNotice('Realistic demo data seeded! (32 slots, 10 vehicles, 2 overstays, 25 txs)');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 font-semibold transition-all hover:scale-105 active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Seed Realistic Scenario</span>
            </button>
            <button
              onClick={() => {
                onAdvanceTime(8);
                showSuccessNotice('Clock advanced +8 hours! Vehicles are now in overstay status.');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 font-semibold transition-all hover:scale-105 active:scale-95"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Trigger Overstay (+8h)</span>
            </button>
            <button
              onClick={() => {
                onAdvanceTime(12);
                showSuccessNotice('Clock advanced +12 hours! Switched Day/Night tariff boundary.');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 font-semibold transition-all hover:scale-105 active:scale-95"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Night Tariff Shift (+12h)</span>
            </button>
          </div>
        </div>

        {/* Action success alert banner */}
        {actionSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-6 mt-3 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionSuccess}</span>
          </motion.div>
        )}

        {/* Main Content: Left Steps Nav + Right Step Detail */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Steps Navigation Sidebar */}
          <div className="md:col-span-4 border-r border-slate-800/80 bg-slate-950/40 p-4 overflow-y-auto space-y-1.5 max-h-[60vh] md:max-h-none">
            <p className="text-[11px] font-mono text-slate-400 uppercase tracking-wider px-2 mb-2 font-bold">
              10 Demonstration Requirements
            </p>
            {demoSteps.map((s) => {
              const Icon = s.icon;
              const isActive = activeStep === s.step;
              return (
                <button
                  key={s.step}
                  onClick={() => setActiveStep(s.step)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left text-xs transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-semibold shadow-lg shadow-blue-600/20 scale-[1.02]'
                      : 'text-slate-300 hover:bg-slate-900/90 hover:text-white'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                      isActive ? 'bg-white text-blue-900' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {s.step}
                  </span>
                  <span className="truncate flex-1">{s.title}</span>
                  {isActive && <ChevronRight className="w-4 h-4 text-white shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Step Detail Panel */}
          <div className="md:col-span-8 p-6 overflow-y-auto max-h-[60vh] md:max-h-none space-y-5 bg-[#090D18]">
            {/* Step Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl ${currentStepData.bgColor}`}>
                  <currentStepData.icon className={`w-6 h-6 ${currentStepData.color}`} />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                    Requirement {currentStepData.step} of 10
                  </span>
                  <h3 className="text-lg font-bold text-white">{currentStepData.title}</h3>
                </div>
              </div>

              {/* Step Action Button */}
              <button
                onClick={currentStepData.actionFn}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                <span>{currentStepData.actionLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Syllabus Concept Tag */}
            <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
                Syllabus
              </span>
              <span className="text-xs font-semibold text-slate-200 font-mono">
                {currentStepData.syllabusConcept}
              </span>
            </div>

            {/* Examiner Presentation Script */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider font-mono flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                What to Explain to the Examiner / Professor
              </h4>
              <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/20 text-xs text-slate-200 leading-relaxed font-sans shadow-inner">
                {currentStepData.examinerPitch}
              </div>
            </div>

            {/* C Source Code Implementation */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                Underlying C Source Code Implementation
              </h4>
              <div className="p-4 rounded-2xl bg-[#060912] border border-slate-800/80 font-mono text-[11px] text-cyan-300 overflow-x-auto shadow-inner leading-relaxed">
                <pre>{currentStepData.cCodeSnippet}</pre>
              </div>
            </div>

            {/* Step Navigation Controls */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-800/80">
              <button
                disabled={activeStep === 1}
                onClick={() => setActiveStep((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700"
              >
                ← Previous Requirement
              </button>
              <span className="text-xs font-mono text-slate-400">
                Step {activeStep} / 10
              </span>
              <button
                disabled={activeStep === 10}
                onClick={() => setActiveStep((p) => Math.min(10, p + 1))}
                className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-blue-500"
              >
                Next Requirement →
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
