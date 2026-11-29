#include "parking.h"
#include "billing.h"
#include "reports.h"
#include "db.h"
#include "http_server.h"

#define DB_FILE "parking_db.bin"

static void outputVivaInfo() {
    printf("{\n");
    printf("  \"project\": \"Smart Parking Management with Slot Optimization (100%% Pure C Backend)\",\n");
    printf("  \"syllabusConcepts\": [\n");
    printf("    \"Pure ISO C Backend Engine & Winsock2 HTTP REST Server\",\n");
    printf("    \"C Structures (struct Vehicle, struct ParkingSlot, struct ParkingSession, struct ParkingLot)\",\n");
    printf("    \"Pointers & Referencing (slot->assignedVehicle = &activeVehicles[i])\",\n");
    printf("    \"Dynamic Memory Allocation (malloc, calloc, realloc, free)\",\n");
    printf("    \"Dynamic Array Resizing via realloc() for Parking Lot Expansion\",\n");
    printf("    \"Greedy Algorithm (Smallest Adequate Slot with O(N) linear search)\",\n");
    printf("    \"Multi-interval Time Billing with Day/Night Rates & Overstay Fines\"\n");
    printf("  ],\n");
    printf("  \"algorithm\": {\n");
    printf("    \"name\": \"Greedy Smallest Adequate Slot Allocation\",\n");
    printf("    \"timeComplexity\": \"O(N)\",\n");
    printf("    \"spaceComplexity\": \"O(1) auxiliary, O(N) dynamic storage\",\n");
    printf("    \"greedyChoiceProperty\": \"At each step, selecting the minimum adequate slot size minimizes capacity waste.\",\n");
    printf("    \"optimalSubstructure\": \"An optimal allocation for k vehicles is composed of an optimal allocation for the k-th vehicle on the residual available slots.\"\n");
    printf("  },\n");
    printf("  \"structures\": [\n");
    printf("    {\"name\": \"struct Vehicle\", \"sizeBytes\": %u},\n", (unsigned int)sizeof(Vehicle));
    printf("    {\"name\": \"struct ParkingSlot\", \"sizeBytes\": %u},\n", (unsigned int)sizeof(ParkingSlot));
    printf("    {\"name\": \"struct ParkingSession\", \"sizeBytes\": %u},\n", (unsigned int)sizeof(ParkingSession));
    printf("    {\"name\": \"struct ParkingLot\", \"sizeBytes\": %u}\n", (unsigned int)sizeof(ParkingLot));
    printf("  ]\n");
    printf("}\n");
}

static void runInteractiveCLI(DatabaseState* db) {
    printf("\n");
    printf("************************************************************************\n");
    printf("*      SMART PARKING MANAGEMENT WITH SLOT OPTIMIZATION (100%% PURE C)   *\n");
    printf("*      BTech CS / AIML Data Structures & Algorithms Implementation     *\n");
    printf("************************************************************************\n");

    ParkingLot* lot = db->lot;
    int choice = 0;
    while (1) {
        printf("\n------------- PURE C ENGINE MENU -------------\n");
        printf("1. Display Parking Lot Grid & Slots\n");
        printf("2. Vehicle Entry (Greedy Slot Allocation Trace)\n");
        printf("3. Vehicle Exit & Billing Breakdown\n");
        printf("4. Expand Parking Lot Capacity (realloc() demo)\n");
        printf("5. Display C Syllabus Concepts & Pointers Info\n");
        printf("6. Start C HTTP REST Server (Port 8000)\n");
        printf("7. Exit Program\n");
        printf("Enter your choice (1-7): ");
        if (scanf("%d", &choice) != 1) {
            break;
        }

        if (choice == 1) {
            displaySlots(lot);
        } else if (choice == 2) {
            Vehicle v;
            memset(&v, 0, sizeof(Vehicle));
            char sizeStr[20];
            printf("\n--- VEHICLE ENTRY ---\n");
            printf("Enter Vehicle Registration (e.g., DL-01-AB-1234): ");
            scanf("%23s", v.regNumber);
            printf("Enter Vehicle Type (e.g., Sedan, Bike, SUV): ");
            scanf("%31s", v.vehicleType);
            printf("Enter Vehicle Size (SMALL, MEDIUM, LARGE): ");
            scanf("%19s", sizeStr);
            v.size = stringToSize(sizeStr);
            printf("Enter Owner Name: ");
            scanf("%63s", v.ownerName);

            EntryResult res;
            long now = (long)time(NULL);
            bool ok = vehicleEntry(lot, &v, now, &res);

            if (ok) {
                printf("\n>>> [ALLOCATION SUCCESSFUL] <<<\n");
                printf("Vehicle %s allocated to Slot %s (%s)\n", v.regNumber, res.assignedSlotId, sizeToString(res.assignedSlotSize));
                printf("Session ID: %s\n", res.sessionId);
                printf("Vehicle Memory Address : 0x%p\n", res.vehicleMemoryAddress);
                printf("Slot Memory Address    : 0x%p\n", res.slotMemoryAddress);
                printf("\n--- Greedy Allocation Step-by-Step Trace ---\n");
                for (int s = 0; s < res.trace.stepCount; ++s) {
                    printf("  Step %2d | Slot %-5s [%-6s] -> %s\n",
                           s + 1, res.trace.steps[s].slotId,
                           sizeToString(res.trace.steps[s].slotSize),
                           res.trace.steps[s].reason);
                }
                saveDatabaseToFile(db, DB_FILE);
            } else {
                printf("\n>>> [ALLOCATION FAILED]: %s\n", res.message);
            }
        } else if (choice == 3) {
            char identifier[32];
            printf("\n--- VEHICLE EXIT ---\n");
            printf("Enter Slot ID or Vehicle Registration: ");
            scanf("%31s", identifier);

            ExitResult res;
            long now = (long)time(NULL) + 7200; /* Simulate 2 hours elapsed */
            bool ok = vehicleExit(lot, identifier, now, &res);

            if (ok) {
                printf("\n>>> [EXIT & BILLING PROCESSED] <<<\n");
                printf("Vehicle       : %s\n", res.vehicleReg);
                printf("Slot Released : %s\n", res.slotId);
                printf("Duration      : %d minutes (%.2f hours)\n", res.durationMinutes, res.durationMinutes / 60.0);
                printf("Base Fee      : $%.2f\n", res.baseFee);
                printf("Overstay Fine : $%.2f\n", res.overstayFine);
                printf("TOTAL DUE     : $%.2f\n", res.totalAmount);
                saveDatabaseToFile(db, DB_FILE);
            } else {
                printf("\n>>> [EXIT FAILED]: %s\n", res.message);
            }
        } else if (choice == 4) {
            int add = 6;
            printf("\n--- DYNAMIC EXPANSION (realloc) ---\n");
            printf("Enter number of additional slots to add (e.g. 6): ");
            scanf("%d", &add);

            void* oldP = NULL;
            void* newP = NULL;
            bool ok = expandParkingLot(lot, add, &oldP, &newP);
            if (ok) {
                printf("Dynamic reallocation successful via realloc()!\n");
                printf("Previous heap address : 0x%p\n", oldP);
                printf("New heap address      : 0x%p\n", newP);
                printf("Memory moved to new block: %s\n", (oldP != newP) ? "YES" : "NO (expanded in-place)");
                printf("New total capacity: %d slots\n", lot->activeSlotsCount);
                saveDatabaseToFile(db, DB_FILE);
            } else {
                printf("Reallocation failed!\n");
            }
        } else if (choice == 5) {
            outputVivaInfo();
        } else if (choice == 6) {
            startHttpServer(db, DEFAULT_PORT);
            break;
        } else if (choice == 7) {
            printf("Freeing allocated memory and exiting...\n");
            break;
        } else {
            printf("Invalid selection.\n");
        }
    }
}

int main(int argc, char* argv[]) {
    setvbuf(stdout, NULL, _IONBF, 0);
    setvbuf(stderr, NULL, _IONBF, 0);

    DatabaseState* db = initDatabaseState();
    if (!db) {
        fprintf(stderr, "Failed to initialize database state.\n");
        return 1;
    }

    /* Try loading persistent file, else seed defaults */
    if (!loadDatabaseFromFile(db, DB_FILE)) {
        printf("[INFO] Seeding initial 32-slot database with demo records in pure C...\n");
        seedDatabaseDemoData(db);
        saveDatabaseToFile(db, DB_FILE);
    } else {
        printf("[INFO] Loaded persisted database state from %s (Capacity: %d slots)\n",
               DB_FILE, db->lot->activeSlotsCount);
    }

    if (argc >= 2) {
        if (strcmp(argv[1], "--cli") == 0 || strcmp(argv[1], "--interactive") == 0) {
            runInteractiveCLI(db);
            freeDatabaseState(db);
            return 0;
        } else if (strcmp(argv[1], "--cmd") == 0 && argc >= 3) {
            if (strcmp(argv[2], "viva-info") == 0) {
                outputVivaInfo();
                freeDatabaseState(db);
                return 0;
            }
        }
    }

    /* Default mode: Start the Pure C HTTP Server on Port 8000 */
    startHttpServer(db, DEFAULT_PORT);

    freeDatabaseState(db);
    return 0;
}
