export interface TelemetryLog {
  id: string;
  timestamp: string;
  source: 'C-ENGINE' | 'ANPR' | 'BARRIER' | 'SENSOR' | 'BILLING';
  level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';
  message: string;
  details?: string;
}

type LogListener = (logs: TelemetryLog[]) => void;

class TelemetryService {
  private logs: TelemetryLog[] = [];
  private listeners: Set<LogListener> = new Set();
  private maxLogs: number = 200;

  constructor() {
    // Seed initial operational telemetry
    this.addLog(
      'C-ENGINE',
      'INFO',
      'Pure C Winsock2 Engine online (MinGW GCC 6.3.0, port 8000, pid active)'
    );
    this.addLog(
      'SENSOR',
      'INFO',
      '32 Ultrasonic Bay Transceivers initialized (Frequency 40kHz, HC-SR04 cluster)'
    );
    this.addLog(
      'BARRIER',
      'INFO',
      'Dual optical barrier gates calibrated (Gate A Inflow / Gate B Outflow)'
    );
    this.addLog(
      'ANPR',
      'INFO',
      'Optical Character Recognition Neural Model loaded (Confidence threshold >= 95.0%)'
    );
  }

  public getLogs(): TelemetryLog[] {
    return [...this.logs];
  }

  public addLog(
    source: 'C-ENGINE' | 'ANPR' | 'BARRIER' | 'SENSOR' | 'BILLING',
    level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR',
    message: string,
    details?: string
  ) {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(
      now.getMilliseconds()
    ).padStart(3, '0')}`;

    const newLog: TelemetryLog = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: timeStr,
      source,
      level,
      message,
      details,
    };

    this.logs.unshift(newLog);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    this.notify();
  }

  public clear() {
    this.logs = [];
    this.notify();
  }

  public subscribe(listener: LogListener): () => void {
    this.listeners.add(listener);
    listener([...this.logs]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const current = [...this.logs];
    this.listeners.forEach((fn) => fn(current));
  }
}

export const telemetry = new TelemetryService();
