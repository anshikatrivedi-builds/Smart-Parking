import React from 'react';
import { motion } from 'framer-motion';
import { X, Printer, Download, CheckCircle2, ShieldCheck, QrCode } from 'lucide-react';
import { ExitReceipt } from '../types';

interface ReceiptModalProps {
  receipt: ExitReceipt | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ receipt, onClose }) => {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-[#0E1526] border border-slate-700/80 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8 relative saas-card"
      >
        {/* Modal Header */}
        <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
            <h3 className="font-extrabold text-white text-xs tracking-wider uppercase font-mono">
              PARKING TAX INVOICE & RECEIPT
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Receipt Container */}
        <div id="printable-receipt" className="p-6 text-slate-200 font-mono text-xs space-y-4">
          {/* Organization Banner */}
          <div className="text-center pb-4 border-b border-dashed border-slate-700 space-y-1">
            <h2 className="text-base font-black text-white tracking-widest uppercase">
              METRO SMART PARKING
            </h2>
            <p className="text-[11px] text-cyan-400 font-sans font-semibold">Automated C-Engine Smart Facility</p>
            <p className="text-[10px] text-slate-400">GSTIN: 27AABCM8899Z1Z5 • Terminal #04</p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[10px] bg-emerald-500/15 text-emerald-300 px-3 py-0.5 rounded-full border border-emerald-500/30 font-sans font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> PAYMENT SETTLED
            </div>
          </div>

          {/* Receipt Identifiers */}
          <div className="py-2 border-b border-dashed border-slate-700 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Receipt No:</span>
              <span className="font-bold text-white">{receipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Transaction ID:</span>
              <span className="text-slate-300">{receipt.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Session ID:</span>
              <span className="text-slate-400">{receipt.sessionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Settled At:</span>
              <span className="text-slate-300">{receipt.exitFormatted}</span>
            </div>
          </div>

          {/* Vehicle & Slot Info */}
          <div className="py-2 border-b border-dashed border-slate-700 space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Vehicle Reg:</span>
              <span className="font-black text-cyan-400 text-sm tracking-wider bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                {receipt.vehicleReg}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Vehicle Type:</span>
              <span className="text-slate-200">{receipt.vehicleType} ({receipt.vehicleSize})</span>
            </div>
            {receipt.ownerName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Driver / Owner:</span>
                <span className="text-slate-300">{receipt.ownerName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Assigned Slot:</span>
              <span className="font-bold text-amber-400">{receipt.slotId}</span>
            </div>
          </div>

          {/* Duration Breakdown */}
          <div className="py-2 border-b border-dashed border-slate-700 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Check-in Time:</span>
              <span className="text-slate-300">{receipt.entryFormatted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Check-out Time:</span>
              <span className="text-slate-300">{receipt.exitFormatted}</span>
            </div>
            <div className="flex justify-between font-bold text-white pt-1">
              <span>Total Duration:</span>
              <span>{receipt.durationFormatted} ({receipt.durationMinutes} min)</span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pl-2">
              <span>Day Time Billed (06:00-22:00):</span>
              <span>{receipt.dayHours} hrs</span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pl-2">
              <span>Night Time Billed (22:00-06:00):</span>
              <span>{receipt.nightHours} hrs</span>
            </div>
          </div>

          {/* Financial Calculation */}
          <div className="py-2 border-b border-dashed border-slate-700 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Day Charge (₹20/hr):</span>
              <span>{receipt.currencySymbol}{receipt.dayCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Night Charge (+25%):</span>
              <span>{receipt.currencySymbol}{receipt.nightCharge.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Base Parking Fee:</span>
              <span className="text-slate-200">{receipt.currencySymbol}{receipt.baseFee.toFixed(2)}</span>
            </div>

            {receipt.overstayFine > 0 && (
              <div className="flex justify-between text-rose-400 font-bold">
                <span>Overstay Fine ({receipt.overstayMinutes} min):</span>
                <span>+{receipt.currencySymbol}{receipt.overstayFine.toFixed(2)}</span>
              </div>
            )}

            {receipt.gracePeriodApplied && (
              <div className="text-[10px] text-emerald-400 italic">
                * Grace period applied (under 15 mins free)
              </div>
            )}

            {receipt.maxDailyCapApplied && (
              <div className="text-[10px] text-blue-400 italic">
                * Daily rate maximum cap applied (₹250/24h)
              </div>
            )}

            <div className="pt-2 border-t border-slate-700 flex justify-between text-sm font-black text-white">
              <span>TOTAL AMOUNT PAID:</span>
              <span className="text-emerald-400 text-base">
                {receipt.currencySymbol}{receipt.totalAmount.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 pt-1">
              <span>Payment Mode:</span>
              <span className="font-bold uppercase text-cyan-400 font-mono">{receipt.paymentMethod}</span>
            </div>
          </div>

          {/* Simulated Barcode / QR Section */}
          <div className="pt-2 flex flex-col items-center justify-center space-y-2 text-center">
            <div className="h-8 w-4/5 bg-slate-900 rounded-lg border border-slate-700 flex items-center justify-center px-4 overflow-hidden">
              <div className="w-full flex items-center justify-between text-slate-400 font-mono text-[9px] tracking-widest">
                || | |||| | ||| |||| | || |||| | ||| ||| | |||
              </div>
            </div>
            <p className="text-[9px] text-slate-400">
              Formula Audit: {receipt.formula}
            </p>
            <p className="text-[9px] text-slate-500">
              Thank you for parking with ParkOptima. Drive safely!
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/25 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Invoice</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
