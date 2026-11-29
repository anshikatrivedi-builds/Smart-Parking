#ifndef REPORTS_H
#define REPORTS_H

#include "parking.h"

typedef struct DailyReport {
    int targetDay;              /* Unix timestamp of day start (00:00) */
    int totalEntries;
    int totalExits;
    int currentOccupancy;
    int peakOccupancy;
    double totalRevenue;
    double totalFinesCollected;
    double baseRevenue;
    double averageDurationMinutes;
    int overstayCount;
    double smallUtilization;
    double mediumUtilization;
    double largeUtilization;
} DailyReport;

/* Generates statistical metrics over session history and active lot state */
void generateDailyReport(const ParkingLot* lot, const ParkingSession* sessions, int sessionCount, long dayTimestamp, DailyReport* report);
void printDailyReport(const DailyReport* report);

#endif /* REPORTS_H */
