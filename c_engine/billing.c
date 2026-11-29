#include "billing.h"
#include <math.h>

void initializeDefaultRates(RateConfig* rates) {
    if (!rates) return;
    rates->dayHourlyRate = 20.0;       /* Standard day rate: 20 units/hr */
    rates->nightHourlyRate = 30.0;     /* Night rate: 30 units/hr */
    rates->minFee = 10.0;              /* Minimum charge */
    rates->gracePeriodMinutes = 15;    /* First 15 minutes free */
    rates->maxDailyCap = 250.0;        /* Daily maximum cap */
    rates->maxDurationHours = 8;       /* Overstay kicks in after 8 hours */
    rates->overstayFinePerHour = 50.0; /* Penalty rate: 50 units/hr */
    rates->dayStartHour = 6;           /* 06:00 AM */
    rates->nightStartHour = 22;        /* 10:00 PM */
    strncpy(rates->currencySymbol, "₹", sizeof(rates->currencySymbol) - 1);
}

/* Accurately computes day vs night hourly charges and overstay fines */
void calculateParkingFee(long entryTime, long exitTime, const RateConfig* config, FeeBreakdown* breakdown) {
    if (!config || !breakdown) return;
    memset(breakdown, 0, sizeof(FeeBreakdown));

    if (exitTime <= entryTime) {
        exitTime = entryTime + 60; /* Minimum 1 minute duration */
    }

    long totalSeconds = exitTime - entryTime;
    int totalMinutes = (int)(totalSeconds / 60);
    if (totalMinutes <= 0) totalMinutes = 1;
    breakdown->totalDurationMinutes = totalMinutes;

    /* Check Grace Period */
    if (totalMinutes <= config->gracePeriodMinutes) {
        breakdown->gracePeriodApplied = true;
        breakdown->dayHours = 0.0;
        breakdown->nightHours = 0.0;
        breakdown->dayCharge = 0.0;
        breakdown->nightCharge = 0.0;
        breakdown->baseFee = 0.0;
        breakdown->appliedFeeBeforeCap = 0.0;
        breakdown->maxDailyCapApplied = false;
        breakdown->overstayFine = 0.0;
        breakdown->overstayMinutes = 0;
        breakdown->totalPayable = 0.0;
        snprintf(breakdown->calculationFormula, sizeof(breakdown->calculationFormula),
                 "Duration (%d min) <= Grace Period (%d min) -> Fee = 0.00",
                 totalMinutes, config->gracePeriodMinutes);
        return;
    }

    /* Iterate in 1-hour segments to accurately partition Day vs Night hours */
    long currentSegmentTime = entryTime;
    int remainingMinutes = totalMinutes;
    double dayMinutes = 0.0;
    double nightMinutes = 0.0;

    while (remainingMinutes > 0) {
        time_t rawtime = (time_t)currentSegmentTime;
        struct tm* timeinfo = localtime(&rawtime);
        int hour = timeinfo ? timeinfo->tm_hour : 12;

        int stepMinutes = (remainingMinutes > 60) ? 60 : remainingMinutes;

        /* Day hours: dayStartHour (inclusive) to nightStartHour (exclusive) */
        if (hour >= config->dayStartHour && hour < config->nightStartHour) {
            dayMinutes += stepMinutes;
        } else {
            nightMinutes += stepMinutes;
        }

        remainingMinutes -= stepMinutes;
        currentSegmentTime += (stepMinutes * 60);
    }

    double dayHours = ceil(dayMinutes / 60.0);
    double nightHours = ceil(nightMinutes / 60.0);

    /* If total elapsed hours rounded up is less than combined ceil, normalize */
    double totalBilledHours = ceil(totalMinutes / 60.0);
    if (dayHours + nightHours > totalBilledHours && totalBilledHours > 0) {
        if (dayMinutes >= nightMinutes) {
            dayHours = totalBilledHours - nightHours;
            if (dayHours < 0) dayHours = 0;
        } else {
            nightHours = totalBilledHours - dayHours;
            if (nightHours < 0) nightHours = 0;
        }
    }

    breakdown->dayHours = dayHours;
    breakdown->nightHours = nightHours;
    breakdown->dayCharge = dayHours * config->dayHourlyRate;
    breakdown->nightCharge = nightHours * config->nightHourlyRate;

    double calculatedBase = breakdown->dayCharge + breakdown->nightCharge;

    /* Enforce Minimum Parking Fee */
    if (calculatedBase < config->minFee) {
        calculatedBase = config->minFee;
    }
    breakdown->appliedFeeBeforeCap = calculatedBase;

    /* Apply Maximum Daily Cap per 24 hours */
    int days = totalMinutes / (24 * 60);
    int remainderMin = totalMinutes % (24 * 60);
    double cappedBase = calculatedBase;

    if (days > 0) {
        double maxForDays = (days + (remainderMin > 0 ? 1 : 0)) * config->maxDailyCap;
        if (calculatedBase > maxForDays) {
            cappedBase = maxForDays;
            breakdown->maxDailyCapApplied = true;
        }
    } else {
        if (calculatedBase > config->maxDailyCap) {
            cappedBase = config->maxDailyCap;
            breakdown->maxDailyCapApplied = true;
        }
    }

    breakdown->baseFee = cappedBase;

    /* Calculate Overstay Penalty */
    int overstayMin = 0;
    double fine = calculateOverstayFine(totalMinutes, config->maxDurationHours,
                                        config->gracePeriodMinutes,
                                        config->overstayFinePerHour, &overstayMin);
    breakdown->overstayFine = fine;
    breakdown->overstayMinutes = overstayMin;

    breakdown->totalPayable = breakdown->baseFee + breakdown->overstayFine;

    snprintf(breakdown->calculationFormula, sizeof(breakdown->calculationFormula),
             "Base(Day %.1fh×%.0f + Night %.1fh×%.0f = %.2f%s) + Fine(%.2f) = %.2f",
             breakdown->dayHours, config->dayHourlyRate,
             breakdown->nightHours, config->nightHourlyRate,
             breakdown->baseFee,
             breakdown->maxDailyCapApplied ? " [Daily Cap Applied]" : "",
             breakdown->overstayFine,
             breakdown->totalPayable);
}

double calculateOverstayFine(int durationMinutes, int maxDurationHours,
                            int gracePeriodMinutes, double finePerHour,
                            int* outOverstayMinutes) {
    int allowedMinutes = (maxDurationHours * 60) + gracePeriodMinutes;
    if (durationMinutes <= allowedMinutes) {
        if (outOverstayMinutes) *outOverstayMinutes = 0;
        return 0.0;
    }

    int overstayMin = durationMinutes - (maxDurationHours * 60);
    if (outOverstayMinutes) *outOverstayMinutes = overstayMin;

    double overstayHours = ceil((double)overstayMin / 60.0);
    return overstayHours * finePerHour;
}
