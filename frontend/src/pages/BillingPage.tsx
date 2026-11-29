import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Search,
  Filter,
  DollarSign,
  Download,
  CreditCard,
  QrCode,
  Banknote,
  Printer,
  Calendar,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';
import { api } from '../api';
import { Transaction } from '../types';

interface BillingPageProps {
  currencySymbol: string;
  onSelectReceipt: (receiptNumber: string) => void;
}

export const BillingPage: React.FC<BillingPageProps> = ({
  currencySymbol,
  onSelectReceipt,
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [overstayOnly, setOverstayOnly] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const data = await api.getTransactions({
        search: search.trim() || undefined,
        paymentMethod: paymentMethod !== 'ALL' ? paymentMethod : undefined,
        overstayOnly: overstayOnly || undefined,
      });
      setTransactions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search, paymentMethod, overstayOnly]);

  // Aggregate metrics
  const totalRevenue = transactions.reduce((sum, tx) => sum + (tx.total_amount || 0), 0);
  const totalFines = transactions.reduce((sum, tx) => sum + (tx.overstay_fine || 0), 0);
  const avgTicket = transactions.length > 0 ? totalRevenue / transactions.length : 0;

  // Real CSV Export
  const handleExportCSV = () => {
    if (transactions.length === 0) return;

    const headers = [
      'Receipt Number',
      'Transaction ID',
      'License Plate',
      'Slot ID',
      'Duration (min)',
      'Base Fee',
      'Overstay Fine',
      'Total Amount',
      'Payment Method',
      'Timestamp'
    ];

    const rows = transactions.map((t) => [
      t.receipt_number,
      t.transaction_id,
      t.vehicle_reg,
      t.slot_id,
      t.duration_minutes,
      t.base_fee,
      t.overstay_fine,
      t.total_amount,
      t.payment_method,
      new Date(t.timestamp * 1000).toISOString()
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `parkoptima_transactions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Metrics */}
      <div className="p-6 rounded-3xl bg-[#111827]/80 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-400" />
            Billing Transactions & Digital Receipts
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Persisted ledger of settled parking sessions, tax invoices, simulated UPI/Card payments, and CSV export.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all hover:scale-[1.02] active:scale-95 shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span>Export CSV Ledger</span>
        </button>
      </div>

      {/* Aggregate Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block mb-1">Total Settled Revenue</span>
          <div className="text-2xl font-mono font-extrabold text-emerald-400">
            {currencySymbol}{totalRevenue.toFixed(2)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block mb-1">Total Invoices Issued</span>
          <div className="text-2xl font-mono font-extrabold text-white">
            {transactions.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block mb-1">Overstay Fines Collected</span>
          <div className="text-2xl font-mono font-extrabold text-rose-400">
            {currencySymbol}{totalFines.toFixed(2)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800">
          <span className="text-xs text-slate-400 font-medium block mb-1">Average Ticket Size</span>
          <div className="text-2xl font-mono font-extrabold text-blue-400">
            {currencySymbol}{avgTicket.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[#111827]/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt #, plate, or slot ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Payment Method Filter */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'UPI', 'CARD', 'CASH'].map((pm) => (
              <button
                key={pm}
                onClick={() => setPaymentMethod(pm)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  paymentMethod === pm ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>

          {/* Overstay Only Toggle */}
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={overstayOnly}
              onChange={(e) => setOverstayOnly(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0"
            />
            <span>Overstay Infractions Only</span>
          </label>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-3xl bg-[#111827]/80 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Receipt Number</th>
                <th className="py-3.5 px-4">Vehicle Plate</th>
                <th className="py-3.5 px-4">Slot</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4">Base Fee</th>
                <th className="py-3.5 px-4">Fine</th>
                <th className="py-3.5 px-4">Total Paid</th>
                <th className="py-3.5 px-4">Payment Method</th>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-white tracking-wide">
                    {tx.receipt_number}
                  </td>

                  <td className="py-3.5 px-4 font-bold text-blue-400">
                    {tx.vehicle_reg}
                  </td>

                  <td className="py-3.5 px-4 text-slate-300">
                    {tx.slot_id}
                  </td>

                  <td className="py-3.5 px-4 text-slate-400 font-sans">
                    {Math.floor(tx.duration_minutes / 60)}h {tx.duration_minutes % 60}m
                  </td>

                  <td className="py-3.5 px-4 text-slate-300">
                    {currencySymbol}{tx.base_fee.toFixed(2)}
                  </td>

                  <td className="py-3.5 px-4">
                    {tx.overstay_fine > 0 ? (
                      <span className="text-rose-400 font-bold">
                        +{currencySymbol}{tx.overstay_fine.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-slate-600">--</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 font-bold text-emerald-400 text-sm">
                    {currencySymbol}{tx.total_amount.toFixed(2)}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                      {tx.payment_method}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-400 font-sans text-[11px]">
                    {new Date(tx.timestamp * 1000).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>

                  <td className="py-3.5 px-4 text-right font-sans">
                    <button
                      onClick={() => onSelectReceipt(tx.receipt_number)}
                      className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600 hover:text-white text-blue-400 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Invoice</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
