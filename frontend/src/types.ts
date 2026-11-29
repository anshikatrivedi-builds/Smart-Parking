export type SlotSize = 'SMALL' | 'MEDIUM' | 'LARGE';
export type SlotStatusType = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';

export interface Slot {
  slot_id: string;
  size: SlotSize;
  status: SlotStatusType;
  is_maintenance: number;
  floor_number: number;
  row_number: number;
  session_id?: string | null;
  vehicle_reg?: string | null;
  vehicle_type?: string | null;
  vehicle_size?: SlotSize | null;
  owner_name?: string | null;
  contact_number?: string | null;
  entry_time?: number | null;
  durationMinutes: number;
  isOverstay: boolean;
  estimatedFee: number;
  overstayFine: number;
}

export interface DashboardMetrics {
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
  maintenanceSlots: number;
  occupancyPercentage: number;
  activeVehicles: number;
  todayRevenue: number;
  todayFines: number;
  todayEntries: number;
  todayExits: number;
  overstayVehicles: number;
  totalCapacity: number;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  sizeBreakdown: {
    [key in SlotSize]?: { total: number; occupied: number };
  };
  recentTransactions: Transaction[];
  currencySymbol: string;
  simulatedTime: number;
}

export interface Transaction {
  transaction_id: string;
  receipt_number: string;
  session_id: string;
  vehicle_reg: string;
  slot_id: string;
  entry_time: number;
  exit_time: number;
  duration_minutes: number;
  base_fee: number;
  overstay_fine: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  timestamp: number;
  formula?: string;
  owner_name?: string;
  vehicle_type?: string;
}

export interface VehicleRecord {
  reg_number: string;
  vehicle_type: string;
  vehicle_size: SlotSize;
  owner_name: string;
  contact_number?: string;
  total_visits: number;
  total_spent: number;
  last_visit: number;
  created_at: number;
  current_status: 'PARKED' | 'EXITED';
  current_slot_id?: string | null;
  current_entry_time?: number | null;
}

export interface SystemStatus {
  status: string;
  c_engine: {
    online: boolean;
    compiler: string;
    architecture: string;
    executable: string;
  };
  database: {
    type: string;
    persistence: string;
    connected: boolean;
  };
  simulated_clock: {
    timestamp: number;
    iso: string;
    formatted: string;
    hour: number;
    is_night: boolean;
  };
}

export interface SettingsConfig {
  parking_name: string;
  day_hourly_rate: number;
  night_hourly_rate: number;
  min_fee: number;
  grace_period_minutes: number;
  max_daily_cap: number;
  max_duration_hours: number;
  overstay_fine_per_hour: number;
  day_start_hour?: number;
  night_start_hour?: number;
  currency_symbol: string;
}

export interface AllocationStep {
  slotId: string;
  slotSize: SlotSize;
  status: number;
  isAdequate: boolean;
  isConsidered: boolean;
  reason: string;
}

export interface GreedyTrace {
  requestedSize: SlotSize;
  chosenSlotId: string;
  chosenSlotSize: SlotSize;
  steps: AllocationStep[];
  totalSlotsEvaluated?: number;
  adequateSlotsFound?: number;
  message?: string;
}

export interface EntryResponse {
  success: boolean;
  message: string;
  session: {
    sessionId: string;
    vehicleReg: string;
    vehicleType: string;
    vehicleSize: SlotSize;
    ownerName: string;
    slotId: string;
    slotSize: SlotSize;
    entryTime: number;
    entryTimeFormatted: string;
  };
  cPointerLink: {
    vehicleMemoryAddress: string;
    slotMemoryAddress: string;
    cPointerSyntax: string;
  };
  greedyTrace: GreedyTrace;
}

export interface ExitReceipt {
  receiptNumber: string;
  transactionId: string;
  sessionId: string;
  vehicleReg: string;
  vehicleType: string;
  vehicleSize: SlotSize;
  ownerName: string;
  slotId: string;
  entryTime: number;
  exitTime: number;
  entryFormatted: string;
  exitFormatted: string;
  durationMinutes: number;
  durationFormatted: string;
  dayHours: number;
  nightHours: number;
  dayCharge: number;
  nightCharge: number;
  baseFee: number;
  overstayFine: number;
  overstayMinutes: number;
  gracePeriodApplied: boolean;
  maxDailyCapApplied: boolean;
  totalAmount: number;
  currencySymbol: string;
  paymentMethod: string;
  paymentStatus: string;
  formula: string;
}

export interface ExitResponse {
  success: boolean;
  message: string;
  receipt: ExitReceipt;
}

export interface ExpansionResponse {
  success: boolean;
  message: string;
  dynamicMemory: {
    cFunction: string;
    previousCapacity: number;
    additionalSlots: number;
    newCapacity: number;
    oldMemoryAddress: string;
    newMemoryAddress: string;
    heapBlockRelocated: boolean;
  };
  newSlots: Array<{ slotId: string; size: SlotSize }>;
}

export interface AnalyticsData {
  range: string;
  dailyRevenue: Array<{
    date: string;
    baseRevenue: number;
    fineRevenue: number;
    totalRevenue: number;
    transactions: number;
  }>;
  hourlyActivity: Array<{
    hour: string;
    entries: number;
    exits: number;
  }>;
  vehicleTypeDistribution: Array<{
    type: string;
    count: number;
  }>;
  slotUtilization: Array<{
    size: SlotSize;
    total: number;
    occupied: number;
    utilizationPercent: number;
  }>;
  summary: {
    totalEntries: number;
    totalExits: number;
    totalRevenue: number;
    averageDurationMinutes: number;
    overstayCount: number;
    totalFinesCollected: number;
  };
}

export interface VivaInfo {
  project: string;
  syllabusConcepts: string[];
  algorithm: {
    name: string;
    timeComplexity: string;
    spaceComplexity: string;
    greedyChoiceProperty: string;
    optimalSubstructure: string;
  };
  structures: Array<{
    name: string;
    sizeBytes: number;
  }>;
}
