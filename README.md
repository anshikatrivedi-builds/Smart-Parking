# 🅿️ ParkOptima: Smart Parking Management System with Slot Optimization
### B.Tech Computer Science / Artificial Intelligence & Machine Learning Project
**Core Syllabus Focus:** C Programming, Structures, Pointers, Arrays, Loops, Dynamic Memory Allocation (`malloc`, `realloc`, `free`), Greedy Algorithms, Time-Interval Billing & Full-Stack System Integration.

---

## 🌟 Executive Summary

**ParkOptima** is an enterprise-grade Smart Parking Management System engineered with a **100% Pure C Backend** compiled with MinGW GCC and a modern, high-performance **React + TypeScript + Tailwind CSS** dashboard.

The application simulates an intelligent municipal/commercial parking facility with heterogeneous slot sizes (**Small**, **Medium**, **Large**) and enforces a **Greedy Smallest-Adequate-Slot Allocation Algorithm** that eliminates wasted parking capacity while guaranteeing that larger vehicles (SUVs, Vans, Trucks, Buses) are never rejected due to misallocation of large spaces to compact vehicles.

---

## 📐 System Architecture

```
+-----------------------------------------------------------------------------------+
|                           PRESENTATION TIER (PORT 5173 / 8000)                    |
|       React 18 + TypeScript + Vite + Tailwind CSS + Lucide Icons + Recharts       |
|  - Live Occupancy Grid & Heatmap      - Vehicle Entry Gate & Parking Passes       |
|  - Real-Time Exit & Billing Desk      - Greedy Algorithm Step-by-Step Visualizer  |
|  - Slot CRUD & Dynamic Expansion      - Revenue & Traffic Analytics Charts        |
+-----------------------------------------------------------------------------------+
                                         │
                               HTTP REST JSON / 1.1
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                    100% PURE C BACKEND HTTP SERVER (PORT 8000)                    |
|                        c_engine/parking_backend.exe                               |
|        - Winsock2 TCP/IP Non-Blocking Socket Server (ws2_32)                      |
|        - ISO C99 Native HTTP/1.1 Request Parser & CORS Dispatcher                 |
|        - Embedded Static File Streamer (Serves frontend SPA & assets)             |
+-----------------------------------------------------------------------------------+
                                         │
                  ┌──────────────────────┼──────────────────────┐
                  ▼                      ▼                      ▼
+---------------------------+ +--------------------+ +--------------------+
|   ALGORITHMIC ENGINE      | |   BILLING ENGINE   | |  PERSISTENCE TIER  |
|       (parking.c)         | |    (billing.c)     | |      (db.c)        |
| - Greedy Slot Allocation  | | - Day/Night Split  | | - Binary File DB   |
|   O(N) Smallest-Adequate  | | - Grace Period     | |   (parking_db.bin) |
| - Dynamic realloc() Lot   | | - Max Daily Cap    | | - Preserves Slots, |
|   Expansion on Heap       | | - Overstay Fines   | |   Vehicles, & Bills|
| - Pointers Referencing    | | - Formula Auditing | | - Survives Restart |
+---------------------------+ +--------------------+ +--------------------+
```

---

## 🧠 B.Tech Syllabus Concepts Demonstrated in C

### 1. C Structures (`struct`)
The system models parking facility entities using four comprehensive structures:

```c
/* Structure 1: Vehicle */
typedef struct Vehicle {
    char regNumber[24];      // License plate number (e.g., "KA-01-MJ-4512")
    char vehicleType[32];    // "Sedan", "SUV", "Motorcycle", "Van", "Truck"
    VehicleSize size;        // SIZE_SMALL (1), SIZE_MEDIUM (2), SIZE_LARGE (3)
    char ownerName[64];      // Driver / Owner name
    char contactNumber[20];  // Phone number
    long entryTime;          // Unix entry timestamp in seconds
    long exitTime;           // Unix exit timestamp (0 if active)
    char currentSessionId[40];
} Vehicle;

/* Structure 2: Parking Slot */
typedef struct ParkingSlot {
    char slotId[16];          // e.g., "A-01", "B-05", "C-02"
    VehicleSize size;         // Capacity classification
    SlotStatus status;        // SLOT_AVAILABLE (0), SLOT_OCCUPIED (1), SLOT_MAINTENANCE (2)
    Vehicle* assignedVehicle; // Direct pointer to the parked vehicle in memory
    char currentSessionId[40];
    int floorNumber;
    int rowNumber;
} ParkingSlot;

/* Structure 3: Parking Session */
typedef struct ParkingSession {
    char sessionId[40];
    char vehicleReg[24];
    char slotId[16];
    long entryTime;
    long exitTime;
    int durationMinutes;
    double baseFee;
    double overstayFine;
    double totalAmount;
    char paymentStatus[16];
    char paymentMethod[16];
} ParkingSession;

/* Structure 4: Master Parking Lot Controller */
typedef struct ParkingLot {
    char name[64];
    int totalCapacity;        // Total allocated slots capacity
    int activeSlotsCount;     // Current active slots
    int occupiedCount;        // Count of occupied slots
    ParkingSlot* slots;       // Dynamically allocated array of slots (malloc / realloc)
    Vehicle* activeVehicles;  // Dynamically allocated active vehicle storage
    int vehicleCount;
    RateConfig rates;         // Active billing configuration
} ParkingLot;
```

---

### 2. Pointers & Dynamic Memory Referencing
- **Slot-to-Vehicle Association:**
  ```c
  slot->assignedVehicle = &lot->activeVehicles[vehicleIdx];
  ```
  When a vehicle parks, the slot's `assignedVehicle` pointer is set directly to the memory address of the vehicle.
- **Slot Release:**
  ```c
  slot->assignedVehicle = NULL;
  slot->status = SLOT_AVAILABLE;
  ```
  Setting the pointer to `NULL` safely marks the slot as available without dangling pointer bugs.

---

### 3. Dynamic Memory Allocation: `malloc()`, `calloc()`, and `realloc()`
- **Initial Heap Allocation:**
  ```c
  lot->slots = (ParkingSlot*)calloc(initialCapacity, sizeof(ParkingSlot));
  lot->activeVehicles = (Vehicle*)calloc(lot->vehicleCapacity, sizeof(Vehicle));
  ```
- **Dynamic Lot Expansion via `realloc()`:**
  When expanding facility capacity at runtime, `expandParkingLot()` executes:
  ```c
  int newCapacity = lot->totalCapacity + additionalSlots;
  ParkingSlot* newSlots = (ParkingSlot*)realloc(lot->slots, newCapacity * sizeof(ParkingSlot));
  if (!newSlots) {
      // Safe allocation error handling prevents memory leaks
      return false;
  }
  lot->slots = newSlots;
  lot->totalCapacity = newCapacity;
  ```
  If `realloc()` moves the block to a new virtual address, vehicle pointers in active slots are automatically rebound. Both old and new memory addresses are returned and surfaced in the dashboard.

---

### 4. Greedy Slot Allocation Algorithm
- **Problem Statement:** An incoming vehicle of size $V_{size} \in \{1, 2, 3\}$ requires a slot.
- **Constraint (Adequacy):** A vehicle can only occupy a slot whose capacity is equal or larger:
  $$\text{Slot.size} \ge V_{size}$$
  - Small vehicle ($V_{size}=1$) $\to$ Can use Small, Medium, or Large slots.
  - Medium vehicle ($V_{size}=2$) $\to$ Can use Medium or Large slots.
  - Large vehicle ($V_{size}=3$) $\to$ Can **strictly only** use Large slots.
- **Optimization Metric:** Minimize capacity waste $(\text{Slot.size} - V_{size})$ while tie-breaking by earliest slot ID.
- **Algorithm Complexity:**
  - **Time Complexity:** $O(N)$ linear single-pass scan across available slots.
  - **Space Complexity:** $O(1)$ auxiliary memory.

```c
int allocateSlot(ParkingLot* lot, VehicleSize size, AllocationTrace* trace) {
    int bestSlotIndex = -1;
    VehicleSize bestSlotSize = 999;

    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        ParkingSlot* currentSlot = &lot->slots[i];
        if (currentSlot->status != SLOT_AVAILABLE) continue;
        if (currentSlot->size < size) continue; // Inadequate

        if (currentSlot->size < bestSlotSize) {
            // GREEDY CHOICE: Found smaller adequate slot
            bestSlotSize = currentSlot->size;
            bestSlotIndex = i;
            if (currentSlot->size == size) break; // Exact match early exit
        }
    }
    return bestSlotIndex;
}
```

---

### 5. Multi-Interval Billing Engine
Calculates time-based parking fees with day/night transitions, grace period, and overstay fines:
1. **Grace Period:** If $\text{duration} \le 15\text{ minutes}$, total fee is **\$0.00**.
2. **Day / Night Hourly Partitioning:**
   - Day rate ($06:00 \text{ to } 22:00$): \$20.00 / hour.
   - Night rate ($22:00 \text{ to } 06:00$): \$30.00 / hour.
3. **Daily Maximum Cap:** Billed base fee capped at \$250.00 per 24 hours.
4. **Overstay Penalty:** If $\text{duration} > 8\text{ hours}$ (480 minutes), fine of **\$50.00 / additional hour** is added:
   $$\text{Total Payable} = \text{Base Parking Fee} + \text{Overstay Penalty Fine}$$

---

## 🚀 Quick Start: Running Independently in VS Code & Deploying to Vercel

The project is **100% independent from any IDE or background daemon**. You can open it directly in VS Code, run it with a single command, push it to GitHub, and deploy it to Vercel with zero configuration!

### Option 1: Run in VS Code (Web & In-Browser C-Engine)
1. Open this project folder in **Visual Studio Code**.
2. Open the integrated terminal (`Ctrl + \``).
3. Run:
   ```bash
   npm install
   npm run dev
   ```
4. Open your browser at **`http://localhost:5173`**.
   - The system immediately opens and runs with complete data persistence (`localStorage`).
   - You can add custom parking slots, park vehicles with any license plate, exit vehicles, trigger overstay fines, and expand the parking facility via `realloc()`.
   - No forced demo vehicles: starts with a clean facility!

### Option 2: Run with Native C Backend (MinGW GCC on Port 8000)
If you want to run the native C compiled binary on Windows:
```powershell
# Double-click or run:
.\start_all.bat
```
Or manually in two terminals:
- **Terminal 1 (Native C Backend):**
  ```powershell
  cd c_engine
  gcc -O2 main.c parking.c billing.c reports.c db.c http_server.c -o parking_backend.exe -lws2_32
  .\parking_backend.exe
  ```
- **Terminal 2 (Frontend UI):**
  ```bash
  npm run dev
  ```
The dashboard automatically detects the native C backend and displays **`🟢 C-ENGINE (NATIVE)`**. If the C executable is not running, it automatically switches to **`⚡ C-ENGINE (BROWSER)`** without any downtime or error!

---

## ☁️ How to Push to GitHub & Deploy to Vercel

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Smart Parking Management System with C engine & React"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPOSITORY>.git
git push -u origin main
```

### Step 2: 1-Click Vercel Deployment
1. Log in to [Vercel](https://vercel.com) and click **"Add New Project"**.
2. Import your GitHub repository.
3. Vercel automatically detects the root configuration (`vercel.json`):
   - **Framework Preset:** Vite
   - **Build Command:** `cd frontend && npm install && npm run build`
   - **Output Directory:** `frontend/dist`
4. Click **"Deploy"**.
5. Your project will be live with a public URL (e.g. `https://smart-parking.vercel.app`) with full interactive capabilities, greedy allocation, ANPR scanning simulation, blueprint layout, and local persistence!

---

## 🚀 How to Build and Run (C Engine Details)

### Prerequisites
- Windows OS (PowerShell / Command Prompt)
- MinGW GCC (`gcc --version`)

### Quick Start (One-Click)
Double-click `start.bat` in the root folder, or run:
```powershell
.\start.bat
```
This automatically compiles the pure C backend and starts the server on `http://localhost:8000`.

### Manual Compilation
```powershell
# 1. Compile the pure C backend
cd c_engine
gcc -Wall -Wextra -O2 main.c parking.c billing.c reports.c db.c http_server.c -o parking_backend.exe -lws2_32

# 2. Run the C backend server
.\parking_backend.exe
```
Then open your browser to **`http://localhost:8000`**.

### Interactive Terminal Viva Mode
You can also run the C engine directly in your terminal for lab examination:
```powershell
cd c_engine
.\parking_backend.exe --cli
```
This launches an interactive ASCII menu allowing examiners to view the parking grid, test greedy allocations, process vehicle exits, inspect memory pointers, and trigger `realloc()` capacity expansions.

---

## 🎬 Professional Demonstration Mode & Viva Voce Script

The system includes a dedicated **Demonstration Mode (`🎓 Demo Guide` button in the top navigation bar)** designed specifically for university viva examinations and project presentations. It provides a guided 10-step sequence with live actions and theoretical defenses:

1. **Dashboard Statistics**: Demonstrates live KPI aggregation (32 total slots, 10 active vehicles, 22 available, revenue, and occupancy rate) computed dynamically from C structs.
2. **Vehicle Entry Simulation**: 1-click fast-fill buttons (`🏍️ Motorcycle`, `🚗 Sedan`, `🚙 SUV`) demonstrating category auto-mapping and gate pass permit generation.
3. **Greedy Smallest-Adequate-Slot Engine**: Visual step-by-step $O(N)$ evaluation comparing Greedy vs Naive/First-Fit allocation and demonstrating capacity waste minimization:
   $$W = \sum (S_i.size - V_j.size)$$
4. **Vehicle-Slot Pointer Relationship**: Explains direct memory linking (`slot->assignedVehicle = &lot->activeVehicles[i]`) eliminating data duplication and saving heap memory.
5. **Vehicle Exit & Automated Billing**: Instant checkout via UPI/Card/Cash, slot release, pointer nullification, and printable tax invoice generation.
6. **Multi-Interval Day/Night Rate Tariff**: Demonstrates proportional split tariff across daytime (06:00 to 22:00 @ ₹20/hr) and nighttime (22:00 to 06:00 @ ₹30/hr).
7. **Overstay Penalty Demonstration**: Demonstrates penalty calculation on pre-seeded overstay vehicles (`MH-02-ZZ-8899` > 10h, `DL-08-TR-4004` > 12h) levying ₹50/hr fine past the 8h threshold + 15m grace period.
8. **Dynamic Memory Allocation via `realloc()`**: Live facility expansion (+6 slots) showing exact heap virtual memory address relocation (`oldAddr` $\rightarrow$ `newAddr`) and pointer rebinding.
9. **Revenue & Financial Audit Reports**: Financial trend charts, hourly income distributions, vehicle category breakdowns, and 1-click CSV audit export.
10. **Daily Occupancy & Spatial Heatmap**: 3-floor interactive matrix with color-coded bay status, search, and deep inspection drawer.

---

## 📋 Comprehensive Feature Checklist

| Module | Feature | Implementation Details |
|---|---|---|
| **Overview** | 10 KPI Live Metrics | Real-time calculation from C database state |
| **Overview** | Interactive Mini Map | 32-slot visual grid with live status indicators |
| **Overview** | Size Distribution | Small, Medium, Large utilization bars |
| **Live Parking** | Full-Screen Grid | Filtering by Size, Status, Floor, Search by Plate |
| **Live Parking** | Slot Inspection Drawer | Live duration, accumulated fee, C memory pointer inspection |
| **Vehicle Entry** | Auto-Size Mapping | Motorcycle $\to$ Small, Sedan $\to$ Medium, SUV/Bus $\to$ Large |
| **Vehicle Entry** | Live Greedy Preview | Previews algorithm decision before submission |
| **Vehicle Entry** | Gate Pass Permit | Issues confirmation pass with simulated barcode/QR |
| **Vehicle Exit** | Search & Autocomplete | Lookup by License Plate or Slot ID |
| **Vehicle Exit** | Day/Night Split & Cap | Transparent formula audited by C billing engine |
| **Vehicle Exit** | Overstay Penalties | Automatic detection & hourly fine calculation |
| **Vehicle Exit** | Digital Tax Invoice | Printable thermal receipt with formula breakdown |
| **Algorithm** | Visualizer | Step-by-step animated playback of linear scan |
| **Algorithm** | Theory & Proof | Explains Greedy Choice Property & Optimal Substructure |
| **Slots** | CRUD Management | Add, edit, delete slots (safe occupied check) |
| **Slots** | Maintenance Mode | Toggle bays out of service |
| **Slots** | Dynamic `realloc()` Expansion | Expands capacity by +N slots, surfaces old/new heap addresses |
| **Directory** | Vehicle Master | Tracks visit count, total spent, and history |
| **Billing** | Transaction Ledger | Searchable invoices, simulated UPI/Card payment, CSV export |
| **Analytics** | Recharts Visuals | Area charts, Bar charts, Donut charts over 7d/30d |
| **Settings** | Rate Engine | Configurable day/night rates, grace period, daily cap, fines |
| **Settings** | Time Simulator | Advances time by +1h, +6h, +12h, +24h in total synchronization |
| **Settings** | Reset Demo Data | Reseeds 32 slots, 10 active vehicles, and 25+ transactions |
| **About Project** | Syllabus Viva Guide | Answers common examiner questions on C concepts & complexity |

---

## 🎓 University Viva / Examination Guide

### Q1: Why is the greedy approach optimal for parking slot allocation?
**Answer:** The goal is to minimize wasted slot capacity. When a vehicle of size $V$ arrives, selecting a slot with size equal to $V$ results in **zero capacity waste**. If no exact size is available, selecting the minimum adequate size ($V+1$) minimizes waste while preserving even larger slots for larger vehicles. Since decisions are made online as vehicles arrive, this greedy choice satisfies the **Greedy Choice Property**.

### Q2: What happens if `realloc()` cannot expand the memory block in-place?
**Answer:** If contiguous heap memory adjacent to the existing block is unavailable, `realloc()` allocates a new memory block elsewhere on the heap, copies the existing bytes to the new block, deallocates the old memory, and returns the pointer to the new address. Our C engine detects this when `oldAddress != newAddress`, updates its master pointer `lot->slots = newSlots`, and rebinds active vehicle pointers.

### Q3: How does the system handle Day and Night rate transitions?
**Answer:** The billing engine (`billing.c`) iterates through the total duration in hourly segments based on UTC/local hour. Hours between $06:00$ and $22:00$ are billed at the day rate (\$20/hr), while hours between $22:00$ and $06:00$ are billed at the night rate (\$30/hr).

---

## 📜 License
Developed for academic demonstration and laboratory evaluation under B.Tech Computer Science and Artificial Intelligence & Machine Learning curricula.
