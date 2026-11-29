#include "db.h"
#include <time.h>
#include <math.h>

#define DB_MAGIC 0x5041524B /* "PARK" in ASCII */
#define DB_VERSION 2

DatabaseState* initDatabaseState() {
    DatabaseState* db = (DatabaseState*)calloc(1, sizeof(DatabaseState));
    if (!db) return NULL;

    db->simulatedTime = (long)time(NULL);
    db->lot = initializeParkingLot("Grand Metro Central Parking", 32);
    db->transactionCount = 0;
    db->vehicleDirectoryCount = 0;
    db->sessionHistoryCount = 0;

    return db;
}

void freeDatabaseState(DatabaseState* db) {
    if (!db) return;
    if (db->lot) {
        destroyParkingLot(db->lot);
        db->lot = NULL;
    }
    free(db);
}

void upsertDirectoryVehicle(DatabaseState* db, const char* reg, const char* type,
                           VehicleSize size, const char* owner, const char* contact,
                           double addSpent, long visitTime) {
    if (!db || !reg) return;

    for (int i = 0; i < db->vehicleDirectoryCount; ++i) {
        if (strcmp(db->directory[i].regNumber, reg) == 0) {
            db->directory[i].totalVisits++;
            db->directory[i].totalSpent += addSpent;
            if (visitTime > db->directory[i].lastVisit) {
                db->directory[i].lastVisit = visitTime;
            }
            if (owner && owner[0]) strncpy(db->directory[i].ownerName, owner, sizeof(db->directory[i].ownerName) - 1);
            if (contact && contact[0]) strncpy(db->directory[i].contactNumber, contact, sizeof(db->directory[i].contactNumber) - 1);
            return;
        }
    }

    if (db->vehicleDirectoryCount < MAX_DIRECTORY_VEHICLES) {
        DirectoryVehicle* v = &db->directory[db->vehicleDirectoryCount++];
        memset(v, 0, sizeof(DirectoryVehicle));
        strncpy(v->regNumber, reg, sizeof(v->regNumber) - 1);
        strncpy(v->vehicleType, type ? type : "Car", sizeof(v->vehicleType) - 1);
        v->size = size;
        strncpy(v->ownerName, owner ? owner : "Driver", sizeof(v->ownerName) - 1);
        strncpy(v->contactNumber, contact ? contact : "", sizeof(v->contactNumber) - 1);
        v->totalVisits = 1;
        v->totalSpent = addSpent;
        v->lastVisit = visitTime;
        v->createdAt = visitTime;
    }
}

void recordTransaction(DatabaseState* db, const TransactionRecord* tx) {
    if (!db || !tx) return;
    if (db->transactionCount < MAX_HISTORICAL_TRANSACTIONS) {
        memcpy(&db->transactions[db->transactionCount++], tx, sizeof(TransactionRecord));
    }
}

void recordHistoricalSession(DatabaseState* db, const ParkingSession* session) {
    if (!db || !session) return;
    if (db->sessionHistoryCount < MAX_HISTORICAL_SESSIONS) {
        memcpy(&db->sessionHistory[db->sessionHistoryCount++], session, sizeof(ParkingSession));
    }
}

bool saveDatabaseToFile(const DatabaseState* db, const char* filepath) {
    if (!db || !db->lot) return false;
    FILE* f = fopen(filepath, "wb");
    if (!f) return false;

    unsigned int magic = DB_MAGIC;
    int version = DB_VERSION;
    fwrite(&magic, sizeof(unsigned int), 1, f);
    fwrite(&version, sizeof(int), 1, f);
    fwrite(&db->simulatedTime, sizeof(long), 1, f);

    /* Write Rate Configuration */
    fwrite(&db->lot->rates, sizeof(RateConfig), 1, f);

    /* Write Slots */
    fwrite(&db->lot->totalCapacity, sizeof(int), 1, f);
    fwrite(&db->lot->activeSlotsCount, sizeof(int), 1, f);
    fwrite(&db->lot->occupiedCount, sizeof(int), 1, f);
    for (int i = 0; i < db->lot->activeSlotsCount; ++i) {
        fwrite(&db->lot->slots[i], sizeof(ParkingSlot), 1, f);
    }

    /* Write Active Vehicles */
    fwrite(&db->lot->vehicleCount, sizeof(int), 1, f);
    for (int i = 0; i < db->lot->vehicleCount; ++i) {
        fwrite(&db->lot->activeVehicles[i], sizeof(Vehicle), 1, f);
    }

    /* Write Vehicle Directory */
    fwrite(&db->vehicleDirectoryCount, sizeof(int), 1, f);
    fwrite(db->directory, sizeof(DirectoryVehicle), db->vehicleDirectoryCount, f);

    /* Write Transactions */
    fwrite(&db->transactionCount, sizeof(int), 1, f);
    fwrite(db->transactions, sizeof(TransactionRecord), db->transactionCount, f);

    /* Write Historical Sessions */
    fwrite(&db->sessionHistoryCount, sizeof(int), 1, f);
    fwrite(db->sessionHistory, sizeof(ParkingSession), db->sessionHistoryCount, f);

    fclose(f);
    return true;
}

bool loadDatabaseFromFile(DatabaseState* db, const char* filepath) {
    if (!db) return false;
    FILE* f = fopen(filepath, "rb");
    if (!f) return false;

    unsigned int magic = 0;
    int version = 0;
    if (fread(&magic, sizeof(unsigned int), 1, f) != 1 || magic != DB_MAGIC) {
        fclose(f);
        return false;
    }
    if (fread(&version, sizeof(int), 1, f) != 1 || version != DB_VERSION) {
        fclose(f);
        return false;
    }

    fread(&db->simulatedTime, sizeof(long), 1, f);

    /* Read Rate Config */
    RateConfig rates;
    fread(&rates, sizeof(RateConfig), 1, f);

    int totalCap = 0, activeCount = 0, occupiedCount = 0;
    fread(&totalCap, sizeof(int), 1, f);
    fread(&activeCount, sizeof(int), 1, f);
    fread(&occupiedCount, sizeof(int), 1, f);

    if (db->lot) destroyParkingLot(db->lot);
    db->lot = initializeParkingLot("Grand Metro Central Parking", totalCap);
    db->lot->rates = rates;
    db->lot->totalCapacity = totalCap;
    db->lot->activeSlotsCount = activeCount;
    db->lot->occupiedCount = occupiedCount;

    for (int i = 0; i < activeCount; ++i) {
        fread(&db->lot->slots[i], sizeof(ParkingSlot), 1, f);
        db->lot->slots[i].assignedVehicle = NULL; /* Rebound below */
    }

    int vCount = 0;
    fread(&vCount, sizeof(int), 1, f);
    db->lot->vehicleCount = vCount;
    for (int i = 0; i < vCount; ++i) {
        fread(&db->lot->activeVehicles[i], sizeof(Vehicle), 1, f);
    }

    /* Rebind slot -> vehicle pointers in memory */
    for (int i = 0; i < activeCount; ++i) {
        if (db->lot->slots[i].status == SLOT_OCCUPIED && db->lot->slots[i].currentSessionId[0] != '\0') {
            for (int v = 0; v < db->lot->vehicleCount; ++v) {
                if (strcmp(db->lot->activeVehicles[v].currentSessionId, db->lot->slots[i].currentSessionId) == 0 &&
                    db->lot->activeVehicles[v].exitTime == 0) {
                    db->lot->slots[i].assignedVehicle = &db->lot->activeVehicles[v];
                    break;
                }
            }
        }
    }

    /* Read Vehicle Directory */
    fread(&db->vehicleDirectoryCount, sizeof(int), 1, f);
    if (db->vehicleDirectoryCount > MAX_DIRECTORY_VEHICLES) db->vehicleDirectoryCount = MAX_DIRECTORY_VEHICLES;
    fread(db->directory, sizeof(DirectoryVehicle), db->vehicleDirectoryCount, f);

    /* Read Transactions */
    fread(&db->transactionCount, sizeof(int), 1, f);
    if (db->transactionCount > MAX_HISTORICAL_TRANSACTIONS) db->transactionCount = MAX_HISTORICAL_TRANSACTIONS;
    fread(db->transactions, sizeof(TransactionRecord), db->transactionCount, f);

    /* Read Historical Sessions */
    fread(&db->sessionHistoryCount, sizeof(int), 1, f);
    if (db->sessionHistoryCount > MAX_HISTORICAL_SESSIONS) db->sessionHistoryCount = MAX_HISTORICAL_SESSIONS;
    fread(db->sessionHistory, sizeof(ParkingSession), db->sessionHistoryCount, f);

    fclose(f);
    return true;
}

void seedDatabaseDemoData(DatabaseState* db) {
    if (!db) return;

    if (db->lot) destroyParkingLot(db->lot);
    db->lot = initializeParkingLot("Grand Metro Central Parking", 32);

    db->simulatedTime = (long)time(NULL);
    long now = db->simulatedTime;

    db->transactionCount = 0;
    db->vehicleDirectoryCount = 0;
    db->sessionHistoryCount = 0;

    /* Setup 32 initial slots */
    /* A-01 to A-12: Small */
    for (int i = 0; i < 12; ++i) {
        ParkingSlot* s = &db->lot->slots[i];
        snprintf(s->slotId, sizeof(s->slotId), "A-%02d", i + 1);
        s->size = SIZE_SMALL;
        s->status = SLOT_AVAILABLE;
        s->assignedVehicle = NULL;
        s->floorNumber = (i < 6) ? 1 : 2;
        s->rowNumber = (i % 6) + 1;
    }
    /* B-01 to B-12: Medium */
    for (int i = 0; i < 12; ++i) {
        ParkingSlot* s = &db->lot->slots[12 + i];
        snprintf(s->slotId, sizeof(s->slotId), "B-%02d", i + 1);
        s->size = SIZE_MEDIUM;
        s->status = SLOT_AVAILABLE;
        s->assignedVehicle = NULL;
        s->floorNumber = (i < 6) ? 1 : 2;
        s->rowNumber = (i % 6) + 1;
    }
    /* C-01 to C-08: Large */
    for (int i = 0; i < 8; ++i) {
        ParkingSlot* s = &db->lot->slots[24 + i];
        snprintf(s->slotId, sizeof(s->slotId), "C-%02d", i + 1);
        s->size = SIZE_LARGE;
        s->status = SLOT_AVAILABLE;
        s->assignedVehicle = NULL;
        s->floorNumber = 1;
        s->rowNumber = i + 1;
    }
    db->lot->activeSlotsCount = 32;

    /* 10 Active Parked Vehicles (Including 2 in Overstay) */
    struct {
        const char* reg;
        const char* type;
        VehicleSize size;
        const char* owner;
        const char* contact;
        const char* slotId;
        int elapsedMinutes;
    } seedActive[10] = {
        {"KA-01-MJ-4512", "Motorcycle", SIZE_SMALL, "Aarav Sharma", "+91 98765 43210", "A-01", 45},
        {"MH-12-AB-9821", "Scooter", SIZE_SMALL, "Priya Verma", "+91 98234 56789", "A-02", 90},
        {"DL-03-CC-1122", "Hatchback", SIZE_SMALL, "Rohan Mehta", "+91 98111 22334", "A-03", 120},
        {"KA-05-NB-7788", "Sedan", SIZE_MEDIUM, "Ananya Iyer", "+91 99887 66554", "B-01", 180},
        {"TS-07-EA-3344", "Sedan", SIZE_MEDIUM, "Vikram Patel", "+91 97766 55443", "B-02", 75},
        {"HR-26-DK-5566", "Sedan", SIZE_MEDIUM, "Neha Kapoor", "+91 96655 44332", "B-03", 240},
        {"DL-01-XY-9000", "SUV", SIZE_LARGE, "Rajesh Singh", "+91 95544 33221", "C-01", 150},
        {"KA-04-TR-1200", "Van", SIZE_LARGE, "Suresh Kumar", "+91 94433 22110", "C-02", 210},
        /* 2 Overstay Vehicles (elapsed > 480 mins = 8 hours) */
        {"MH-02-ZZ-8899", "Sedan", SIZE_MEDIUM, "Kunal Singhania", "+91 93322 11009", "B-04", 620},
        {"DL-08-TR-4004", "Truck", SIZE_LARGE, "Harish Logistics", "+91 92211 00998", "C-03", 750}
    };

    for (int i = 0; i < 10; ++i) {
        long entryT = now - (seedActive[i].elapsedMinutes * 60);
        Vehicle v;
        memset(&v, 0, sizeof(Vehicle));
        strncpy(v.regNumber, seedActive[i].reg, sizeof(v.regNumber) - 1);
        strncpy(v.vehicleType, seedActive[i].type, sizeof(v.vehicleType) - 1);
        v.size = seedActive[i].size;
        strncpy(v.ownerName, seedActive[i].owner, sizeof(v.ownerName) - 1);
        strncpy(v.contactNumber, seedActive[i].contact, sizeof(v.contactNumber) - 1);
        v.entryTime = entryT;
        v.exitTime = 0;
        snprintf(v.currentSessionId, sizeof(v.currentSessionId), "SES-%ld-%03d", entryT, i + 1);

        ParkingSlot* slot = findSlot(db->lot, seedActive[i].slotId);
        if (slot) {
            slot->status = SLOT_OCCUPIED;
            strncpy(slot->currentSessionId, v.currentSessionId, sizeof(slot->currentSessionId) - 1);

            int vIdx = db->lot->vehicleCount++;
            memcpy(&db->lot->activeVehicles[vIdx], &v, sizeof(Vehicle));
            slot->assignedVehicle = &db->lot->activeVehicles[vIdx];
            db->lot->occupiedCount++;

            upsertDirectoryVehicle(db, v.regNumber, v.vehicleType, v.size, v.ownerName, v.contactNumber, 0.0, entryT);
        }
    }

    /* Seed 25 Completed Historical Transactions across 7 Days */
    struct {
        const char* reg;
        const char* type;
        VehicleSize size;
        const char* owner;
        int dayOffset;
        int entryHour;
        int durationMin;
        const char* payMethod;
    } histData[25] = {
        {"KA-03-AA-1001", "Motorcycle", SIZE_SMALL, "Deepak Rao", 6, 9, 75, "UPI"},
        {"MH-14-BB-2002", "Hatchback", SIZE_SMALL, "Swati Deshmukh", 6, 11, 120, "CARD"},
        {"DL-02-CC-3003", "Sedan", SIZE_MEDIUM, "Amitabh Sen", 6, 14, 180, "UPI"},
        {"TN-09-DD-4004", "SUV", SIZE_LARGE, "Karthik S", 5, 8, 240, "CASH"},
        {"UP-32-EE-5005", "Sedan", SIZE_MEDIUM, "Manish Tiwari", 5, 10, 60, "UPI"},
        {"WB-01-FF-6006", "Hatchback", SIZE_SMALL, "Rituparna Roy", 5, 13, 90, "CARD"},
        {"GJ-01-GG-7007", "SUV", SIZE_LARGE, "Bhavin Shah", 5, 15, 300, "UPI"},
        {"RJ-14-HH-8008", "Motorcycle", SIZE_SMALL, "Gaurav Rathore", 4, 9, 45, "UPI"},
        {"KA-51-JJ-9009", "Bus", SIZE_LARGE, "City Tours", 4, 10, 540, "CARD"}, // Overstay
        {"MH-04-KK-1111", "Sedan", SIZE_MEDIUM, "Sneha Kulkarni", 4, 12, 150, "UPI"},
        {"DL-09-LL-2222", "Hatchback", SIZE_SMALL, "Tanya Gupta", 4, 16, 80, "CASH"},
        {"TS-08-MM-3333", "SUV", SIZE_LARGE, "Arjun Reddy", 3, 9, 210, "UPI"},
        {"KA-02-PP-4444", "Sedan", SIZE_MEDIUM, "Pooja Hegde", 3, 11, 120, "CARD"},
        {"MH-01-QQ-5555", "Van", SIZE_LARGE, "Express Couriers", 3, 13, 600, "UPI"}, // Overstay
        {"DL-04-RR-6666", "Motorcycle", SIZE_SMALL, "Karan Johar", 2, 8, 30, "UPI"},
        {"TN-02-SS-7777", "Sedan", SIZE_MEDIUM, "Vijay Kumar", 2, 10, 180, "CARD"},
        {"UP-16-TT-8888", "SUV", SIZE_LARGE, "Nitin Gadkari", 2, 12, 240, "UPI"},
        {"WB-02-UU-9999", "Hatchback", SIZE_SMALL, "Sourav Ganguly", 2, 15, 90, "CASH"},
        {"GJ-02-VV-1010", "Sedan", SIZE_MEDIUM, "Hardik Pandya", 1, 9, 120, "UPI"},
        {"RJ-01-WW-2020", "Motorcycle", SIZE_SMALL, "Rahul Dravid", 1, 11, 60, "UPI"},
        {"KA-03-XX-3030", "SUV", SIZE_LARGE, "Anil Kumble", 1, 14, 300, "CARD"},
        {"MH-03-YY-4040", "Sedan", SIZE_MEDIUM, "Sachin Tendulkar", 0, 8, 120, "UPI"},
        {"DL-05-ZZ-5050", "Hatchback", SIZE_SMALL, "Virat Kohli", 0, 10, 90, "UPI"},
        {"TS-01-AB-6060", "SUV", SIZE_LARGE, "Rohit Sharma", 0, 11, 180, "CARD"},
        {"HR-01-BC-7070", "Sedan", SIZE_MEDIUM, "MS Dhoni", 0, 12, 60, "UPI"}
    };

    for (int i = 0; i < 25; ++i) {
        long dayStart = now - (histData[i].dayOffset * 86400);
        long entryT = (dayStart / 86400) * 86400 + (histData[i].entryHour * 3600);
        long exitT = entryT + (histData[i].durationMin * 60);

        FeeBreakdown fee;
        calculateParkingFee(entryT, exitT, &db->lot->rates, &fee);

        TransactionRecord tx;
        memset(&tx, 0, sizeof(TransactionRecord));
        snprintf(tx.transactionId, sizeof(tx.transactionId), "TX-%ld-%03d", exitT, i + 1);
        snprintf(tx.receiptNumber, sizeof(tx.receiptNumber), "REC-2026-%04d", 1000 + i + 1);
        snprintf(tx.sessionId, sizeof(tx.sessionId), "SES-%ld-%03d", entryT, i + 1);
        strncpy(tx.vehicleReg, histData[i].reg, sizeof(tx.vehicleReg) - 1);
        strncpy(tx.vehicleType, histData[i].type, sizeof(tx.vehicleType) - 1);
        snprintf(tx.slotId, sizeof(tx.slotId), "B-%02d", (i % 12) + 1);
        tx.entryTime = entryT;
        tx.exitTime = exitT;
        tx.durationMinutes = histData[i].durationMin;
        tx.baseFee = fee.baseFee;
        tx.overstayFine = fee.overstayFine;
        tx.totalAmount = fee.totalPayable;
        strncpy(tx.paymentMethod, histData[i].payMethod, sizeof(tx.paymentMethod) - 1);
        strncpy(tx.paymentStatus, "PAID", sizeof(tx.paymentStatus) - 1);
        tx.timestamp = exitT;
        strncpy(tx.formula, fee.calculationFormula, sizeof(tx.formula) - 1);

        recordTransaction(db, &tx);
        upsertDirectoryVehicle(db, histData[i].reg, histData[i].type, histData[i].size,
                               histData[i].owner, "+91 98000 00000", tx.totalAmount, exitT);

        ParkingSession sess;
        memset(&sess, 0, sizeof(ParkingSession));
        strncpy(sess.sessionId, tx.sessionId, sizeof(sess.sessionId) - 1);
        strncpy(sess.vehicleReg, tx.vehicleReg, sizeof(sess.vehicleReg) - 1);
        strncpy(sess.vehicleType, tx.vehicleType, sizeof(sess.vehicleType) - 1);
        sess.vehicleSize = histData[i].size;
        strncpy(sess.slotId, tx.slotId, sizeof(sess.slotId) - 1);
        sess.slotSize = SIZE_MEDIUM;
        sess.entryTime = entryT;
        sess.exitTime = exitT;
        sess.durationMinutes = tx.durationMinutes;
        sess.baseFee = tx.baseFee;
        sess.overstayFine = tx.overstayFine;
        sess.totalAmount = tx.totalAmount;
        strncpy(sess.paymentStatus, "PAID", sizeof(sess.paymentStatus) - 1);
        strncpy(sess.paymentMethod, tx.paymentMethod, sizeof(sess.paymentMethod) - 1);

        recordHistoricalSession(db, &sess);
    }
}
