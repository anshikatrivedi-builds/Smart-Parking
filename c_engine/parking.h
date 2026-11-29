#ifndef PARKING_H
#define PARKING_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <time.h>

/* Vehicle and Slot Size Classifications */
typedef enum {
    SIZE_SMALL = 1,   /* Motorcycles, Scooters, Compact Hatchbacks */
    SIZE_MEDIUM = 2,  /* Sedans, Compact SUVs */
    SIZE_LARGE = 3    /* Full-size SUVs, Vans, Trucks, Buses */
} VehicleSize;

/* Parking Slot Occupancy & Operational Status */
typedef enum {
    SLOT_AVAILABLE = 0,
    SLOT_OCCUPIED = 1,
    SLOT_MAINTENANCE = 2
} SlotStatus;

/* Structure 1: Vehicle Representation */
typedef struct Vehicle {
    char regNumber[24];      /* License plate number, e.g., "MH-12-AB-1234" */
    char vehicleType[32];    /* e.g., "Sedan", "Motorcycle", "SUV" */
    VehicleSize size;        /* 1 = Small, 2 = Medium, 3 = Large */
    char ownerName[64];      /* Driver / Owner Name */
    char contactNumber[20];  /* Phone Number */
    long entryTime;          /* Unix timestamp in seconds */
    long exitTime;           /* Unix timestamp in seconds (0 if parked) */
    char currentSessionId[40]; /* Unique session identifier */
} Vehicle;

/* Structure 2: Parking Slot Representation */
typedef struct ParkingSlot {
    char slotId[16];         /* e.g., "S-01", "M-05", "L-02" */
    VehicleSize size;        /* Capacity of the slot: Small, Medium, Large */
    SlotStatus status;       /* Available, Occupied, Maintenance */
    Vehicle* assignedVehicle;/* Pointer to the parked vehicle in memory */
    char currentSessionId[40]; /* Current active session ID */
    int floorNumber;         /* Physical floor level */
    int rowNumber;           /* Row / Bay index */
} ParkingSlot;

/* Structure 3: Parking Session for Billing & History */
typedef struct ParkingSession {
    char sessionId[40];
    char vehicleReg[24];
    char vehicleType[32];
    VehicleSize vehicleSize;
    char slotId[16];
    VehicleSize slotSize;
    long entryTime;
    long exitTime;
    int durationMinutes;
    double baseFee;
    double overstayFine;
    double totalAmount;
    char paymentStatus[16];  /* "PAID", "PENDING" */
    char paymentMethod[16];  /* "CASH", "UPI", "CARD" */
} ParkingSession;

/* Rate & Billing Configuration */
typedef struct RateConfig {
    double dayHourlyRate;      /* e.g., 20.0 */
    double nightHourlyRate;    /* e.g., 30.0 */
    double minFee;             /* e.g., 10.0 */
    int gracePeriodMinutes;    /* e.g., 15 minutes free */
    double maxDailyCap;        /* e.g., 250.0 */
    int maxDurationHours;      /* e.g., 8 hours before overstay */
    double overstayFinePerHour;/* e.g., 50.0 */
    int dayStartHour;          /* e.g., 6 (06:00) */
    int nightStartHour;        /* e.g., 22 (22:00) */
    char currencySymbol[8];    /* e.g., "₹" or "$" */
} RateConfig;

/* Structure 4: Master Parking Lot Controller */
typedef struct ParkingLot {
    char name[64];
    int totalCapacity;          /* Current maximum slots capacity (allocated heap size) */
    int activeSlotsCount;       /* Number of active slots currently defined */
    int occupiedCount;          /* Count of currently occupied slots */
    ParkingSlot* slots;         /* Dynamically allocated array of slots (via malloc/realloc) */
    Vehicle* activeVehicles;    /* Dynamically allocated active vehicle storage */
    int vehicleCapacity;        /* Maximum vehicle buffer size */
    int vehicleCount;           /* Current active vehicles count */
    RateConfig rates;           /* Active billing rates */
} ParkingLot;

/* Greedy Algorithm Decision Step for Visualization and Viva Examination */
typedef struct AllocationStep {
    char slotId[16];
    VehicleSize slotSize;
    SlotStatus status;
    bool isAdequate;
    bool isConsidered;
    char reason[128];
} AllocationStep;

/* Comprehensive Trace of the Greedy Slot Allocation */
typedef struct AllocationTrace {
    VehicleSize requestedSize;
    int totalSlotsEvaluated;
    int adequateSlotsFound;
    char chosenSlotId[16];
    VehicleSize chosenSlotSize;
    int chosenSlotIndex;
    bool success;
    char message[256];
    int stepCount;
    AllocationStep steps[128];  /* Traced evaluation of up to 128 slots */
} AllocationTrace;

/* Vehicle Entry Execution Result */
typedef struct EntryResult {
    bool success;
    char message[256];
    char sessionId[40];
    char assignedSlotId[16];
    VehicleSize assignedSlotSize;
    long entryTime;
    void* vehicleMemoryAddress; /* Memory pointer address for syllabus demonstration */
    void* slotMemoryAddress;    /* Memory pointer address */
    AllocationTrace trace;
} EntryResult;

/* Vehicle Exit Execution Result */
typedef struct ExitResult {
    bool success;
    char message[256];
    char sessionId[40];
    char vehicleReg[24];
    char vehicleType[32];
    VehicleSize vehicleSize;
    char ownerName[64];
    char slotId[16];
    long entryTime;
    long exitTime;
    int durationMinutes;
    double dayHours;
    double nightHours;
    double dayCharge;
    double nightCharge;
    double baseFee;
    double overstayFine;
    double totalAmount;
    bool isOverstay;
    int overstayMinutes;
    bool gracePeriodApplied;
    bool maxDailyCapApplied;
    char formula[256];
} ExitResult;

/* Function Declarations */
ParkingLot* initializeParkingLot(const char* name, int initialCapacity);
void destroyParkingLot(ParkingLot* lot);

/* Greedy Slot Allocation Engine */
int allocateSlot(ParkingLot* lot, VehicleSize size, AllocationTrace* trace);

/* Lookup Functions using Arrays & Pointers */
ParkingSlot* findSlot(ParkingLot* lot, const char* slotId);
Vehicle* findVehicle(ParkingLot* lot, const char* regNumber);
int findSlotIndex(ParkingLot* lot, const char* slotId);

/* Core Workflow Operations */
bool vehicleEntry(ParkingLot* lot, const Vehicle* vehicle, long currentTime, EntryResult* result);
bool vehicleExit(ParkingLot* lot, const char* identifier, long currentTime, ExitResult* result);
bool freeSlot(ParkingLot* lot, const char* slotId);

/* Slot Management (Add, Delete, Maintenance, Update) */
bool addSlot(ParkingLot* lot, const char* slotId, VehicleSize size, int floorNumber, int rowNumber);
bool deleteSlot(ParkingLot* lot, const char* slotId, char* outError, size_t errLen);
bool toggleMaintenance(ParkingLot* lot, const char* slotId, int* outNewStatus);
bool updateSlot(ParkingLot* lot, const char* slotId, VehicleSize newSize, int isMaintenance);

/* Dynamic Memory Expansion via realloc() */
bool expandParkingLot(ParkingLot* lot, int additionalSlots, void** oldAddress, void** newAddress);

/* Utility and Formatting */
const char* sizeToString(VehicleSize size);
VehicleSize stringToSize(const char* str);
void displaySlots(const ParkingLot* lot);

#endif /* PARKING_H */
