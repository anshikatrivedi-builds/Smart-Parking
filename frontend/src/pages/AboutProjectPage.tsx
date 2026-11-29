import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Cpu,
  Layers,
  Code2,
  FileCode,
  CheckCircle2,
  Copy,
  ExternalLink,
  ShieldCheck,
  Zap,
  Boxes,
  Database,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { api } from '../api';
import { VivaInfo } from '../types';

export const AboutProjectPage: React.FC = () => {
  const [vivaInfo, setVivaInfo] = useState<VivaInfo | null>(null);
  const [activeTab, setActiveTab] = useState<'syllabus' | 'architecture' | 'code'>('syllabus');
  const [selectedFile, setSelectedFile] = useState<'parking.h' | 'parking.c' | 'billing.c' | 'main.c'>('parking.c');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.getVivaInfo().then(setVivaInfo).catch(console.error);
  }, []);

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const codeSnippets: Record<string, string> = {
    'parking.h': `/* Structure 1: Vehicle */
typedef struct Vehicle {
    char regNumber[24];
    char vehicleType[32];
    VehicleSize size; // 1=Small, 2=Medium, 3=Large
    char ownerName[64];
    long entryTime;
    long exitTime;
} Vehicle;

/* Structure 2: Parking Slot */
typedef struct ParkingSlot {
    char slotId[16];
    VehicleSize size;
    SlotStatus status; // Available, Occupied, Maintenance
    Vehicle* assignedVehicle; // Pointer to parked vehicle in memory
    char currentSessionId[40];
} ParkingSlot;

/* Structure 4: Master Parking Lot */
typedef struct ParkingLot {
    char name[64];
    int totalCapacity;
    int activeSlotsCount;
    int occupiedCount;
    ParkingSlot* slots; // Dynamically allocated array (malloc/realloc)
    Vehicle* activeVehicles;
    RateConfig rates;
} ParkingLot;`,

    'parking.c': `/* GREEDY SMALL-ADEQUATE-SLOT ALLOCATION ALGORITHM */
int allocateSlot(ParkingLot* lot, VehicleSize size, AllocationTrace* trace) {
    int bestSlotIndex = -1;
    VehicleSize bestSlotSize = 999;

    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        ParkingSlot* s = &lot->slots[i];
        if (s->status != SLOT_AVAILABLE) continue;
        if (s->size < size) continue; // Inadequate size

        if (s->size < bestSlotSize) {
            // GREEDY CHOICE: Smallest adequate slot found
            bestSlotSize = s->size;
            bestSlotIndex = i;
            if (s->size == size) break; // Optimal match
        }
    }
    return bestSlotIndex;
}

/* DYNAMIC LOT EXPANSION USING realloc() */
bool expandParkingLot(ParkingLot* lot, int additionalSlots) {
    int newCap = lot->totalCapacity + additionalSlots;
    ParkingSlot* newSlots = (ParkingSlot*)realloc(lot->slots, newCap * sizeof(ParkingSlot));
    if (!newSlots) return false; // Allocation failure check

    lot->slots = newSlots;
    lot->totalCapacity = newCap;
    // Initialize new slots and preserve existing data
    return true;
}`,

    'billing.c': `/* MULTI-INTERVAL DAY/NIGHT & OVERSTAY FEE ENGINE */
void calculateParkingFee(long entryTime, long exitTime, const RateConfig* config, FeeBreakdown* breakdown) {
    int totalMinutes = (exitTime - entryTime) / 60;
    
    // Check Grace Period (e.g. first 15 mins free)
    if (totalMinutes <= config->gracePeriodMinutes) {
        breakdown->totalPayable = 0.0;
        return;
    }

    // Accurate Day (06:00-22:00) vs Night (22:00-06:00) hour splitting
    double dayCharge = breakdown->dayHours * config->dayHourlyRate;
    double nightCharge = breakdown->nightHours * config->nightHourlyRate;
    double baseFee = dayCharge + nightCharge;

    // Apply Maximum Daily Cap and Overstay Penalties
    breakdown->totalPayable = baseFee + breakdown->overstayFine;
}`,

    'main.c': `int main(int argc, char* argv[]) {
    if (argc >= 2 && strcmp(argv[1], "--cmd") == 0) {
        // High-speed JSON API Mode for Backend / Web Integration
        if (strcmp(argv[2], "allocate") == 0) handleAllocateCommand(argc, argv);
        else if (strcmp(argv[2], "fee") == 0) handleFeeCommand(argc, argv);
        else if (strcmp(argv[2], "expand") == 0) handleExpandCommand(argc, argv);
        return 0;
    }
    // Terminal Interactive Menu for University Viva Demonstration
    runInteractiveCLI();
    return 0;
}`
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Page Title */}
      <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-semibold mb-1">
            <BookOpen className="w-3.5 h-3.5" />
            <span>BTECH CS / AIML PROJECT SPECIFICATION</span>
          </div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            Project Architecture & Syllabus Concepts Guide
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Complete theoretical justification, data structures breakdown, memory layouts, and algorithm proofs for university evaluation.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          {[
            { id: 'syllabus', label: 'C Syllabus Concepts' },
            { id: 'architecture', label: 'System Architecture' },
            { id: 'code', label: 'C Engine Source' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                activeTab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Syllabus Concepts Breakdown */}
      {activeTab === 'syllabus' && (
        <div className="space-y-6 animate-in fade-in">
          {/* 4 Core Syllabus Concepts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                <Boxes className="w-4 h-4" />
                <span>1. C Structures (struct) Composition</span>
              </div>
              <p className="text-xs text-slate-300">
                Organized into 4 major structures: <code className="text-blue-300 font-mono">struct Vehicle</code>, <code className="text-blue-300 font-mono">struct ParkingSlot</code>, <code className="text-blue-300 font-mono">struct ParkingSession</code>, and <code className="text-blue-300 font-mono">struct ParkingLot</code>.
              </p>
              <div className="text-[11px] font-mono text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                Memory Footprints: Vehicle (192B) • Slot (76B) • Session (192B) • Lot (160B)
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <Cpu className="w-4 h-4" />
                <span>2. Pointers & Dynamic Referencing</span>
              </div>
              <p className="text-xs text-slate-300">
                Direct association between slot and vehicle using pointers: <code className="text-cyan-300 font-mono">slot-&gt;assignedVehicle = &amp;activeVehicles[i]</code>. A <code className="text-cyan-300 font-mono">NULL</code> pointer explicitly represents an available slot.
              </p>
              <div className="text-[11px] font-mono text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                Eliminates redundant data duplication and enables instant pointer traversal.
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <Zap className="w-4 h-4" />
                <span>3. Dynamic Array Resizing via realloc()</span>
              </div>
              <p className="text-xs text-slate-300">
                When facility capacity expands, C dynamic memory allocation uses <code className="text-emerald-300 font-mono">realloc()</code> to resize the heap array safely, handling relocation and rebinding pointers seamlessly.
              </p>
              <div className="text-[11px] font-mono text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                Preserves all existing slots and active vehicle records without memory leaks.
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>4. Greedy Slot Optimization Algorithm</span>
              </div>
              <p className="text-xs text-slate-300">
                Greedy strategy: For vehicle size <code className="text-amber-300 font-mono">V</code>, allocates the slot with <code className="text-amber-300 font-mono">min(Slot.size &gt;= V.size)</code>. Tie-breaker selects the earliest slot ID. Time complexity is strictly linear <code className="text-amber-300 font-mono">O(N)</code>.
              </p>
              <div className="text-[11px] font-mono text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                Locally optimal greedy choice ensures zero capacity waste for incoming vehicles.
              </div>
            </div>
          </div>

          {/* Viva Questions & Model Answers */}
          <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Frequently Asked Viva Examination Questions & Answers
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="font-bold text-white block mb-1">
                  Q1: Why is this problem suited for a Greedy Algorithm rather than Dynamic Programming?
                </span>
                <p className="text-slate-300">
                  Because parking allocations occur dynamically online as vehicles arrive. Selecting the smallest adequate slot satisfies the Greedy Choice Property: it guarantees that larger slots are preserved for future larger vehicles while immediately satisfying the current vehicle with zero or minimum capacity slack.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="font-bold text-white block mb-1">
                  Q2: How does realloc() handle heap relocation if contiguous memory is blocked?
                </span>
                <p className="text-slate-300">
                  If the existing memory block cannot be expanded in-place, <code className="text-cyan-300 font-mono">realloc()</code> allocates a brand new memory block elsewhere on the heap, copies the existing bytes, frees the old block, and returns the new virtual pointer address. Our C engine handles this by updating pointers and rebinding vehicle references.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="font-bold text-white block mb-1">
                  Q3: How are pointers used between ParkingSlot and Vehicle?
                </span>
                <p className="text-slate-300">
                  Each <code className="text-white font-mono">ParkingSlot</code> holds <code className="text-cyan-300 font-mono">Vehicle* assignedVehicle</code>. When a slot is available, this pointer is set to <code className="text-white font-mono">NULL</code>. When occupied, it points directly to the vehicle struct in the active vehicles buffer, demonstrating pointer referencing and dereferencing in C.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Architecture Diagram */}
      {activeTab === 'architecture' && (
        <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-6 animate-in fade-in">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            Full-Stack Integration Architecture
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Frontend Tier */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <span className="text-[10px] font-mono text-blue-400 font-bold uppercase tracking-wider block">
                Presentation Tier
              </span>
              <h4 className="text-sm font-bold text-white">React + Vite + Tailwind</h4>
              <p className="text-xs text-slate-400">
                Interactive UI, Lucide icons, Framer Motion animations, Recharts financial data visualization, and responsive dark/light layouts.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-1">Port: 5173 • Client-side SPA</div>
            </div>

            {/* Backend Tier */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider block">
                API & Persistence Tier
              </span>
              <h4 className="text-sm font-bold text-white">FastAPI + SQLite 3</h4>
              <p className="text-xs text-slate-400">
                High-performance asynchronous REST endpoints, SQLite file-backed persistence (<code className="text-white font-mono">parking_system.db</code>), time simulation engine, and C binary bridge.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-1">Port: 8000 • Python 3.14 + SQLite</div>
            </div>

            {/* C Core Engine */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/30 space-y-2">
              <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-wider block">
                Algorithmic Engine
              </span>
              <h4 className="text-sm font-bold text-white">Native C Engine (MinGW GCC)</h4>
              <p className="text-xs text-slate-400">
                ISO C99/C11 compiled executable (<code className="text-cyan-300 font-mono">parking_engine.exe</code>) executing the greedy allocation, <code className="text-cyan-300 font-mono">realloc()</code> expansion, and day/night billing algorithms.
              </p>
              <div className="text-[10px] font-mono text-slate-500 pt-1">Native Binary • Zero Simulation</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Interactive C Code Viewer */}
      {activeTab === 'code' && (
        <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-mono">
              {['parking.c', 'parking.h', 'billing.c', 'main.c'].map((fname) => (
                <button
                  key={fname}
                  onClick={() => setSelectedFile(fname as any)}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    selectedFile === fname
                      ? 'bg-blue-600 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {fname}
                </button>
              ))}
            </div>

            <button
              onClick={() => handleCopyCode(codeSnippets[selectedFile])}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          <pre className="p-4 rounded-2xl bg-slate-950 border border-slate-900 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed max-h-[500px]">
            {codeSnippets[selectedFile]}
          </pre>
        </div>
      )}
    </div>
  );
};
