import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Terminal,
  Maximize2,
  Minimize2,
  X,
  Trash2,
  Copy,
  Check,
  Filter,
  Activity,
  Cpu,
  Radio,
  ShieldCheck,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { telemetry, TelemetryLog } from '../services/telemetryService';

export const LiveTerminalConsole: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [copied, setCopied] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = telemetry.subscribe((newLogs) => {
      setLogs(newLogs);
    });
    return unsubscribe;
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (selectedSource !== 'ALL' && log.source !== selectedSource) return false;
    return true;
  });

  const handleCopyLogs = () => {
    const text = logs
      .map(
        (l) =>
          `[${l.timestamp}] [${l.source}] [${l.level}] ${l.message} ${
            l.details ? `(${l.details})` : ''
          }`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 select-none">
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="w-[92vw] sm:w-[560px] md:w-[680px] h-[420px] rounded-3xl bg-[#070B14]/95 border border-cyan-500/40 shadow-2xl backdrop-blur-2xl flex flex-col overflow-hidden saas-card"
          >
            {/* Console Header */}
            <div className="px-4 py-3 bg-[#0A101D] border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <Terminal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <span>IoT &amp; C-Engine Syslog</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Real-time hardware serial &amp; memory telemetry
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyLogs}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                  title="Copy terminal logs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => telemetry.clear()}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 transition-colors"
                  title="Clear log buffer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="px-3 py-2 bg-slate-950/80 border-b border-slate-800/80 flex items-center gap-1 overflow-x-auto text-[10px] font-mono">
              {['ALL', 'C-ENGINE', 'ANPR', 'BARRIER', 'SENSOR', 'BILLING'].map((src) => (
                <button
                  key={src}
                  onClick={() => setSelectedSource(src)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    selectedSource === src
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {src}
                </button>
              ))}
              <span className="ml-auto text-slate-500 pr-2">
                {filteredLogs.length} events
              </span>
            </div>

            {/* Log Stream Content */}
            <div className="flex-1 p-3.5 overflow-y-auto font-mono text-[11px] space-y-1.5 bg-[#050811]/90">
              {filteredLogs.map((log) => {
                const isError = log.level === 'ERROR';
                const isWarn = log.level === 'WARN';
                const isSuccess = log.level === 'SUCCESS';

                const sourceColor =
                  log.source === 'C-ENGINE'
                    ? 'text-cyan-400 bg-cyan-950/40 border-cyan-800/40'
                    : log.source === 'ANPR'
                    ? 'text-purple-400 bg-purple-950/40 border-purple-800/40'
                    : log.source === 'BARRIER'
                    ? 'text-amber-400 bg-amber-950/40 border-amber-800/40'
                    : log.source === 'SENSOR'
                    ? 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40'
                    : 'text-blue-400 bg-blue-950/40 border-blue-800/40';

                return (
                  <div
                    key={log.id}
                    className="p-1.5 rounded-lg bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800/50 flex flex-wrap items-baseline gap-2 transition-colors leading-relaxed"
                  >
                    <span className="text-slate-500 text-[10px] shrink-0">
                      [{log.timestamp}]
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded border font-bold shrink-0 ${sourceColor}`}
                    >
                      {log.source}
                    </span>
                    <span
                      className={`shrink-0 text-[10px] font-bold ${
                        isError
                          ? 'text-rose-400'
                          : isWarn
                          ? 'text-amber-400'
                          : isSuccess
                          ? 'text-emerald-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {log.message}
                    </span>
                    {log.details && (
                      <span className="text-slate-500 text-[10px] italic">
                        {log.details}
                      </span>
                    )}
                  </div>
                );
              })}
              <div ref={logsEndRef} />
            </div>

            {/* Terminal Status Footer */}
            <div className="px-4 py-2 bg-[#090F1C] border-t border-slate-800 text-[10px] font-mono text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Memory Pool: 0x00f32010 (Winsock2 WS2_32)</span>
              </span>
              <span className="text-emerald-400 font-semibold">99.98% Uptime</span>
            </div>
          </motion.div>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#0B132B] border-2 border-cyan-400 text-cyan-300 text-xs font-mono font-bold hover:bg-cyan-500/20 shadow-2xl shadow-cyan-500/30 transition-all backdrop-blur-2xl group cursor-pointer"
          >
            <Terminal className="w-4 h-4 text-cyan-400 group-hover:rotate-6 transition-transform" />
            <span className="tracking-wider">📟 IoT Syslog</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/80" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
