#ifndef BILLING_H
#define BILLING_H

#include "parking.h"

/* Transparent Fee Breakdown for Receipt and Viva Verification */
typedef struct FeeBreakdown {
    int totalDurationMinutes;
    double dayHours;
    double nightHours;
    double dayCharge;
    double nightCharge;
    double baseFee;
    double appliedFeeBeforeCap;
    bool gracePeriodApplied;
    bool maxDailyCapApplied;
    double overstayFine;
    int overstayMinutes;
    double totalPayable;
    char calculationFormula[256];
} FeeBreakdown;

/* Billing Function Prototypes */
void initializeDefaultRates(RateConfig* rates);
void calculateParkingFee(long entryTime, long exitTime, const RateConfig* config, FeeBreakdown* breakdown);
double calculateOverstayFine(int durationMinutes, int maxDurationHours, int gracePeriodMinutes, double finePerHour, int* outOverstayMinutes);

#endif /* BILLING_H */
