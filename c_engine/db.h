#ifndef DB_H
#define DB_H

#include "parking.h"
#include "billing.h"

#define MAX_HISTORICAL_TRANSACTIONS 500
#define MAX_DIRECTORY_VEHICLES 200
#define MAX_HISTORICAL_SESSIONS 500

/* Transaction Record for Persistent Ledger */
typedef struct TransactionRecord {
    char transactionId[40];
    char receiptNumber[40];
    char sessionId[40];
    char vehicleReg[24];
    char vehicleType[32];
    char slotId[16];
    long entryTime;
    long exitTime;
    int durationMinutes;
    double baseFee;
    double overstayFine;
    double totalAmount;
    char paymentMethod[16];
    char paymentStatus[16];
    long timestamp;
    char formula[256];
} TransactionRecord;

/* Vehicle Directory Record for Master Registry */
typedef struct DirectoryVehicle {
    char regNumber[24];
    char vehicleType[32];
    VehicleSize size;
    char ownerName[64];
    char contactNumber[24];
    int totalVisits;
    double totalSpent;
    long lastVisit;
    long createdAt;
} DirectoryVehicle;

/* Master Database State */
typedef struct DatabaseState {
    long simulatedTime;
    ParkingLot* lot;
    int transactionCount;
    TransactionRecord transactions[MAX_HISTORICAL_TRANSACTIONS];
    int vehicleDirectoryCount;
    DirectoryVehicle directory[MAX_DIRECTORY_VEHICLES];
    int sessionHistoryCount;
    ParkingSession sessionHistory[MAX_HISTORICAL_SESSIONS];
} DatabaseState;

/* Database Operations */
DatabaseState* initDatabaseState();
void freeDatabaseState(DatabaseState* db);
bool saveDatabaseToFile(const DatabaseState* db, const char* filepath);
bool loadDatabaseFromFile(DatabaseState* db, const char* filepath);
void seedDatabaseDemoData(DatabaseState* db);

/* Directory & Transaction Helpers */
void upsertDirectoryVehicle(DatabaseState* db, const char* reg, const char* type, VehicleSize size, const char* owner, const char* contact, double addSpent, long visitTime);
void recordTransaction(DatabaseState* db, const TransactionRecord* tx);
void recordHistoricalSession(DatabaseState* db, const ParkingSession* session);

#endif /* DB_H */
