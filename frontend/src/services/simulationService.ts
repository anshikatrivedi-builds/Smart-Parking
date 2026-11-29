import { api } from '../api';
import { SlotSize } from '../types';
import { sound } from './audioService';
import { telemetry } from './telemetryService';

interface SimVehicle {
  plate: string;
  type: string;
  size: SlotSize;
  owner: string;
  phone: string;
}

const SIM_VEHICLE_POOL: SimVehicle[] = [
  { plate: 'DL-01-AB-1234', type: 'Sedan', size: 'MEDIUM', owner: 'Rahul Sharma', phone: '+91 98110 22334' },
  { plate: 'MH-12-PQ-5544', type: 'SUV', size: 'LARGE', owner: 'Vikram Malhotra', phone: '+91 98220 55441' },
  { plate: 'KA-05-MJ-9988', type: 'Motorcycle', size: 'SMALL', owner: 'Priya Nair', phone: '+91 98450 11223' },
  { plate: 'TS-09-EV-3030', type: 'Hatchback', size: 'SMALL', owner: 'Karthik Rao', phone: '+91 98880 77665' },
  { plate: 'HR-26-TR-7711', type: 'Van', size: 'LARGE', owner: 'Metro Logistics', phone: '+91 98120 99887' },
  { plate: 'UP-32-ZZ-8899', type: 'Sedan', size: 'MEDIUM', owner: 'Amitav Ghosh', phone: '+91 99180 33445' },
  { plate: 'CH-01-BK-4455', type: 'Scooter', size: 'SMALL', owner: 'Simran Kaur', phone: '+91 98760 12345' },
  { plate: 'GA-03-TC-6677', type: 'Bus', size: 'LARGE', owner: 'Goa Coastal Tours', phone: '+91 94220 88990' },
  { plate: 'RJ-14-AX-2211', type: 'SUV', size: 'LARGE', owner: 'Rajendra Singh', phone: '+91 94140 55667' },
  { plate: 'WB-02-CV-9090', type: 'Hatchback', size: 'SMALL', owner: 'Debolina Roy', phone: '+91 98300 44556' },
];

class SimulationService {
  private timer: any = null;
  private running: boolean = false;
  private onDataChanged?: () => void;

  public isRunning(): boolean {
    return this.running;
  }

  public toggle(onDataChanged?: () => void): boolean {
    if (this.running) {
      this.stop();
      return false;
    } else {
      this.start(onDataChanged);
      return true;
    }
  }

  public start(onDataChanged?: () => void) {
    if (this.running) return;
    this.running = true;
    this.onDataChanged = onDataChanged;

    telemetry.addLog(
      'C-ENGINE',
      'INFO',
      'Autonomous live traffic simulation started (ANPR loops active)'
    );

    // Run first step in 3 seconds, then every 20 seconds
    this.timer = setTimeout(() => this.tick(), 3000);
  }

  public stop() {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    telemetry.addLog('C-ENGINE', 'WARN', 'Autonomous live traffic simulation paused');
  }

  private async tick() {
    if (!this.running) return;

    try {
      // Get current slots status from C API
      const slots = await api.getSlots();
      const occupied = slots.filter((s) => s.status === 'OCCUPIED');
      const available = slots.filter((s) => s.status === 'AVAILABLE');

      // Decide whether to enter or exit
      const shouldExit = occupied.length >= 12 || (occupied.length > 3 && Math.random() < 0.45);

      if (shouldExit && occupied.length > 0) {
        // Pick an occupied vehicle to exit
        const target = occupied[Math.floor(Math.random() * occupied.length)];
        if (target.vehicle_reg) {
          telemetry.addLog(
            'ANPR',
            'INFO',
            `Exit Gate Optical Scan: ${target.vehicle_reg} approaching Toll Barrier`,
            `Slot ${target.slot_id}`
          );

          sound.playBarrierMove();
          const exitRes = await api.vehicleExit(target.vehicle_reg, 'UPI');

          telemetry.addLog(
            'BILLING',
            'SUCCESS',
            `Toll Settled: ${target.vehicle_reg} Paid ₹${exitRes.receipt.totalAmount.toFixed(2)} (${exitRes.receipt.durationFormatted})`,
            `Tx: ${exitRes.receipt.transactionId}`
          );
          sound.playPaymentDing();
        }
      } else if (available.length > 0) {
        // Vehicle check-in
        const candidate = SIM_VEHICLE_POOL[Math.floor(Math.random() * SIM_VEHICLE_POOL.length)];
        // Generate minor random plate suffix to avoid duplicate plate collision
        const randomPlate = `${candidate.plate.slice(0, -2)}${Math.floor(10 + Math.random() * 89)}`;

        telemetry.addLog(
          'ANPR',
          'INFO',
          `Inflow Gate Optical Scan: Detected ${randomPlate} (${candidate.type})`,
          'Confidence 99.1%'
        );

        sound.playCameraShutter();

        const entryRes = await api.vehicleEntry({
          regNumber: randomPlate,
          vehicleType: candidate.type,
          vehicleSize: candidate.size,
          ownerName: candidate.owner,
          contactNumber: candidate.phone,
        });

        sound.playBarrierMove();
        telemetry.addLog(
          'C-ENGINE',
          'SUCCESS',
          `GreedySmallestFit: Allocated Slot ${entryRes.session.slotId} (${entryRes.session.slotSize}) to ${randomPlate}`,
          `Session: ${entryRes.session.sessionId}`
        );
        sound.playSuccessChime();
      }

      if (this.onDataChanged) {
        this.onDataChanged();
      }
    } catch (e: any) {
      console.warn('Simulation tick notice:', e.message);
    } finally {
      if (this.running) {
        // Next event in 18 to 26 seconds
        const nextInterval = 18000 + Math.floor(Math.random() * 8000);
        this.timer = setTimeout(() => this.tick(), nextInterval);
      }
    }
  }
}

export const simulator = new SimulationService();
