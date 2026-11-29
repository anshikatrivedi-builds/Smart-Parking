import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Filter,
  Car,
  User,
  Clock,
  DollarSign,
  History,
  X,
  Calendar,
  CreditCard,
  Receipt
} from 'lucide-react';
import { api } from '../api';
import { VehicleRecord } from '../types';

interface VehicleDirectoryPageProps {
  currencySymbol: string;
  onSelectReceipt: (receiptNumber: string) => void;
}

export const VehicleDirectoryPage: React.FC<VehicleDirectoryPageProps> = ({
  currencySymbol,
  onSelectReceipt,
}) => {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRecord | null>(null);
  const [vehicleSessions, setVehicleSessions] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const data = await api.getVehicleDirectory();
      setVehicles(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleOpenHistory = async (v: VehicleRecord) => {
    setSelectedVehicle(v);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const history = await api.getVehicleHistory(v.reg_number);
      setVehicleSessions(history.sessions);
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const filteredVehicles = vehicles.filter((v) => {
    if (typeFilter !== 'ALL' && v.vehicle_type !== typeFilter) return false;
    if (statusFilter !== 'ALL' && v.current_status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        v.reg_number.toLowerCase().includes(q) ||
        v.owner_name.toLowerCase().includes(q) ||
        (v.contact_number && v.contact_number.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-400" />
            Registered Vehicles Master Directory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Complete registry of all vehicles that have parked in the facility, tracking visit frequency, cumulative expenditure, and historical sessions.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
          Total Registered: <span className="text-white font-bold">{vehicles.length}</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search license plate, owner, or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'PARKED', 'EXITED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === st ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Vehicle Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Vehicle Types</option>
            <option value="Motorcycle">Motorcycle</option>
            <option value="Scooter">Scooter</option>
            <option value="Hatchback">Hatchback</option>
            <option value="Sedan">Sedan</option>
            <option value="SUV">SUV</option>
            <option value="Van">Van</option>
            <option value="Bus">Bus</option>
            <option value="Truck">Truck</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="rounded-3xl bg-[#111827]/80 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">License Plate</th>
                <th className="py-3.5 px-4">Type & Size</th>
                <th className="py-3.5 px-4">Owner / Contact</th>
                <th className="py-3.5 px-4">Total Visits</th>
                <th className="py-3.5 px-4">Total Spent</th>
                <th className="py-3.5 px-4">Current Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredVehicles.map((v) => {
                const isParked = v.current_status === 'PARKED';
                return (
                  <tr key={v.reg_number} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white tracking-wider">
                      {v.reg_number}
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      <span className="text-slate-200 font-medium block">{v.vehicle_type}</span>
                      <span className="text-[10px] text-slate-500 font-mono uppercase">{v.vehicle_size}</span>
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      <span className="text-slate-300 font-semibold block">{v.owner_name}</span>
                      <span className="text-[11px] text-slate-500">{v.contact_number || '--'}</span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white font-bold">
                        {v.total_visits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-emerald-400">
                      {currencySymbol}{v.total_spent.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      {isParked ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          Parked in {v.current_slot_id}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400">
                          Exited
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-sans">
                      <button
                        onClick={() => handleOpenHistory(v)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                      >
                        <History className="w-3.5 h-3.5 text-blue-400" />
                        <span>History</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vehicle Complete Parking History Modal */}
      {historyOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#111827] border border-slate-700 rounded-3xl max-w-2xl w-full p-6 shadow-2xl animate-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Car className="w-4 h-4 text-blue-400" />
                  Parking Sessions History — <span className="font-mono text-blue-400">{selectedVehicle.reg_number}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedVehicle.owner_name} • {selectedVehicle.vehicle_type} ({selectedVehicle.vehicle_size})
                </p>
              </div>

              <button
                onClick={() => setHistoryOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-12 text-center text-slate-400 font-mono text-xs">
                Loading historical sessions...
              </div>
            ) : vehicleSessions.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No past sessions recorded for this vehicle.
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {vehicleSessions.map((sess) => (
                  <div
                    key={sess.session_id}
                    className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-bold text-white">{sess.slot_id}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                          {sess.status}
                        </span>
                        <span className="text-slate-400 text-[10px]">{sess.session_id}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Duration: {sess.duration_minutes} min • Billed: {currencySymbol}{sess.total_amount?.toFixed(2) || '0.00'} ({sess.payment_method || 'PENDING'})
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-[11px] text-slate-400 block">
                        {new Date((sess.exit_time || sess.entry_time) * 1000).toLocaleDateString()}
                      </span>
                      {sess.overstay_fine > 0 && (
                        <span className="text-[10px] text-rose-400 font-bold">
                          +{currencySymbol}{sess.overstay_fine} Overstay
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
