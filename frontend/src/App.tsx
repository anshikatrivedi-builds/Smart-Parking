import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/Sidebar';
import { TopNavbar } from './components/TopNavbar';
import { OverviewPage } from './pages/OverviewPage';
import { LiveParkingPage } from './pages/LiveParkingPage';
import { VehicleEntryPage } from './pages/VehicleEntryPage';
import { VehicleExitPage } from './pages/VehicleExitPage';
import { GreedyVisualizerPage } from './pages/GreedyVisualizerPage';
import { SlotManagementPage } from './pages/SlotManagementPage';
import { VehicleDirectoryPage } from './pages/VehicleDirectoryPage';
import { BillingPage } from './pages/BillingPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutProjectPage } from './pages/AboutProjectPage';

import { ReceiptModal } from './components/ReceiptModal';
import { GatePassModal } from './components/GatePassModal';
import { SlotDetailModal } from './components/SlotDetailModal';
import { DemoModeModal } from './components/DemoModeModal';
import { LiveTerminalConsole } from './components/LiveTerminalConsole';

import { api } from './api';
import { DashboardData, EntryResponse, ExitReceipt, ExitResponse, Slot, SystemStatus } from './types';

export function App() {
  const [currentPage, setCurrentPage] = useState<string>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Core Data States
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals & Interaction States
  const [selectedSlotForDetail, setSelectedSlotForDetail] = useState<Slot | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ExitReceipt | null>(null);
  const [activeGatePass, setActiveGatePass] = useState<EntryResponse | null>(null);
  const [preselectedExitId, setPreselectedExitId] = useState<string>('');
  const [demoModeOpen, setDemoModeOpen] = useState<boolean>(false);

  // Fetch all primary live data
  const refreshAllData = async () => {
    try {
      const [dash, slotList, stat] = await Promise.all([
        api.getDashboard(),
        api.getSlots(),
        api.getStatus(),
      ]);
      setDashboardData(dash);
      setSlots(slotList);
      setSystemStatus(stat);
    } catch (err) {
      console.error('Error fetching parking system data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
    // Heartbeat sync every 15 seconds
    const interval = setInterval(refreshAllData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleAdvanceTime = async (hours: number) => {
    try {
      if (hours > 0) {
        await api.advanceTime(hours);
      }
      await refreshAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to advance time');
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.resetDemo();
      await refreshAllData();
      alert('Demo data has been reset to default state.');
    } catch (err: any) {
      alert(err.message || 'Failed to reset demo data');
    }
  };

  const handleVehicleEntrySuccess = (entryRes: EntryResponse) => {
    setActiveGatePass(entryRes);
    refreshAllData();
  };

  const handleVehicleExitSuccess = (exitRes: ExitResponse) => {
    setActiveReceipt(exitRes.receipt);
    refreshAllData();
  };

  const handleOpenReceiptModal = async (receiptNumber: string) => {
    try {
      const tx = await api.getTransactionReceipt(receiptNumber);
      const exitReceipt: ExitReceipt = {
        receiptNumber: tx.receipt_number,
        transactionId: tx.transaction_id,
        sessionId: tx.session_id,
        vehicleReg: tx.vehicle_reg,
        vehicleType: tx.vehicle_type || 'Vehicle',
        vehicleSize: 'MEDIUM',
        ownerName: tx.owner_name || 'Driver',
        slotId: tx.slot_id,
        entryTime: tx.entry_time,
        exitTime: tx.exit_time,
        entryFormatted: new Date(tx.entry_time * 1000).toLocaleString(),
        exitFormatted: new Date(tx.exit_time * 1000).toLocaleString(),
        durationMinutes: tx.duration_minutes,
        durationFormatted: `${Math.floor(tx.duration_minutes / 60)}h ${tx.duration_minutes % 60}m`,
        dayHours: Math.ceil(tx.duration_minutes / 60),
        nightHours: 0,
        dayCharge: tx.base_fee,
        nightCharge: 0,
        baseFee: tx.base_fee,
        overstayFine: tx.overstay_fine,
        overstayMinutes: tx.overstay_fine > 0 ? (tx.duration_minutes - 480) : 0,
        gracePeriodApplied: tx.duration_minutes <= 15,
        maxDailyCapApplied: false,
        totalAmount: tx.total_amount,
        currencySymbol: dashboardData?.currencySymbol || '₹',
        paymentMethod: tx.payment_method,
        paymentStatus: 'PAID',
        formula: tx.formula || `Base(${tx.base_fee}) + Fine(${tx.overstay_fine})`,
      };
      setActiveReceipt(exitReceipt);
    } catch (err: any) {
      console.error('Error opening receipt:', err);
    }
  };

  const handleQuickExitFromSlot = (identifier: string) => {
    setPreselectedExitId(identifier);
    setCurrentPage('vehicle-exit');
  };

  const handleToggleMaintenance = async (slotId: string) => {
    try {
      await api.toggleMaintenance(slotId);
      refreshAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle maintenance');
    }
  };

  const currencySymbol = dashboardData?.currencySymbol || '₹';

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-[#070B14] text-slate-100' : 'bg-slate-50 text-slate-900'} relative selection:bg-cyan-500/30 selection:text-cyan-200`}>
      {/* Background Ambient Mesh Light */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(14,165,233,0.12),rgba(255,255,255,0))]" />

      {/* Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'pl-20' : 'pl-64'} flex flex-col min-h-screen relative z-10`}>
        {/* Top Navbar */}
        <TopNavbar
          currentPage={currentPage}
          status={systemStatus}
          onNavigate={setCurrentPage}
          onAdvanceTime={handleAdvanceTime}
          onResetDemo={handleResetDemo}
          theme={theme}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onOpenDemoGuide={() => setDemoModeOpen(true)}
          onRefreshData={refreshAllData}
        />

        {/* Dynamic Page Router with Framer Motion AnimatePresence */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              {currentPage === 'overview' && (
                <OverviewPage
                  data={dashboardData}
                  slots={slots}
                  loading={loading}
                  onNavigate={setCurrentPage}
                  onSelectSlot={setSelectedSlotForDetail}
                  onAdvanceTime={handleAdvanceTime}
                  onSelectTransaction={handleOpenReceiptModal}
                />
              )}

              {currentPage === 'live-parking' && (
                <LiveParkingPage
                  slots={slots}
                  currencySymbol={currencySymbol}
                  onSelectSlot={setSelectedSlotForDetail}
                  onNavigate={setCurrentPage}
                  onRefresh={refreshAllData}
                />
              )}

              {currentPage === 'vehicle-entry' && (
                <VehicleEntryPage
                  onEntrySuccess={handleVehicleEntrySuccess}
                  currencySymbol={currencySymbol}
                />
              )}

              {currentPage === 'vehicle-exit' && (
                <VehicleExitPage
                  slots={slots}
                  currencySymbol={currencySymbol}
                  onExitSuccess={handleVehicleExitSuccess}
                  preselectedIdentifier={preselectedExitId}
                />
              )}

              {currentPage === 'greedy-visualizer' && (
                <GreedyVisualizerPage />
              )}

              {currentPage === 'slot-management' && (
                <SlotManagementPage
                  slots={slots}
                  onRefreshSlots={refreshAllData}
                  currencySymbol={currencySymbol}
                />
              )}

              {currentPage === 'vehicle-directory' && (
                <VehicleDirectoryPage
                  currencySymbol={currencySymbol}
                  onSelectReceipt={handleOpenReceiptModal}
                />
              )}

              {currentPage === 'billing' && (
                <BillingPage
                  currencySymbol={currencySymbol}
                  onSelectReceipt={handleOpenReceiptModal}
                />
              )}

              {currentPage === 'reports' && (
                <ReportsPage
                  currencySymbol={currencySymbol}
                />
              )}

              {currentPage === 'settings' && (
                <SettingsPage
                  onSettingsUpdated={refreshAllData}
                  onAdvanceTime={handleAdvanceTime}
                  onResetDemo={handleResetDemo}
                />
              )}

              {currentPage === 'about-project' && (
                <AboutProjectPage />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Interactive Modals */}
      <AnimatePresence>
        {selectedSlotForDetail && (
          <SlotDetailModal
            slot={selectedSlotForDetail}
            currencySymbol={currencySymbol}
            onClose={() => setSelectedSlotForDetail(null)}
            onExitVehicle={handleQuickExitFromSlot}
            onToggleMaintenance={handleToggleMaintenance}
          />
        )}

        {activeReceipt && (
          <ReceiptModal
            receipt={activeReceipt}
            onClose={() => setActiveReceipt(null)}
          />
        )}

        {activeGatePass && (
          <GatePassModal
            entryData={activeGatePass}
            onClose={() => setActiveGatePass(null)}
          />
        )}

        <DemoModeModal
          isOpen={demoModeOpen}
          onClose={() => setDemoModeOpen(false)}
          onNavigate={setCurrentPage}
          onResetDemo={handleResetDemo}
          onAdvanceTime={handleAdvanceTime}
        />
      </AnimatePresence>

      {/* Floating IoT & C-Engine Syslog Terminal */}
      <LiveTerminalConsole />
    </div>
  );
}

export default App;
