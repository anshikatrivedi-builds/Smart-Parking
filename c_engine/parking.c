#include "parking.h"
#include "billing.h"

/* Helper: Convert VehicleSize enum to readable string */
const char* sizeToString(VehicleSize size) {
    switch (size) {
        case SIZE_SMALL:  return "SMALL";
        case SIZE_MEDIUM: return "MEDIUM";
        case SIZE_LARGE:  return "LARGE";
        default:          return "UNKNOWN";
    }
}

/* Helper: Convert string to VehicleSize enum */
VehicleSize stringToSize(const char* str) {
    if (!str) return SIZE_MEDIUM;
    if (strcmp(str, "SMALL") == 0 || strcmp(str, "Small") == 0 || strcmp(str, "1") == 0) return SIZE_SMALL;
    if (strcmp(str, "MEDIUM") == 0 || strcmp(str, "Medium") == 0 || strcmp(str, "2") == 0) return SIZE_MEDIUM;
    if (strcmp(str, "LARGE") == 0 || strcmp(str, "Large") == 0 || strcmp(str, "3") == 0) return SIZE_LARGE;
    return SIZE_MEDIUM;
}

/*
 * Dynamic Memory Allocation: Initializes a ParkingLot structure on the heap.
 * Demonstrates: malloc(), calloc(), pointer initialization, and struct composition.
 */
ParkingLot* initializeParkingLot(const char* name, int initialCapacity) {
    if (initialCapacity <= 0) initialCapacity = 30;

    ParkingLot* lot = (ParkingLot*)malloc(sizeof(ParkingLot));
    if (!lot) {
        fprintf(stderr, "Error: Memory allocation failed for ParkingLot structure.\n");
        return NULL;
    }

    strncpy(lot->name, name ? name : "Smart Metro Parking Facility", sizeof(lot->name) - 1);
    lot->name[sizeof(lot->name) - 1] = '\0';
    lot->totalCapacity = initialCapacity;
    lot->activeSlotsCount = 0;
    lot->occupiedCount = 0;

    /* Allocate array of ParkingSlot structures dynamically using calloc (zero-initialized) */
    lot->slots = (ParkingSlot*)calloc(lot->totalCapacity, sizeof(ParkingSlot));
    if (!lot->slots) {
        fprintf(stderr, "Error: Memory allocation failed for parking slots array.\n");
        free(lot);
        return NULL;
    }

    /* Allocate dynamic vehicle buffer */
    lot->vehicleCapacity = initialCapacity * 2;
    lot->vehicleCount = 0;
    lot->activeVehicles = (Vehicle*)calloc(lot->vehicleCapacity, sizeof(Vehicle));
    if (!lot->activeVehicles) {
        fprintf(stderr, "Error: Memory allocation failed for active vehicles buffer.\n");
        free(lot->slots);
        free(lot);
        return NULL;
    }

    initializeDefaultRates(&lot->rates);

    /* Generate default initial slots across Small, Medium, and Large sizes */
    int smallCount = initialCapacity / 3;
    int mediumCount = initialCapacity / 3;
    (void)(initialCapacity - (smallCount + mediumCount)); /* Large count */

    for (int i = 0; i < initialCapacity; ++i) {
        ParkingSlot* slot = &lot->slots[i];
        if (i < smallCount) {
            snprintf(slot->slotId, sizeof(slot->slotId), "A-%02d", i + 1);
            slot->size = SIZE_SMALL;
        } else if (i < smallCount + mediumCount) {
            snprintf(slot->slotId, sizeof(slot->slotId), "B-%02d", (i - smallCount) + 1);
            slot->size = SIZE_MEDIUM;
        } else {
            snprintf(slot->slotId, sizeof(slot->slotId), "C-%02d", (i - (smallCount + mediumCount)) + 1);
            slot->size = SIZE_LARGE;
        }
        slot->status = SLOT_AVAILABLE;
        slot->assignedVehicle = NULL; /* Explicit NULL pointer indicates available slot */
        slot->currentSessionId[0] = '\0';
        slot->floorNumber = (i / 10) + 1;
        slot->rowNumber = (i % 10) + 1;
    }

    lot->activeSlotsCount = initialCapacity;
    return lot;
}

/*
 * Deallocates all dynamically allocated heap memory.
 * Demonstrates safe cleanup using free() and NULL assignment to avoid dangling pointers.
 */
void destroyParkingLot(ParkingLot* lot) {
    if (!lot) return;
    if (lot->slots) {
        free(lot->slots);
        lot->slots = NULL;
    }
    if (lot->activeVehicles) {
        free(lot->activeVehicles);
        lot->activeVehicles = NULL;
    }
    free(lot);
}

/*
 * GREEDY SLOT ALLOCATION ALGORITHM
 * 
 * Theoretical Foundation:
 * - Problem: Assign incoming vehicle of required size V_size to an available slot S_i.
 * - Constraint: S_i.size >= V_size (Capacity Adequacy Constraint).
 * - Optimization Objective: Minimize (S_i.size - V_size) to eliminate wasted slot capacity.
 *   Secondary Objective: Tie-break with lowest slot index / ID (Earliest available slot).
 * - Algorithm: Single-pass linear scan O(N) inspecting available slots.
 * - Dynamic Tracking: Every decision is recorded into AllocationTrace for syllabus visualization.
 */
int allocateSlot(ParkingLot* lot, VehicleSize size, AllocationTrace* trace) {
    if (!lot) return -1;

    if (trace) {
        memset(trace, 0, sizeof(AllocationTrace));
        trace->requestedSize = size;
        trace->totalSlotsEvaluated = lot->activeSlotsCount;
        trace->chosenSlotIndex = -1;
    }

    int bestSlotIndex = -1;
    VehicleSize bestSlotSize = (VehicleSize)999; /* Sentinel high value */

    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        ParkingSlot* currentSlot = &lot->slots[i];
        bool isAdequate = false;
        bool isConsidered = false;
        char reason[128] = {0};

        if (currentSlot->status == SLOT_MAINTENANCE) {
            snprintf(reason, sizeof(reason), "Slot %s is under maintenance", currentSlot->slotId);
        } else if (currentSlot->status == SLOT_OCCUPIED || currentSlot->assignedVehicle != NULL) {
            snprintf(reason, sizeof(reason), "Slot %s is currently occupied", currentSlot->slotId);
        } else if (currentSlot->size < size) {
            snprintf(reason, sizeof(reason), "Slot %s size (%s) is too small for vehicle (%s)",
                     currentSlot->slotId, sizeToString(currentSlot->size), sizeToString(size));
        } else {
            /* Slot is AVAILABLE and ADEQUATE (currentSlot->size >= size) */
            isAdequate = true;
            if (trace) trace->adequateSlotsFound++;

            if (currentSlot->size < bestSlotSize) {
                /* GREEDY CHOICE: Found a smaller adequate slot size */
                bestSlotSize = currentSlot->size;
                bestSlotIndex = i;
                isConsidered = true;
                snprintf(reason, sizeof(reason), "Greedy candidate: Adequacy matched (%s >= %s), better than previous",
                         sizeToString(currentSlot->size), sizeToString(size));
            } else if (currentSlot->size == bestSlotSize) {
                /* Same size: Tie-breaker keeps the earliest index (first-fit among equal adequate sizes) */
                snprintf(reason, sizeof(reason), "Adequate (%s), but tie-breaker retains earlier slot %s",
                         sizeToString(currentSlot->size), lot->slots[bestSlotIndex].slotId);
            } else {
                snprintf(reason, sizeof(reason), "Adequate (%s), but larger than existing best candidate (%s) -> Wastes capacity",
                         sizeToString(currentSlot->size), sizeToString(bestSlotSize));
            }
        }

        /* Record decision step for visual trace */
        if (trace && trace->stepCount < 128) {
            AllocationStep* step = &trace->steps[trace->stepCount++];
            strncpy(step->slotId, currentSlot->slotId, sizeof(step->slotId) - 1);
            step->slotSize = currentSlot->size;
            step->status = currentSlot->status;
            step->isAdequate = isAdequate;
            step->isConsidered = isConsidered;
            strncpy(step->reason, reason, sizeof(step->reason) - 1);
        }

        /* Exact match optimization: In fast runtime mode without visual trace, early exit on exact size */
        if (trace == NULL && bestSlotIndex != -1 && bestSlotSize == size) {
            /* Perfect greedy match achieved */
            break;
        }
    }

    if (trace) {
        if (bestSlotIndex != -1) {
            trace->success = true;
            trace->chosenSlotIndex = bestSlotIndex;
            strncpy(trace->chosenSlotId, lot->slots[bestSlotIndex].slotId, sizeof(trace->chosenSlotId) - 1);
            trace->chosenSlotSize = lot->slots[bestSlotIndex].size;
            snprintf(trace->message, sizeof(trace->message),
                     "Successfully allocated %s slot %s for %s vehicle (Greedy Optimal)",
                     sizeToString(trace->chosenSlotSize), trace->chosenSlotId, sizeToString(size));
        } else {
            trace->success = false;
            snprintf(trace->message, sizeof(trace->message),
                     "No available slot can accommodate a %s vehicle at this time.", sizeToString(size));
        }
    }

    return bestSlotIndex;
}

/* Pointer-based search for a slot by Slot ID */
ParkingSlot* findSlot(ParkingLot* lot, const char* slotId) {
    if (!lot || !slotId) return NULL;
    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        if (strcmp(lot->slots[i].slotId, slotId) == 0) {
            return &lot->slots[i];
        }
    }
    return NULL;
}

/* Returns index of slot by Slot ID */
int findSlotIndex(ParkingLot* lot, const char* slotId) {
    if (!lot || !slotId) return -1;
    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        if (strcmp(lot->slots[i].slotId, slotId) == 0) {
            return i;
        }
    }
    return -1;
}

/* Pointer-based search for an active parked vehicle by registration number */
Vehicle* findVehicle(ParkingLot* lot, const char* regNumber) {
    if (!lot || !regNumber) return NULL;
    for (int i = 0; i < lot->vehicleCount; ++i) {
        if (strcmp(lot->activeVehicles[i].regNumber, regNumber) == 0 &&
            lot->activeVehicles[i].exitTime == 0) {
            return &lot->activeVehicles[i];
        }
    }
    return NULL;
}

/*
 * Vehicle Entry Workflow
 * Steps:
 * 1. Validates inputs and checks for duplicate active vehicle.
 * 2. Runs Greedy Slot Allocation algorithm.
 * 3. Stores vehicle into active vehicle buffer.
 * 4. Links slot->assignedVehicle pointer to &activeVehicles[idx].
 * 5. Updates occupancy counters and populates EntryResult with memory pointers.
 */
bool vehicleEntry(ParkingLot* lot, const Vehicle* vehicle, long currentTime, EntryResult* result) {
    if (!lot || !vehicle || !result) return false;
    memset(result, 0, sizeof(EntryResult));

    /* Duplicate check */
    if (findVehicle(lot, vehicle->regNumber) != NULL) {
        result->success = false;
        snprintf(result->message, sizeof(result->message),
                 "Validation Error: Vehicle %s is already parked in the lot.", vehicle->regNumber);
        return false;
    }

    /* Greedy allocation */
    int slotIdx = allocateSlot(lot, vehicle->size, &result->trace);
    if (slotIdx < 0 || slotIdx >= lot->activeSlotsCount) {
        result->success = false;
        snprintf(result->message, sizeof(result->message),
                 "Allocation Failed: No available %s or larger slot found.", sizeToString(vehicle->size));
        return false;
    }

    ParkingSlot* slot = &lot->slots[slotIdx];

    /* Ensure vehicle capacity buffer has space */
    if (lot->vehicleCount >= lot->vehicleCapacity) {
        int newCap = lot->vehicleCapacity * 2;
        Vehicle* expandedVehicles = (Vehicle*)realloc(lot->activeVehicles, newCap * sizeof(Vehicle));
        if (!expandedVehicles) {
            result->success = false;
            snprintf(result->message, sizeof(result->message), "Memory Error: Failed to expand vehicle buffer.");
            return false;
        }
        lot->activeVehicles = expandedVehicles;
        lot->vehicleCapacity = newCap;

        /* Rebind all slot vehicle pointers after realloc moved buffer */
        for (int i = 0; i < lot->activeSlotsCount; ++i) {
            if (lot->slots[i].status == SLOT_OCCUPIED && lot->slots[i].currentSessionId[0] != '\0') {
                for (int v = 0; v < lot->vehicleCount; ++v) {
                    if (strcmp(lot->activeVehicles[v].currentSessionId, lot->slots[i].currentSessionId) == 0) {
                        lot->slots[i].assignedVehicle = &lot->activeVehicles[v];
                        break;
                    }
                }
            }
        }
    }

    /* Store vehicle in active list */
    int vehicleIdx = lot->vehicleCount++;
    Vehicle* storedVehicle = &lot->activeVehicles[vehicleIdx];
    memcpy(storedVehicle, vehicle, sizeof(Vehicle));
    storedVehicle->entryTime = currentTime > 0 ? currentTime : (long)time(NULL);
    storedVehicle->exitTime = 0;

    /* Generate Session ID if missing */
    if (storedVehicle->currentSessionId[0] == '\0') {
        snprintf(storedVehicle->currentSessionId, sizeof(storedVehicle->currentSessionId),
                 "SES-%ld-%d", storedVehicle->entryTime, vehicleIdx + 1);
    }

    /* POINTER LINKING: Associate vehicle with slot via pointer */
    slot->status = SLOT_OCCUPIED;
    slot->assignedVehicle = storedVehicle;
    strncpy(slot->currentSessionId, storedVehicle->currentSessionId, sizeof(slot->currentSessionId) - 1);
    lot->occupiedCount++;

    /* Populate Result */
    result->success = true;
    strncpy(result->sessionId, storedVehicle->currentSessionId, sizeof(result->sessionId) - 1);
    strncpy(result->assignedSlotId, slot->slotId, sizeof(result->assignedSlotId) - 1);
    result->assignedSlotSize = slot->size;
    result->entryTime = storedVehicle->entryTime;
    result->vehicleMemoryAddress = (void*)storedVehicle;
    result->slotMemoryAddress = (void*)slot;
    snprintf(result->message, sizeof(result->message),
             "Success: Vehicle %s assigned to %s slot %s (Session: %s).",
             storedVehicle->regNumber, sizeToString(slot->size), slot->slotId, result->sessionId);

    return true;
}

/*
 * Vehicle Exit Workflow
 * Steps:
 * 1. Finds slot and parked vehicle using registration number or slot ID.
 * 2. Calculates elapsed duration and runs calculateParkingFee().
 * 3. Releases slot pointer, sets status to SLOT_AVAILABLE.
 * 4. Decrements occupied count and populates ExitResult.
 */
bool vehicleExit(ParkingLot* lot, const char* identifier, long currentTime, ExitResult* result) {
    if (!lot || !identifier || !result) return false;
    memset(result, 0, sizeof(ExitResult));

    ParkingSlot* targetSlot = NULL;
    Vehicle* targetVehicle = NULL;

    /* Try finding by Slot ID first */
    targetSlot = findSlot(lot, identifier);
    if (targetSlot && targetSlot->status == SLOT_OCCUPIED && targetSlot->assignedVehicle) {
        targetVehicle = targetSlot->assignedVehicle;
    } else {
        /* Try finding by Vehicle Registration Number */
        targetVehicle = findVehicle(lot, identifier);
        if (targetVehicle) {
            for (int i = 0; i < lot->activeSlotsCount; ++i) {
                if (lot->slots[i].assignedVehicle == targetVehicle) {
                    targetSlot = &lot->slots[i];
                    break;
                }
            }
        }
    }

    if (!targetSlot || !targetVehicle) {
        result->success = false;
        snprintf(result->message, sizeof(result->message),
                 "Exit Error: No active parking session found for identifier '%s'.", identifier);
        return false;
    }

    long exitTimestamp = currentTime > 0 ? currentTime : (long)time(NULL);
    if (exitTimestamp <= targetVehicle->entryTime) {
        exitTimestamp = targetVehicle->entryTime + 60;
    }

    FeeBreakdown fee;
    calculateParkingFee(targetVehicle->entryTime, exitTimestamp, &lot->rates, &fee);

    targetVehicle->exitTime = exitTimestamp;

    /* Populate Exit Result */
    result->success = true;
    strncpy(result->sessionId, targetVehicle->currentSessionId, sizeof(result->sessionId) - 1);
    strncpy(result->vehicleReg, targetVehicle->regNumber, sizeof(result->vehicleReg) - 1);
    strncpy(result->vehicleType, targetVehicle->vehicleType, sizeof(result->vehicleType) - 1);
    result->vehicleSize = targetVehicle->size;
    strncpy(result->ownerName, targetVehicle->ownerName, sizeof(result->ownerName) - 1);
    strncpy(result->slotId, targetSlot->slotId, sizeof(result->slotId) - 1);
    result->entryTime = targetVehicle->entryTime;
    result->exitTime = exitTimestamp;
    result->durationMinutes = fee.totalDurationMinutes;
    result->dayHours = fee.dayHours;
    result->nightHours = fee.nightHours;
    result->dayCharge = fee.dayCharge;
    result->nightCharge = fee.nightCharge;
    result->baseFee = fee.baseFee;
    result->overstayFine = fee.overstayFine;
    result->totalAmount = fee.totalPayable;
    result->isOverstay = (fee.overstayFine > 0.0);
    result->overstayMinutes = fee.overstayMinutes;
    result->gracePeriodApplied = fee.gracePeriodApplied;
    result->maxDailyCapApplied = fee.maxDailyCapApplied;
    strncpy(result->formula, fee.calculationFormula, sizeof(result->formula) - 1);
    snprintf(result->message, sizeof(result->message),
             "Exit Processed: Vehicle %s exited slot %s. Total Due: $%.2f (%s)",
             result->vehicleReg, result->slotId, result->totalAmount, fee.calculationFormula);

    /* FREE THE SLOT: Break pointer connection and reset status */
    targetSlot->assignedVehicle = NULL;
    targetSlot->status = SLOT_AVAILABLE;
    targetSlot->currentSessionId[0] = '\0';
    if (lot->occupiedCount > 0) {
        lot->occupiedCount--;
    }

    return true;
}

/* Explicitly marks a slot as available (clearing pointers safely) */
bool freeSlot(ParkingLot* lot, const char* slotId) {
    ParkingSlot* slot = findSlot(lot, slotId);
    if (!slot) return false;

    if (slot->status == SLOT_OCCUPIED && lot->occupiedCount > 0) {
        lot->occupiedCount--;
    }
    slot->assignedVehicle = NULL;
    slot->status = SLOT_AVAILABLE;
    slot->currentSessionId[0] = '\0';
    return true;
}

/*
 * DYNAMIC PARKING LOT EXPANSION via realloc()
 * 
 * Demonstrates:
 * 1. Dynamic array resizing in C using realloc().
 * 2. Safe reallocation checking to prevent memory leaks if realloc returns NULL.
 * 3. Heap relocation handling: If realloc moves the memory block to a new virtual address,
 *    all slot pointers are preserved, and active vehicle pointers are refreshed.
 * 4. Initialization of new contiguous elements while maintaining existing elements.
 */
bool expandParkingLot(ParkingLot* lot, int additionalSlots, void** oldAddress, void** newAddress) {
    if (!lot || additionalSlots <= 0) return false;

    int currentCount = lot->activeSlotsCount;
    int newCapacity = lot->totalCapacity + additionalSlots;

    if (oldAddress) *oldAddress = (void*)lot->slots;

    /* Reallocate contiguous memory block for slots */
    ParkingSlot* resizedSlots = (ParkingSlot*)realloc(lot->slots, newCapacity * sizeof(ParkingSlot));
    if (!resizedSlots) {
        fprintf(stderr, "Error: Dynamic memory reallocation failed for parking lot expansion.\n");
        return false;
    }

    if (newAddress) *newAddress = (void*)resizedSlots;
    lot->slots = resizedSlots;
    lot->totalCapacity = newCapacity;

    /* Initialize newly appended slots */
    for (int i = currentCount; i < currentCount + additionalSlots; ++i) {
        ParkingSlot* slot = &lot->slots[i];
        memset(slot, 0, sizeof(ParkingSlot));

        /* Assign alternating slot sizes */
        int cycle = (i - currentCount) % 3;
        if (cycle == 0) {
            snprintf(slot->slotId, sizeof(slot->slotId), "EXP-S%02d", i + 1);
            slot->size = SIZE_SMALL;
        } else if (cycle == 1) {
            snprintf(slot->slotId, sizeof(slot->slotId), "EXP-M%02d", i + 1);
            slot->size = SIZE_MEDIUM;
        } else {
            snprintf(slot->slotId, sizeof(slot->slotId), "EXP-L%02d", i + 1);
            slot->size = SIZE_LARGE;
        }

        slot->status = SLOT_AVAILABLE;
        slot->assignedVehicle = NULL;
        slot->currentSessionId[0] = '\0';
        slot->floorNumber = (i / 10) + 1;
        slot->rowNumber = (i % 10) + 1;
    }

    lot->activeSlotsCount += additionalSlots;

    /* Rebind vehicle pointers if realloc moved memory block */
    for (int i = 0; i < currentCount; ++i) {
        if (lot->slots[i].status == SLOT_OCCUPIED && lot->slots[i].currentSessionId[0] != '\0') {
            for (int v = 0; v < lot->vehicleCount; ++v) {
                if (strcmp(lot->activeVehicles[v].currentSessionId, lot->slots[i].currentSessionId) == 0) {
                    lot->slots[i].assignedVehicle = &lot->activeVehicles[v];
                    break;
                }
            }
        }
    }

    return true;
}

/* ASCII visualization of the parking lot for console demonstration */
void displaySlots(const ParkingLot* lot) {
    if (!lot) return;
    printf("\n========================================================================\n");
    printf("         PARKING LOT OCCUPANCY GRID - %s\n", lot->name);
    printf("         Capacity: %d | Active: %d | Occupied: %d | Free: %d\n",
           lot->totalCapacity, lot->activeSlotsCount, lot->occupiedCount,
           lot->activeSlotsCount - lot->occupiedCount);
    printf("========================================================================\n");

    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        const ParkingSlot* s = &lot->slots[i];
        const char* statusBadge = "[FREE]";
        if (s->status == SLOT_OCCUPIED) statusBadge = "[OCCU]";
        else if (s->status == SLOT_MAINTENANCE) statusBadge = "[MAINT]";

        char vehiclePlate[20] = "----";
        if (s->status == SLOT_OCCUPIED && s->assignedVehicle) {
            strncpy(vehiclePlate, s->assignedVehicle->regNumber, sizeof(vehiclePlate) - 1);
        }

        printf("| %-6s [%-6s] %-7s %-12s ", s->slotId, sizeToString(s->size), statusBadge, vehiclePlate);
        if ((i + 1) % 3 == 0) {
            printf("|\n");
        }
    }
    if (lot->activeSlotsCount % 3 != 0) {
        printf("|\n");
    }
    printf("========================================================================\n\n");
}

/*
 * Dynamic Slot Administration Functions
 */

bool addSlot(ParkingLot* lot, const char* slotId, VehicleSize size, int floorNumber, int rowNumber) {
    if (!lot || !slotId || !slotId[0]) return false;
    if (findSlot(lot, slotId) != NULL) return false; /* duplicate slot ID */

    /* If capacity reached, safely expand heap allocation without adding dummy slots */
    if (lot->activeSlotsCount >= lot->totalCapacity) {
        int newCap = lot->totalCapacity + 10;
        ParkingSlot* resized = (ParkingSlot*)realloc(lot->slots, newCap * sizeof(ParkingSlot));
        if (!resized) return false;
        lot->slots = resized;
        lot->totalCapacity = newCap;

        /* Rebind vehicle pointers if realloc moved memory block */
        for (int i = 0; i < lot->activeSlotsCount; ++i) {
            if (lot->slots[i].status == SLOT_OCCUPIED && lot->slots[i].currentSessionId[0] != '\0') {
                for (int v = 0; v < lot->vehicleCount; ++v) {
                    if (strcmp(lot->activeVehicles[v].currentSessionId, lot->slots[i].currentSessionId) == 0) {
                        lot->slots[i].assignedVehicle = &lot->activeVehicles[v];
                        break;
                    }
                }
            }
        }
    }

    ParkingSlot* slot = &lot->slots[lot->activeSlotsCount++];
    memset(slot, 0, sizeof(ParkingSlot));
    strncpy(slot->slotId, slotId, sizeof(slot->slotId) - 1);
    slot->size = size;
    slot->status = SLOT_AVAILABLE;
    slot->assignedVehicle = NULL;
    slot->currentSessionId[0] = '\0';
    slot->floorNumber = floorNumber > 0 ? floorNumber : 1;
    slot->rowNumber = rowNumber > 0 ? rowNumber : 1;

    return true;
}

bool deleteSlot(ParkingLot* lot, const char* slotId, char* outError, size_t errLen) {
    if (!lot || !slotId) return false;
    int idx = findSlotIndex(lot, slotId);
    if (idx < 0) {
        if (outError) snprintf(outError, errLen, "Slot '%s' not found.", slotId);
        return false;
    }

    if (lot->slots[idx].status == SLOT_OCCUPIED || lot->slots[idx].assignedVehicle != NULL) {
        if (outError) snprintf(outError, errLen, "Cannot delete Slot '%s': Slot is currently occupied.", slotId);
        return false;
    }

    /* Shift remaining slots down by 1 */
    for (int i = idx; i < lot->activeSlotsCount - 1; ++i) {
        lot->slots[i] = lot->slots[i + 1];
    }
    lot->activeSlotsCount--;
    memset(&lot->slots[lot->activeSlotsCount], 0, sizeof(ParkingSlot));

    return true;
}

bool toggleMaintenance(ParkingLot* lot, const char* slotId, int* outNewStatus) {
    if (!lot || !slotId) return false;
    ParkingSlot* slot = findSlot(lot, slotId);
    if (!slot) return false;

    if (slot->status == SLOT_OCCUPIED || slot->assignedVehicle != NULL) {
        return false;
    }

    if (slot->status == SLOT_MAINTENANCE) {
        slot->status = SLOT_AVAILABLE;
    } else {
        slot->status = SLOT_MAINTENANCE;
    }

    if (outNewStatus) *outNewStatus = (int)slot->status;
    return true;
}

bool updateSlot(ParkingLot* lot, const char* slotId, VehicleSize newSize, int isMaintenance) {
    if (!lot || !slotId) return false;
    ParkingSlot* slot = findSlot(lot, slotId);
    if (!slot) return false;

    if (slot->status == SLOT_OCCUPIED) {
        return false;
    }

    if (newSize >= SIZE_SMALL && newSize <= SIZE_LARGE) {
        slot->size = newSize;
    }
    if (isMaintenance >= 0) {
        slot->status = isMaintenance ? SLOT_MAINTENANCE : SLOT_AVAILABLE;
    }
    return true;
}
