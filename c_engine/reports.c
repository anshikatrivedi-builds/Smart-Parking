#include "reports.h"

void generateDailyReport(const ParkingLot* lot, const ParkingSession* sessions, int sessionCount, long dayTimestamp, DailyReport* report) {
    if (!report) return;
    memset(report, 0, sizeof(DailyReport));
    report->targetDay = (int)dayTimestamp;

    long dayStart = (dayTimestamp / 86400) * 86400;
    long dayEnd = dayStart + 86400;

    int totalDurationSum = 0;
    int durationCount = 0;

    for (int i = 0; i < sessionCount; ++i) {
        const ParkingSession* s = &sessions[i];
        bool inDay = (s->entryTime >= dayStart && s->entryTime < dayEnd) ||
                     (s->exitTime >= dayStart && s->exitTime < dayEnd);

        if (inDay) {
            if (s->entryTime >= dayStart && s->entryTime < dayEnd) {
                report->totalEntries++;
            }
            if (s->exitTime >= dayStart && s->exitTime < dayEnd) {
                report->totalExits++;
                report->totalRevenue += s->totalAmount;
                report->baseRevenue += s->baseFee;
                report->totalFinesCollected += s->overstayFine;
                if (s->overstayFine > 0.0) {
                    report->overstayCount++;
                }
                totalDurationSum += s->durationMinutes;
                durationCount++;
            }
        }
    }

    if (durationCount > 0) {
        report->averageDurationMinutes = (double)totalDurationSum / durationCount;
    }

    if (lot) {
        report->currentOccupancy = lot->occupiedCount;
        report->peakOccupancy = (lot->occupiedCount > report->totalEntries) ? lot->occupiedCount : report->totalEntries;
        if (report->peakOccupancy > lot->activeSlotsCount) {
            report->peakOccupancy = lot->activeSlotsCount;
        }

        int sTotal = 0, mTotal = 0, lTotal = 0;
        int sOcc = 0, mOcc = 0, lOcc = 0;

        for (int i = 0; i < lot->activeSlotsCount; ++i) {
            if (lot->slots[i].size == SIZE_SMALL) {
                sTotal++;
                if (lot->slots[i].status == SLOT_OCCUPIED) sOcc++;
            } else if (lot->slots[i].size == SIZE_MEDIUM) {
                mTotal++;
                if (lot->slots[i].status == SLOT_OCCUPIED) mOcc++;
            } else if (lot->slots[i].size == SIZE_LARGE) {
                lTotal++;
                if (lot->slots[i].status == SLOT_OCCUPIED) lOcc++;
            }
        }

        report->smallUtilization = sTotal > 0 ? ((double)sOcc / sTotal) * 100.0 : 0.0;
        report->mediumUtilization = mTotal > 0 ? ((double)mOcc / mTotal) * 100.0 : 0.0;
        report->largeUtilization = lTotal > 0 ? ((double)lOcc / lTotal) * 100.0 : 0.0;
    }
}

void printDailyReport(const DailyReport* report) {
    if (!report) return;
    printf("\n==================================================\n");
    printf("         SMART PARKING - DAILY SUMMARY REPORT     \n");
    printf("==================================================\n");
    printf("Total Vehicle Entries       : %d\n", report->totalEntries);
    printf("Total Vehicle Exits         : %d\n", report->totalExits);
    printf("Current Active Occupancy    : %d\n", report->currentOccupancy);
    printf("Peak Day Occupancy          : %d\n", report->peakOccupancy);
    printf("Total Base Revenue          : $%.2f\n", report->baseRevenue);
    printf("Total Overstay Fines        : $%.2f\n", report->totalFinesCollected);
    printf("Gross Total Revenue         : $%.2f\n", report->totalRevenue);
    printf("Average Parking Duration    : %.1f minutes\n", report->averageDurationMinutes);
    printf("Overstay Infractions        : %d\n", report->overstayCount);
    printf("Slot Utilization:\n");
    printf("  - Small Slots             : %.1f%%\n", report->smallUtilization);
    printf("  - Medium Slots            : %.1f%%\n", report->mediumUtilization);
    printf("  - Large Slots             : %.1f%%\n", report->largeUtilization);
    printf("==================================================\n\n");
}
