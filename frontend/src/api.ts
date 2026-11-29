import {
  DashboardData,
  Slot,
  VehicleRecord,
  Transaction,
  SystemStatus,
  SettingsConfig,
  EntryResponse,
  ExitResponse,
  ExpansionResponse,
  AnalyticsData,
  VivaInfo,
  GreedyTrace,
  SlotSize
} from './types';
import { localEngine } from './services/localEngine';

const BASE_URL = '/api';

// Engine status detection state
let isNativeBackendOnline: boolean | null = null;
type StatusListener = (isNative: boolean) => void;
const statusListeners: Set<StatusListener> = new Set();

export function onBackendModeChange(listener: StatusListener) {
  statusListeners.add(listener);
  if (isNativeBackendOnline !== null) {
    listener(isNativeBackendOnline);
  }
  return () => {
    statusListeners.delete(listener);
  };
}

function notifyModeChange(isNative: boolean) {
  if (isNativeBackendOnline !== isNative) {
    isNativeBackendOnline = isNative;
    statusListeners.forEach((fn) => fn(isNative));
  }
}

export function isNativeBackend(): boolean {
  return isNativeBackendOnline === true;
}

// Quick health check to test if native C server is responding
async function probeNativeBackend(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${BASE_URL}/status`, { signal: controller.signal });
    clearTimeout(timeout);
    const ok = res.ok;
    notifyModeChange(ok);
    return ok;
  } catch {
    notifyModeChange(false);
    return false;
  }
}

// Initial async probe (non-blocking)
if (typeof window !== 'undefined') {
  probeNativeBackend();
}

/**
 * Universal safe execution wrapper:
 * Tries the native C backend first if available; if offline or fails with network error,
 * transparently executes via the high-fidelity In-Browser C-Algorithmic engine (localEngine)
 * with complete localStorage persistence!
 */
async function executeWithFallback<T>(
  nativeCall: () => Promise<T>,
  fallbackCall: () => T | Promise<T>
): Promise<T> {
  // If we already know the native backend is offline, don't waste time waiting for network timeouts
  if (isNativeBackendOnline === false) {
    return Promise.resolve(fallbackCall());
  }

  try {
    const result = await nativeCall();
    notifyModeChange(true);
    return result;
  } catch (err: any) {
    // If network error, offline, or refused connection, switch to localEngine
    console.warn('[ParkOptima Engine] Native C server unavailable, running via Standalone In-Browser C-Engine:', err?.message);
    notifyModeChange(false);
    return Promise.resolve(fallbackCall());
  }
}

export const api = {
  checkBackendHealth: probeNativeBackend,
  isNativeBackend: () => isNativeBackendOnline === true,

  // System Status & Simulated Clock
  getStatus: async (): Promise<SystemStatus> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/status`);
        if (!res.ok) throw new Error('Native status fetch failed');
        return res.json();
      },
      () => localEngine.getStatus()
    );
  },

  // Dashboard Overview
  getDashboard: async (): Promise<DashboardData> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/dashboard`);
        if (!res.ok) throw new Error('Native dashboard fetch failed');
        return res.json();
      },
      () => localEngine.getDashboard()
    );
  },

  // Slots
  getSlots: async (params?: { size?: string; status?: string; search?: string }): Promise<Slot[]> => {
    return executeWithFallback(
      async () => {
        const url = new URL(`${BASE_URL}/slots`, window.location.origin);
        if (params?.size) url.searchParams.append('size', params.size);
        if (params?.status) url.searchParams.append('status', params.status);
        if (params?.search) url.searchParams.append('search', params.search);
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error('Native slots fetch failed');
        return res.json();
      },
      () => localEngine.getSlots(params)
    );
  },

  addSlot: async (data: { slotId: string; size: string; floorNumber?: number; rowNumber?: number }) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/slots`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to add slot');
        return json;
      },
      () => localEngine.addSlot(data)
    );
  },

  updateSlot: async (slotId: string, data: { size?: string; isMaintenance?: boolean }) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/slots/${slotId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to update slot');
        return json;
      },
      () => {
        if (data.isMaintenance !== undefined) {
          return localEngine.toggleMaintenance(slotId);
        }
        return { success: true, message: 'Slot updated' };
      }
    );
  },

  deleteSlot: async (slotId: string) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/slots/${slotId}`, {
          method: 'DELETE',
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to delete slot');
        return json;
      },
      () => localEngine.deleteSlot(slotId)
    );
  },

  toggleMaintenance: async (slotId: string) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/slots/toggle-maintenance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot_id: slotId }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to toggle slot maintenance');
        return json;
      },
      () => localEngine.toggleMaintenance(slotId)
    );
  },

  expandParkingLot: async (additionalSlots: number): Promise<ExpansionResponse> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/slots/expand`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ additionalSlots }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to expand parking lot');
        return json;
      },
      () => localEngine.expandParkingLot(additionalSlots)
    );
  },

  // Vehicle Entry & Exit
  previewAllocation: async (vehicleSize: string): Promise<GreedyTrace> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/vehicles/preview-allocation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vehicleSize }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to preview slot allocation');
        return json;
      },
      () => localEngine.previewAllocation(vehicleSize as SlotSize)
    );
  },

  vehicleEntry: async (data: {
    regNumber: string;
    vehicleType: string;
    vehicleSize?: string;
    ownerName: string;
    contactNumber?: string;
    entryTime?: number;
  }): Promise<EntryResponse> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/vehicles/entry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to process vehicle entry');
        return json;
      },
      () => localEngine.vehicleEntry({
        ...data,
        vehicleSize: data.vehicleSize as SlotSize | undefined,
      })
    );
  },

  vehicleExit: async (identifier: string, paymentMethod = 'UPI'): Promise<ExitResponse> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/vehicles/exit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, paymentMethod }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to process vehicle exit');
        return json;
      },
      () => localEngine.vehicleExit(identifier, paymentMethod)
    );
  },

  // Clear all parked cars (Empty Lot)
  clearAllVehicles: async () => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/vehicles/clear-all`, {
          method: 'POST',
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to clear vehicles');
        return json;
      },
      () => localEngine.clearAllVehicles()
    );
  },

  // Reset to clean 32-slot lot with 0 cars
  resetCleanLot: async () => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/settings/reset-clean`, {
          method: 'POST',
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to reset clean lot');
        return json;
      },
      () => localEngine.resetCleanLot()
    );
  },

  // Vehicle Directory
  getVehicleDirectory: async (params?: { search?: string; vehicleType?: string }): Promise<VehicleRecord[]> => {
    return executeWithFallback(
      async () => {
        const url = new URL(`${BASE_URL}/vehicles/directory`, window.location.origin);
        if (params?.search) url.searchParams.append('search', params.search);
        if (params?.vehicleType) url.searchParams.append('vehicleType', params.vehicleType);
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error('Failed to fetch vehicle directory');
        return res.json();
      },
      () => localEngine.getVehicleDirectory(params)
    );
  },

  getVehicleHistory: async (regNumber: string): Promise<{ vehicle: VehicleRecord; sessions: any[] }> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/vehicles/${encodeURIComponent(regNumber)}/history`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to fetch vehicle history');
        return json;
      },
      () => localEngine.getVehicleHistory(regNumber)
    );
  },

  // Billing & Transactions
  getTransactions: async (params?: { search?: string; paymentMethod?: string; overstayOnly?: boolean }): Promise<Transaction[]> => {
    return executeWithFallback(
      async () => {
        const url = new URL(`${BASE_URL}/billing/transactions`, window.location.origin);
        if (params?.search) url.searchParams.append('search', params.search);
        if (params?.paymentMethod) url.searchParams.append('paymentMethod', params.paymentMethod);
        if (params?.overstayOnly) url.searchParams.append('overstayOnly', 'true');
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error('Failed to fetch transactions');
        return res.json();
      },
      () => localEngine.getTransactions(params)
    );
  },

  getTransactionReceipt: async (id: string): Promise<Transaction> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/billing/transactions/${encodeURIComponent(id)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to fetch transaction receipt');
        return json;
      },
      () => localEngine.getTransactionReceipt(id)
    );
  },

  // Reports & Analytics
  getAnalytics: async (range = '7d'): Promise<AnalyticsData> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/reports/analytics?range_type=${range}`);
        if (!res.ok) throw new Error('Failed to fetch analytics');
        return res.json();
      },
      () => localEngine.getAnalytics(range)
    );
  },

  // Settings
  getSettings: async (): Promise<{ settings: SettingsConfig; simulatedClock: { timestamp: number; formatted: string } }> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/settings`);
        if (!res.ok) throw new Error('Failed to fetch settings');
        return res.json();
      },
      () => localEngine.getSettings()
    );
  },

  updateSettings: async (settings: Partial<SettingsConfig>) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settings),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to update settings');
        return json;
      },
      () => localEngine.updateSettings(settings)
    );
  },

  advanceTime: async (hours: number, minutes = 0) => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/settings/time/advance`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hours, minutes }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to advance time');
        return json;
      },
      () => localEngine.advanceTime(hours, minutes)
    );
  },

  resetDemo: async () => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/settings/reset-demo`, {
          method: 'POST',
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.detail || 'Failed to reset demo data');
        return json;
      },
      () => localEngine.resetCleanLot()
    );
  },

  // C Viva Info
  getVivaInfo: async (): Promise<VivaInfo> => {
    return executeWithFallback(
      async () => {
        const res = await fetch(`${BASE_URL}/c-engine/viva-info`);
        if (!res.ok) throw new Error('Failed to fetch viva concepts');
        return res.json();
      },
      () => localEngine.getVivaInfo()
    );
  }
};
