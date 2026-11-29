#include "http_server.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <winsock2.h>
#include <ws2tcpip.h>
#include <sys/stat.h>
#include <time.h>
#include <math.h>

#define DB_FILE "parking_db.bin"
int _stricmp(const char *s1, const char *s2);
#if defined(_WIN32) && !defined(stricmp)
#define stricmp _stricmp
#endif

/* Simple JSON parser helpers */
static const char* extractJsonString(const char* json, const char* key, char* out, size_t maxLen) {
    out[0] = '\0';
    if (!json || !key) return NULL;
    char searchKey[64];
    snprintf(searchKey, sizeof(searchKey), "\"%s\"", key);
    const char* p = strstr(json, searchKey);
    if (!p) return NULL;
    p += strlen(searchKey);
    while (*p && (*p == ' ' || *p == ':' || *p == '\t' || *p == '\r' || *p == '\n')) p++;
    if (*p == '"') {
        p++;
        size_t idx = 0;
        while (*p && *p != '"' && idx < maxLen - 1) {
            if (*p == '\\' && *(p + 1)) p++;
            out[idx++] = *p++;
        }
        out[idx] = '\0';
        return out;
    }
    return NULL;
}

static double extractJsonNumber(const char* json, const char* key, double defVal) {
    if (!json || !key) return defVal;
    char searchKey[64];
    snprintf(searchKey, sizeof(searchKey), "\"%s\"", key);
    const char* p = strstr(json, searchKey);
    if (!p) return defVal;
    p += strlen(searchKey);
    while (*p && (*p == ' ' || *p == ':' || *p == '\t' || *p == '\r' || *p == '\n')) p++;
    return atof(p);
}

/* Query string parser helper */
static const char* getQueryParam(const char* fullUri, const char* paramName, char* outVal, size_t maxLen) {
    outVal[0] = '\0';
    if (!fullUri || !paramName) return NULL;
    const char* q = strchr(fullUri, '?');
    if (!q) return NULL;
    q++; /* skip '?' */

    char searchKey[64];
    snprintf(searchKey, sizeof(searchKey), "%s=", paramName);
    size_t kLen = strlen(searchKey);

    const char* p = q;
    while (p && *p) {
        if (strncmp(p, searchKey, kLen) == 0) {
            p += kLen;
            size_t idx = 0;
            while (*p && *p != '&' && *p != ' ' && idx < maxLen - 1) {
                outVal[idx++] = *p++;
            }
            outVal[idx] = '\0';
            return outVal;
        }
        p = strchr(p, '&');
        if (p) p++;
    }
    return NULL;
}

static const char* getCurrency(DatabaseState* db) {
    if (db && db->lot && db->lot->rates.currencySymbol[0] != '\0') {
        return db->lot->rates.currencySymbol;
    }
    return "₹";
}

/* Sends HTTP response with CORS headers */
static void sendHttpResponse(SOCKET client, int statusCode, const char* contentType, const char* body, int bodyLen) {
    if (bodyLen < 0) bodyLen = body ? (int)strlen(body) : 0;
    const char* statusText = (statusCode == 200) ? "OK" :
                            (statusCode == 201) ? "Created" :
                            (statusCode == 400) ? "Bad Request" :
                            (statusCode == 404) ? "Not Found" : "Internal Server Error";

    char header[1024];
    int headerLen = snprintf(header, sizeof(header),
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %d\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
        "Connection: close\r\n\r\n",
        statusCode, statusText, contentType ? contentType : "application/json", bodyLen);

    int totalSent = 0;
    while (totalSent < headerLen) {
        int n = send(client, header + totalSent, headerLen - totalSent, 0);
        if (n <= 0) break;
        totalSent += n;
    }

    if (body && bodyLen > 0) {
        totalSent = 0;
        while (totalSent < bodyLen) {
            int n = send(client, body + totalSent, bodyLen - totalSent, 0);
            if (n <= 0) break;
            totalSent += n;
        }
    }
}

static void sendJson(SOCKET client, int statusCode, const char* jsonStr) {
    sendHttpResponse(client, statusCode, "application/json", jsonStr, -1);
}

static void sendErrorJson(SOCKET client, int statusCode, const char* message) {
    char buf[512];
    snprintf(buf, sizeof(buf), "{\"detail\": \"%s\"}", message ? message : "Error");
    sendHttpResponse(client, statusCode, "application/json", buf, -1);
}

/* Static file server */
static void serveStaticFile(SOCKET client, const char* path) {
    char fullPath[512];
    if (strcmp(path, "/") == 0 || strcmp(path, "") == 0) {
        snprintf(fullPath, sizeof(fullPath), "../frontend/dist/index.html");
    } else {
        snprintf(fullPath, sizeof(fullPath), "../frontend/dist/%s", path[0] == '/' ? path + 1 : path);
    }

    FILE* f = fopen(fullPath, "rb");
    if (!f) {
        /* Fallback to index.html for SPA routes */
        snprintf(fullPath, sizeof(fullPath), "../frontend/dist/index.html");
        f = fopen(fullPath, "rb");
        if (!f) {
            sendErrorJson(client, 404, "Frontend build not found. Run npm run build in frontend.");
            return;
        }
    }

    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fseek(f, 0, SEEK_SET);

    const char* ext = strrchr(fullPath, '.');
    const char* mime = "text/html; charset=UTF-8";
    if (ext) {
        if (strcmp(ext, ".html") == 0) mime = "text/html; charset=UTF-8";
        else if (strcmp(ext, ".js") == 0) mime = "application/javascript";
        else if (strcmp(ext, ".css") == 0) mime = "text/css";
        else if (strcmp(ext, ".json") == 0) mime = "application/json";
        else if (strcmp(ext, ".png") == 0) mime = "image/png";
        else if (strcmp(ext, ".svg") == 0) mime = "image/svg+xml";
        else if (strcmp(ext, ".ico") == 0) mime = "image/x-icon";
        else mime = "application/octet-stream";
    }

    char header[512];
    int headerLen = snprintf(header, sizeof(header),
        "HTTP/1.1 200 OK\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %ld\r\n"
        "Cache-Control: no-cache, no-store, must-revalidate\r\n"
        "Pragma: no-cache\r\n"
        "Expires: 0\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Connection: close\r\n\r\n",
        mime, size);
    
    int headerSent = 0;
    while (headerSent < headerLen) {
        int n = send(client, header + headerSent, headerLen - headerSent, 0);
        if (n <= 0) break;
        headerSent += n;
    }

    char chunk[8192];
    size_t n = 0;
    while ((n = fread(chunk, 1, sizeof(chunk), f)) > 0) {
        int chunkSent = 0;
        int chunkLen = (int)n;
        while (chunkSent < chunkLen) {
            int s = send(client, chunk + chunkSent, chunkLen - chunkSent, 0);
            if (s <= 0) break;
            chunkSent += s;
        }
    }
    fclose(f);
}

/* Route Handlers */

static void handleGetStatus(SOCKET client, DatabaseState* db) {
    time_t raw = (time_t)db->simulatedTime;
    struct tm* tmInfo = localtime(&raw);
    char timeStr[64] = "";
    if (tmInfo) strftime(timeStr, sizeof(timeStr), "%Y-%m-%d %I:%M:%S %p", tmInfo);

    int hour = tmInfo ? tmInfo->tm_hour : 12;
    bool isNight = (hour < 6 || hour >= 22);

    char resp[1024];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"status\": \"online\",\n"
        "  \"c_engine\": {\n"
        "    \"online\": true,\n"
        "    \"compiler\": \"MinGW GCC 6.3.0\",\n"
        "    \"architecture\": \"Pure C (x86 ISO C99)\",\n"
        "    \"executable\": \"parking_backend.exe\"\n"
        "  },\n"
        "  \"database\": {\n"
        "    \"type\": \"Pure C Binary & File Engine\",\n"
        "    \"persistence\": \"File-backed (parking_db.bin)\",\n"
        "    \"connected\": true\n"
        "  },\n"
        "  \"simulated_clock\": {\n"
        "    \"timestamp\": %ld,\n"
        "    \"formatted\": \"%s\",\n"
        "    \"hour\": %d,\n"
        "    \"is_night\": %s\n"
        "  }\n"
        "}",
        db->simulatedTime, timeStr, hour, isNight ? "true" : "false");

    sendJson(client, 200, resp);
}

static void handleGetDashboard(SOCKET client, DatabaseState* db) {
    ParkingLot* lot = db->lot;
    long now = db->simulatedTime;

    int totalSlots = lot->activeSlotsCount;
    int occupied = lot->occupiedCount;
    int maintenance = 0;
    for (int i = 0; i < totalSlots; ++i) {
        if (lot->slots[i].status == SLOT_MAINTENANCE) maintenance++;
    }
    int available = totalSlots - occupied - maintenance;
    if (available < 0) available = 0;
    double occPct = totalSlots > 0 ? ((double)occupied / totalSlots) * 100.0 : 0.0;

    /* Count active vehicles and overstay vehicles */
    int activeVehicles = 0;
    int overstayCount = 0;
    long maxAllowedSec = (lot->rates.maxDurationHours * 3600) + (lot->rates.gracePeriodMinutes * 60);

    /* Today's transactions metrics */
    long dayStart = (now / 86400) * 86400;
    long dayEnd = dayStart + 86400;

    int todayEntries = 0, todayExits = 0;
    double todayRevenue = 0.0, todayFines = 0.0;

    for (int i = 0; i < totalSlots; ++i) {
        if (lot->slots[i].status == SLOT_OCCUPIED && lot->slots[i].assignedVehicle) {
            activeVehicles++;
            long elapsed = now - lot->slots[i].assignedVehicle->entryTime;
            if (elapsed > maxAllowedSec) {
                overstayCount++;
            }
            if (lot->slots[i].assignedVehicle->entryTime >= dayStart && lot->slots[i].assignedVehicle->entryTime < dayEnd) {
                todayEntries++;
            }
        }
    }

    for (int i = 0; i < db->transactionCount; ++i) {
        TransactionRecord* t = &db->transactions[i];
        if (t->timestamp >= dayStart && t->timestamp < dayEnd) {
            todayExits++;
            todayRevenue += t->totalAmount;
            todayFines += t->overstayFine;
        }
    }
    for (int i = 0; i < db->sessionHistoryCount; ++i) {
        if (db->sessionHistory[i].entryTime >= dayStart && db->sessionHistory[i].entryTime < dayEnd) {
            todayEntries++;
        }
    }

    /* Size breakdown */
    int sTot = 0, mTot = 0, lTot = 0;
    int sOcc = 0, mOcc = 0, lOcc = 0;
    for (int i = 0; i < totalSlots; ++i) {
        if (lot->slots[i].size == SIZE_SMALL) { sTot++; if (lot->slots[i].status == SLOT_OCCUPIED) sOcc++; }
        else if (lot->slots[i].size == SIZE_MEDIUM) { mTot++; if (lot->slots[i].status == SLOT_OCCUPIED) mOcc++; }
        else if (lot->slots[i].size == SIZE_LARGE) { lTot++; if (lot->slots[i].status == SLOT_OCCUPIED) lOcc++; }
    }

    /* Allocate buffer for JSON */
    char* buf = (char*)malloc(16384);
    if (!buf) {
        sendErrorJson(client, 500, "Out of memory");
        return;
    }

    int pos = snprintf(buf, 16384,
        "{\n"
        "  \"metrics\": {\n"
        "    \"totalSlots\": %d,\n"
        "    \"occupiedSlots\": %d,\n"
        "    \"availableSlots\": %d,\n"
        "    \"maintenanceSlots\": %d,\n"
        "    \"occupancyPercentage\": %.1f,\n"
        "    \"activeVehicles\": %d,\n"
        "    \"todayRevenue\": %.2f,\n"
        "    \"todayFines\": %.2f,\n"
        "    \"todayEntries\": %d,\n"
        "    \"todayExits\": %d,\n"
        "    \"overstayVehicles\": %d,\n"
        "    \"totalCapacity\": %d\n"
        "  },\n"
        "  \"sizeBreakdown\": {\n"
        "    \"SMALL\": {\"total\": %d, \"occupied\": %d},\n"
        "    \"MEDIUM\": {\"total\": %d, \"occupied\": %d},\n"
        "    \"LARGE\": {\"total\": %d, \"occupied\": %d}\n"
        "  },\n"
        "  \"currencySymbol\": \"%s\",\n"
        "  \"simulatedTime\": %ld,\n"
        "  \"recentTransactions\": [\n",
        totalSlots, occupied, available, maintenance, occPct,
        activeVehicles, todayRevenue, todayFines, todayEntries, todayExits, overstayCount, lot->totalCapacity,
        sTot, sOcc, mTot, mOcc, lTot, lOcc, getCurrency(db), now);

    int recLimit = 6;
    int count = 0;
    for (int i = db->transactionCount - 1; i >= 0 && count < recLimit; --i) {
        TransactionRecord* t = &db->transactions[i];
        pos += snprintf(buf + pos, 16384 - pos,
            "    {\n"
            "      \"transaction_id\": \"%s\",\n"
            "      \"receipt_number\": \"%s\",\n"
            "      \"vehicle_reg\": \"%s\",\n"
            "      \"slot_id\": \"%s\",\n"
            "      \"duration_minutes\": %d,\n"
            "      \"total_amount\": %.2f,\n"
            "      \"payment_method\": \"%s\",\n"
            "      \"timestamp\": %ld\n"
            "    }%s\n",
            t->transactionId, t->receiptNumber, t->vehicleReg, t->slotId,
            t->durationMinutes, t->totalAmount, t->paymentMethod, t->timestamp,
            (count == recLimit - 1 || i == 0) ? "" : ",");
        count++;
    }

    pos += snprintf(buf + pos, 16384 - pos, "  ]\n}\n");

    sendJson(client, 200, buf);
    free(buf);
}

static void handleGetSlots(SOCKET client, DatabaseState* db, const char* fullUri) {
    ParkingLot* lot = db->lot;
    long now = db->simulatedTime;
    long maxSec = (lot->rates.maxDurationHours * 3600) + (lot->rates.gracePeriodMinutes * 60);

    char filterSize[32] = "";
    char filterStatus[32] = "";
    char filterSearch[64] = "";
    getQueryParam(fullUri, "size", filterSize, sizeof(filterSize));
    getQueryParam(fullUri, "status", filterStatus, sizeof(filterStatus));
    getQueryParam(fullUri, "search", filterSearch, sizeof(filterSearch));

    char* buf = (char*)malloc(32768);
    if (!buf) {
        sendErrorJson(client, 500, "Out of memory");
        return;
    }

    int pos = snprintf(buf, 32768, "[\n");
    int writtenCount = 0;

    for (int i = 0; i < lot->activeSlotsCount; ++i) {
        ParkingSlot* s = &lot->slots[i];
        bool isOcc = (s->status == SLOT_OCCUPIED && s->assignedVehicle != NULL);
        bool isMaint = (s->status == SLOT_MAINTENANCE);
        const char* statusStr = isOcc ? "OCCUPIED" : (isMaint ? "MAINTENANCE" : "AVAILABLE");
        const char* sizeStr = sizeToString(s->size);

        /* Filter checks */
        if (filterSize[0] && strcmp(filterSize, "ALL") != 0 && stricmp(filterSize, sizeStr) != 0) continue;
        if (filterStatus[0] && strcmp(filterStatus, "ALL") != 0 && stricmp(filterStatus, statusStr) != 0) continue;
        if (filterSearch[0]) {
            bool match = (strstr(s->slotId, filterSearch) != NULL);
            if (!match && isOcc && s->assignedVehicle) {
                if (strstr(s->assignedVehicle->regNumber, filterSearch) != NULL ||
                    strstr(s->assignedVehicle->ownerName, filterSearch) != NULL) {
                    match = true;
                }
            }
            if (!match) continue;
        }

        int durMin = 0;
        bool isOverstay = false;
        double estFee = 0.0, fine = 0.0;

        char vReg[32] = "null", vType[32] = "null", vSize[32] = "null", vOwner[64] = "null", vPhone[32] = "null";
        long entryT = 0;

        if (isOcc && s->assignedVehicle) {
            long elapsed = now - s->assignedVehicle->entryTime;
            if (elapsed < 60) elapsed = 60;
            durMin = (int)(elapsed / 60);
            isOverstay = (elapsed > maxSec);

            FeeBreakdown fb;
            calculateParkingFee(s->assignedVehicle->entryTime, now, &lot->rates, &fb);
            estFee = fb.totalPayable;
            fine = fb.overstayFine;

            snprintf(vReg, sizeof(vReg), "\"%s\"", s->assignedVehicle->regNumber);
            snprintf(vType, sizeof(vType), "\"%s\"", s->assignedVehicle->vehicleType);
            snprintf(vSize, sizeof(vSize), "\"%s\"", sizeToString(s->assignedVehicle->size));
            snprintf(vOwner, sizeof(vOwner), "\"%s\"", s->assignedVehicle->ownerName);
            snprintf(vPhone, sizeof(vPhone), "\"%s\"", s->assignedVehicle->contactNumber);
            entryT = s->assignedVehicle->entryTime;
        }

        if (writtenCount > 0) {
            pos += snprintf(buf + pos, 32768 - pos, ",\n");
        }

        pos += snprintf(buf + pos, 32768 - pos,
            "  {\n"
            "    \"slot_id\": \"%s\",\n"
            "    \"size\": \"%s\",\n"
            "    \"status\": \"%s\",\n"
            "    \"is_maintenance\": %d,\n"
            "    \"floor_number\": %d,\n"
            "    \"row_number\": %d,\n"
            "    \"vehicle_reg\": %s,\n"
            "    \"vehicle_type\": %s,\n"
            "    \"vehicle_size\": %s,\n"
            "    \"owner_name\": %s,\n"
            "    \"contact_number\": %s,\n"
            "    \"entry_time\": %ld,\n"
            "    \"durationMinutes\": %d,\n"
            "    \"isOverstay\": %s,\n"
            "    \"estimatedFee\": %.2f,\n"
            "    \"overstayFine\": %.2f\n"
            "  }",
            s->slotId, sizeStr, statusStr,
            isMaint ? 1 : 0,
            s->floorNumber, s->rowNumber,
            vReg, vType, vSize, vOwner, vPhone, entryT,
            durMin, isOverstay ? "true" : "false", estFee, fine);
        writtenCount++;
    }

    pos += snprintf(buf + pos, 32768 - pos, "\n]\n");

    sendJson(client, 200, buf);
    free(buf);
}

static void handleAddSlot(SOCKET client, DatabaseState* db, const char* body) {
    char slotId[32] = "";
    char sizeStr[32] = "MEDIUM";
    extractJsonString(body, "slotId", slotId, sizeof(slotId));
    if (!slotId[0]) extractJsonString(body, "slot_id", slotId, sizeof(slotId));
    extractJsonString(body, "size", sizeStr, sizeof(sizeStr));
    int floorNum = (int)extractJsonNumber(body, "floorNumber", 1);
    if (floorNum == 1) floorNum = (int)extractJsonNumber(body, "floor_number", 1);
    int rowNum = (int)extractJsonNumber(body, "rowNumber", 1);
    if (rowNum == 1) rowNum = (int)extractJsonNumber(body, "row_number", 1);

    if (!slotId[0]) {
        sendErrorJson(client, 400, "Slot ID is required");
        return;
    }

    VehicleSize sz = stringToSize(sizeStr);
    bool ok = addSlot(db->lot, slotId, sz, floorNum, rowNum);
    if (!ok) {
        sendErrorJson(client, 400, "Failed to add slot. Slot ID may already exist or capacity full.");
        return;
    }

    saveDatabaseToFile(db, DB_FILE);
    char resp[512];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"message\": \"Slot %s created successfully.\",\n"
        "  \"slot_id\": \"%s\",\n"
        "  \"slot\": {\n"
        "    \"id\": \"%s\",\n"
        "    \"slot_id\": \"%s\",\n"
        "    \"size\": \"%s\",\n"
        "    \"status\": \"AVAILABLE\",\n"
        "    \"floor_number\": %d,\n"
        "    \"row_number\": %d\n"
        "  }\n"
        "}",
        slotId, slotId, slotId, slotId, sizeToString(sz), floorNum, rowNum);
    sendJson(client, 201, resp);
}

static void handleDeleteSlot(SOCKET client, DatabaseState* db, const char* slotId) {
    if (!slotId || !slotId[0]) {
        sendErrorJson(client, 400, "Slot ID is required");
        return;
    }

    char errBuf[256] = "";
    bool ok = deleteSlot(db->lot, slotId, errBuf, sizeof(errBuf));
    if (!ok) {
        sendErrorJson(client, 400, errBuf[0] ? errBuf : "Failed to delete slot");
        return;
    }

    saveDatabaseToFile(db, DB_FILE);
    char resp[256];
    snprintf(resp, sizeof(resp), "{\"success\": true, \"message\": \"Slot %s deleted successfully.\"}", slotId);
    sendJson(client, 200, resp);
}

static void handleUpdateSlot(SOCKET client, DatabaseState* db, const char* slotId, const char* body) {
    if (!slotId || !slotId[0]) {
        sendErrorJson(client, 400, "Slot ID is required");
        return;
    }

    char sizeStr[32] = "";
    extractJsonString(body, "size", sizeStr, sizeof(sizeStr));
    int isMaint = (int)extractJsonNumber(body, "isMaintenance", -1);
    VehicleSize sz = sizeStr[0] ? stringToSize(sizeStr) : (VehicleSize)0;

    bool ok = updateSlot(db->lot, slotId, sz, isMaint);
    if (!ok) {
        sendErrorJson(client, 400, "Failed to update slot (slot may be occupied or not found)");
        return;
    }

    saveDatabaseToFile(db, DB_FILE);
    sendJson(client, 200, "{\"success\": true, \"message\": \"Slot updated successfully.\"}");
}

static void handleToggleMaintenance(SOCKET client, DatabaseState* db, const char* body) {
    char slotId[32] = "";
    extractJsonString(body, "slot_id", slotId, sizeof(slotId));
    if (!slotId[0]) extractJsonString(body, "slotId", slotId, sizeof(slotId));

    if (!slotId[0]) {
        sendErrorJson(client, 400, "Slot ID is required");
        return;
    }

    int newStatus = 0;
    bool ok = toggleMaintenance(db->lot, slotId, &newStatus);
    if (!ok) {
        sendErrorJson(client, 400, "Cannot toggle maintenance on occupied or missing slot");
        return;
    }

    saveDatabaseToFile(db, DB_FILE);
    char resp[512];
    const char* statStr = (newStatus == SLOT_MAINTENANCE) ? "MAINTENANCE" : "AVAILABLE";
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"slot_id\": \"%s\",\n"
        "  \"status\": \"%s\",\n"
        "  \"slot\": {\n"
        "    \"slot_id\": \"%s\",\n"
        "    \"status\": \"%s\"\n"
        "  }\n"
        "}",
        slotId, statStr, slotId, statStr);
    sendJson(client, 200, resp);
}

static void handlePreviewAllocation(SOCKET client, DatabaseState* db, const char* fullUri, const char* body) {
    char sizeStr[32] = "MEDIUM";
    extractJsonString(body, "vehicleSize", sizeStr, sizeof(sizeStr));
    if (!sizeStr[0] || strcmp(sizeStr, "MEDIUM") == 0) {
        getQueryParam(fullUri, "size", sizeStr, sizeof(sizeStr));
        if (!sizeStr[0]) getQueryParam(fullUri, "vehicleSize", sizeStr, sizeof(sizeStr));
    }
    if (!sizeStr[0]) strncpy(sizeStr, "MEDIUM", sizeof(sizeStr) - 1);
    VehicleSize vSize = stringToSize(sizeStr);

    AllocationTrace trace;
    int idx = allocateSlot(db->lot, vSize, &trace);

    size_t bufCapacity = 65536;
    char* buf = (char*)malloc(bufCapacity);
    if (!buf) {
        sendErrorJson(client, 500, "Out of memory");
        return;
    }

    int pos = snprintf(buf, bufCapacity,
        "{\n"
        "  \"success\": %s,\n"
        "  \"requestedSize\": \"%s\",\n"
        "  \"chosenSlotId\": \"%s\",\n"
        "  \"chosenSlotSize\": \"%s\",\n"
        "  \"chosenSlotIndex\": %d,\n"
        "  \"totalSlotsEvaluated\": %d,\n"
        "  \"adequateSlotsFound\": %d,\n"
        "  \"message\": \"%s\",\n"
        "  \"steps\": [\n",
        trace.success ? "true" : "false",
        sizeToString(vSize),
        trace.chosenSlotId,
        sizeToString(trace.chosenSlotSize),
        idx,
        trace.totalSlotsEvaluated,
        trace.adequateSlotsFound,
        trace.message);

    for (int i = 0; i < trace.stepCount; ++i) {
        if (pos + 512 >= (int)bufCapacity) break;
        AllocationStep* st = &trace.steps[i];
        pos += snprintf(buf + pos, bufCapacity - pos,
            "    {\n"
            "      \"slotId\": \"%s\",\n"
            "      \"slotSize\": \"%s\",\n"
            "      \"status\": %d,\n"
            "      \"isAdequate\": %s,\n"
            "      \"isConsidered\": %s,\n"
            "      \"reason\": \"%s\"\n"
            "    }%s\n",
            st->slotId, sizeToString(st->slotSize), st->status,
            st->isAdequate ? "true" : "false",
            st->isConsidered ? "true" : "false",
            st->reason,
            (i == trace.stepCount - 1) ? "" : ",");
    }

    if (pos + 32 < (int)bufCapacity) {
        pos += snprintf(buf + pos, bufCapacity - pos, "  ]\n}\n");
    }

    sendJson(client, 200, buf);
    free(buf);
}

static void handleVehicleEntry(SOCKET client, DatabaseState* db, const char* body) {
    char reg[32] = "", vtype[32] = "Sedan", sizeStr[32] = "MEDIUM";
    char owner[64] = "Driver", phone[32] = "";
    extractJsonString(body, "regNumber", reg, sizeof(reg));
    if (!reg[0]) extractJsonString(body, "registration_number", reg, sizeof(reg));
    extractJsonString(body, "vehicleType", vtype, sizeof(vtype));
    if (!vtype[0] || strcmp(vtype, "Sedan") == 0) {
        char tempType[32] = "";
        extractJsonString(body, "vehicle_type", tempType, sizeof(tempType));
        if (tempType[0]) strncpy(vtype, tempType, sizeof(vtype) - 1);
    }
    extractJsonString(body, "vehicleSize", sizeStr, sizeof(sizeStr));
    if (!sizeStr[0] || strcmp(sizeStr, "MEDIUM") == 0) {
        char tempSize[32] = "";
        extractJsonString(body, "vehicle_size", tempSize, sizeof(tempSize));
        if (tempSize[0]) strncpy(sizeStr, tempSize, sizeof(sizeStr) - 1);
    }
    extractJsonString(body, "ownerName", owner, sizeof(owner));
    if (!owner[0] || strcmp(owner, "Driver") == 0) {
        char tempOwner[64] = "";
        extractJsonString(body, "owner_name", tempOwner, sizeof(tempOwner));
        if (tempOwner[0]) strncpy(owner, tempOwner, sizeof(owner) - 1);
    }
    extractJsonString(body, "contactNumber", phone, sizeof(phone));
    if (!phone[0]) extractJsonString(body, "contact", phone, sizeof(phone));

    if (!reg[0]) {
        sendErrorJson(client, 400, "Registration number is required");
        return;
    }

    Vehicle v;
    memset(&v, 0, sizeof(Vehicle));
    strncpy(v.regNumber, reg, sizeof(v.regNumber) - 1);
    strncpy(v.vehicleType, vtype, sizeof(v.vehicleType) - 1);
    v.size = stringToSize(sizeStr);
    strncpy(v.ownerName, owner, sizeof(v.ownerName) - 1);
    strncpy(v.contactNumber, phone, sizeof(v.contactNumber) - 1);

    EntryResult result;
    bool ok = vehicleEntry(db->lot, &v, db->simulatedTime, &result);
    if (!ok) {
        sendErrorJson(client, 400, result.message);
        return;
    }

    upsertDirectoryVehicle(db, v.regNumber, v.vehicleType, v.size, v.ownerName, v.contactNumber, 0.0, db->simulatedTime);
    saveDatabaseToFile(db, DB_FILE);

    char resp[4096];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"message\": \"%s\",\n"
        "  \"session\": {\n"
        "    \"sessionId\": \"%s\",\n"
        "    \"session_id\": \"%s\",\n"
        "    \"vehicleReg\": \"%s\",\n"
        "    \"vehicle_reg\": \"%s\",\n"
        "    \"vehicleType\": \"%s\",\n"
        "    \"vehicle_type\": \"%s\",\n"
        "    \"vehicleSize\": \"%s\",\n"
        "    \"vehicle_size\": \"%s\",\n"
        "    \"ownerName\": \"%s\",\n"
        "    \"owner_name\": \"%s\",\n"
        "    \"slotId\": \"%s\",\n"
        "    \"slot_id\": \"%s\",\n"
        "    \"slotSize\": \"%s\",\n"
        "    \"slot_size\": \"%s\",\n"
        "    \"entryTime\": %ld,\n"
        "    \"entry_time\": %ld,\n"
        "    \"entryTimeFormatted\": \"Entry Confirmed\"\n"
        "  },\n"
        "  \"cPointerLink\": {\n"
        "    \"vehicleMemoryAddress\": \"0x%p\",\n"
        "    \"slotMemoryAddress\": \"0x%p\",\n"
        "    \"cPointerSyntax\": \"slot->assignedVehicle = &lot->activeVehicles[i]\"\n"
        "  },\n"
        "  \"greedyTrace\": {\n"
        "    \"requestedSize\": \"%s\",\n"
        "    \"chosenSlotId\": \"%s\",\n"
        "    \"chosenSlotSize\": \"%s\",\n"
        "    \"steps\": []\n"
        "  }\n"
        "}",
        result.message, result.sessionId, result.sessionId, v.regNumber, v.regNumber,
        v.vehicleType, v.vehicleType, sizeToString(v.size), sizeToString(v.size),
        v.ownerName, v.ownerName, result.assignedSlotId, result.assignedSlotId,
        sizeToString(result.assignedSlotSize), sizeToString(result.assignedSlotSize),
        result.entryTime, result.entryTime, result.vehicleMemoryAddress, result.slotMemoryAddress,
        sizeToString(v.size), result.assignedSlotId, sizeToString(result.assignedSlotSize));

    sendJson(client, 200, resp);
}

static void handleVehicleExit(SOCKET client, DatabaseState* db, const char* body) {
    char ident[64] = "", payMethod[32] = "UPI";
    extractJsonString(body, "identifier", ident, sizeof(ident));
    if (!ident[0]) extractJsonString(body, "registration_number", ident, sizeof(ident));
    if (!ident[0]) extractJsonString(body, "regNumber", ident, sizeof(ident));
    if (!ident[0]) extractJsonString(body, "session_id", ident, sizeof(ident));
    if (!ident[0]) extractJsonString(body, "sessionId", ident, sizeof(ident));
    extractJsonString(body, "paymentMethod", payMethod, sizeof(payMethod));
    if (!payMethod[0] || strcmp(payMethod, "UPI") == 0) {
        char tempPay[32] = "";
        extractJsonString(body, "payment_method", tempPay, sizeof(tempPay));
        if (tempPay[0]) strncpy(payMethod, tempPay, sizeof(payMethod) - 1);
    }

    if (!ident[0]) {
        sendErrorJson(client, 400, "Identifier is required");
        return;
    }

    ExitResult res;
    bool ok = vehicleExit(db->lot, ident, db->simulatedTime, &res);
    if (!ok) {
        sendErrorJson(client, 404, res.message);
        return;
    }

    /* Record in transactions and sessions */
    TransactionRecord tx;
    memset(&tx, 0, sizeof(TransactionRecord));
    snprintf(tx.transactionId, sizeof(tx.transactionId), "TX-%ld-%d", res.exitTime, db->transactionCount + 1);
    snprintf(tx.receiptNumber, sizeof(tx.receiptNumber), "REC-2026-%04d", 1000 + db->transactionCount + 1);
    strncpy(tx.sessionId, res.sessionId, sizeof(tx.sessionId) - 1);
    strncpy(tx.vehicleReg, res.vehicleReg, sizeof(tx.vehicleReg) - 1);
    strncpy(tx.vehicleType, res.vehicleType, sizeof(tx.vehicleType) - 1);
    strncpy(tx.slotId, res.slotId, sizeof(tx.slotId) - 1);
    tx.entryTime = res.entryTime;
    tx.exitTime = res.exitTime;
    tx.durationMinutes = res.durationMinutes;
    tx.baseFee = res.baseFee;
    tx.overstayFine = res.overstayFine;
    tx.totalAmount = res.totalAmount;
    strncpy(tx.paymentMethod, payMethod, sizeof(tx.paymentMethod) - 1);
    strncpy(tx.paymentStatus, "PAID", sizeof(tx.paymentStatus) - 1);
    tx.timestamp = res.exitTime;
    strncpy(tx.formula, res.formula, sizeof(tx.formula) - 1);

    recordTransaction(db, &tx);
    upsertDirectoryVehicle(db, res.vehicleReg, res.vehicleType, res.vehicleSize, res.ownerName, "", tx.totalAmount, res.exitTime);

    saveDatabaseToFile(db, DB_FILE);

    char resp[3072];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"message\": \"%s\",\n"
        "  \"receipt\": {\n"
        "    \"receiptNumber\": \"%s\",\n"
        "    \"receipt_number\": \"%s\",\n"
        "    \"transactionId\": \"%s\",\n"
        "    \"transaction_id\": \"%s\",\n"
        "    \"sessionId\": \"%s\",\n"
        "    \"session_id\": \"%s\",\n"
        "    \"vehicleReg\": \"%s\",\n"
        "    \"vehicle_reg\": \"%s\",\n"
        "    \"vehicleType\": \"%s\",\n"
        "    \"vehicle_type\": \"%s\",\n"
        "    \"vehicleSize\": \"%s\",\n"
        "    \"vehicle_size\": \"%s\",\n"
        "    \"ownerName\": \"%s\",\n"
        "    \"owner_name\": \"%s\",\n"
        "    \"slotId\": \"%s\",\n"
        "    \"slot_id\": \"%s\",\n"
        "    \"entryTime\": %ld,\n"
        "    \"entry_time\": %ld,\n"
        "    \"exitTime\": %ld,\n"
        "    \"exit_time\": %ld,\n"
        "    \"entryFormatted\": \"Parked Time\",\n"
        "    \"exitFormatted\": \"Exit Time\",\n"
        "    \"durationMinutes\": %d,\n"
        "    \"duration_minutes\": %d,\n"
        "    \"durationFormatted\": \"%dh %dm\",\n"
        "    \"dayHours\": %.1f,\n"
        "    \"nightHours\": %.1f,\n"
        "    \"dayCharge\": %.2f,\n"
        "    \"day_charge\": %.2f,\n"
        "    \"nightCharge\": %.2f,\n"
        "    \"night_charge\": %.2f,\n"
        "    \"baseFee\": %.2f,\n"
        "    \"base_fee\": %.2f,\n"
        "    \"overstayFine\": %.2f,\n"
        "    \"overstay_fine\": %.2f,\n"
        "    \"overstayMinutes\": %d,\n"
        "    \"gracePeriodApplied\": %s,\n"
        "    \"maxDailyCapApplied\": %s,\n"
        "    \"totalAmount\": %.2f,\n"
        "    \"total_amount\": %.2f,\n"
        "    \"currencySymbol\": \"%s\",\n"
        "    \"paymentMethod\": \"%s\",\n"
        "    \"payment_method\": \"%s\",\n"
        "    \"paymentStatus\": \"PAID\",\n"
        "    \"formula\": \"%s\"\n"
        "  }\n"
        "}",
        res.message, tx.receiptNumber, tx.receiptNumber, tx.transactionId, tx.transactionId,
        tx.sessionId, tx.sessionId, tx.vehicleReg, tx.vehicleReg, res.vehicleType, res.vehicleType,
        sizeToString(res.vehicleSize), sizeToString(res.vehicleSize), res.ownerName, res.ownerName,
        tx.slotId, tx.slotId, tx.entryTime, tx.entryTime, tx.exitTime, tx.exitTime,
        tx.durationMinutes, tx.durationMinutes, tx.durationMinutes / 60, tx.durationMinutes % 60,
        res.dayHours, res.nightHours, res.dayCharge, res.dayCharge, res.nightCharge, res.nightCharge,
        tx.baseFee, tx.baseFee, tx.overstayFine, tx.overstayFine, res.overstayMinutes,
        res.gracePeriodApplied ? "true" : "false",
        res.maxDailyCapApplied ? "true" : "false",
        tx.totalAmount, tx.totalAmount, getCurrency(db), tx.paymentMethod, tx.paymentMethod, tx.formula);

    sendJson(client, 200, resp);
}

static void handleExpandLot(SOCKET client, DatabaseState* db, const char* body) {
    int addSlots = (int)extractJsonNumber(body, "additionalSlots", 6);
    if (addSlots <= 0 || addSlots > 50) addSlots = 6;

    int oldCap = db->lot->activeSlotsCount;
    void* oldAddr = NULL;
    void* newAddr = NULL;
    bool ok = expandParkingLot(db->lot, addSlots, &oldAddr, &newAddr);

    if (!ok) {
        sendErrorJson(client, 500, "Failed to reallocate slots memory block");
        return;
    }

    saveDatabaseToFile(db, DB_FILE);

    char resp[2048];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"message\": \"Parking lot expanded by +%d slots via C realloc().\",\n"
        "  \"slotsAdded\": %d,\n"
        "  \"newCapacity\": %d,\n"
        "  \"previousCapacity\": %d,\n"
        "  \"dynamicMemory\": {\n"
        "    \"cFunction\": \"realloc(lot->slots, newCapacity * sizeof(ParkingSlot))\",\n"
        "    \"previousCapacity\": %d,\n"
        "    \"additionalSlots\": %d,\n"
        "    \"newCapacity\": %d,\n"
        "    \"oldMemoryAddress\": \"0x%p\",\n"
        "    \"newMemoryAddress\": \"0x%p\",\n"
        "    \"heapBlockRelocated\": %s\n"
        "  },\n"
        "  \"newSlots\": []\n"
        "}",
        addSlots, addSlots, db->lot->activeSlotsCount, oldCap,
        oldCap, addSlots, db->lot->activeSlotsCount,
        oldAddr, newAddr, (oldAddr != newAddr) ? "true" : "false");

    sendJson(client, 200, resp);
}

static void handleGetDirectory(SOCKET client, DatabaseState* db, const char* fullUri) {
    char searchQ[64] = "";
    char typeQ[32] = "";
    getQueryParam(fullUri, "search", searchQ, sizeof(searchQ));
    getQueryParam(fullUri, "vehicleType", typeQ, sizeof(typeQ));

    char* buf = (char*)malloc(16384);
    if (!buf) { sendErrorJson(client, 500, "Out of memory"); return; }

    int pos = snprintf(buf, 16384, "[\n");
    int writtenCount = 0;

    for (int i = 0; i < db->vehicleDirectoryCount; ++i) {
        DirectoryVehicle* v = &db->directory[i];
        if (typeQ[0] && strcmp(typeQ, "ALL") != 0 && stricmp(typeQ, v->vehicleType) != 0) continue;
        if (searchQ[0]) {
            if (strstr(v->regNumber, searchQ) == NULL &&
                strstr(v->ownerName, searchQ) == NULL &&
                strstr(v->contactNumber, searchQ) == NULL) {
                continue;
            }
        }

        Vehicle* active = findVehicle(db->lot, v->regNumber);
        bool isParked = (active != NULL);
        char slotStr[32] = "null";
        if (isParked) {
            for (int s = 0; s < db->lot->activeSlotsCount; ++s) {
                if (db->lot->slots[s].assignedVehicle == active) {
                    snprintf(slotStr, sizeof(slotStr), "\"%s\"", db->lot->slots[s].slotId);
                    break;
                }
            }
        }

        if (writtenCount > 0) {
            pos += snprintf(buf + pos, 16384 - pos, ",\n");
        }

        pos += snprintf(buf + pos, 16384 - pos,
            "  {\n"
            "    \"reg_number\": \"%s\",\n"
            "    \"vehicle_type\": \"%s\",\n"
            "    \"vehicle_size\": \"%s\",\n"
            "    \"owner_name\": \"%s\",\n"
            "    \"contact_number\": \"%s\",\n"
            "    \"total_visits\": %d,\n"
            "    \"total_spent\": %.2f,\n"
            "    \"last_visit\": %ld,\n"
            "    \"created_at\": %ld,\n"
            "    \"current_status\": \"%s\",\n"
            "    \"current_slot_id\": %s\n"
            "  }",
            v->regNumber, v->vehicleType, sizeToString(v->size),
            v->ownerName, v->contactNumber, v->totalVisits, v->totalSpent,
            v->lastVisit, v->createdAt,
            isParked ? "PARKED" : "EXITED",
            slotStr);
        writtenCount++;
    }
    pos += snprintf(buf + pos, 16384 - pos, "\n]\n");

    sendJson(client, 200, buf);
    free(buf);
}

static void handleVehicleHistory(SOCKET client, DatabaseState* db, const char* regNumber) {
    if (!regNumber || !regNumber[0]) {
        sendErrorJson(client, 400, "Registration number is required");
        return;
    }

    DirectoryVehicle* dirV = NULL;
    for (int i = 0; i < db->vehicleDirectoryCount; ++i) {
        if (stricmp(db->directory[i].regNumber, regNumber) == 0) {
            dirV = &db->directory[i];
            break;
        }
    }

    Vehicle* active = findVehicle(db->lot, regNumber);
    bool isParked = (active != NULL);

    char* buf = (char*)malloc(16384);
    if (!buf) { sendErrorJson(client, 500, "Out of memory"); return; }

    char curSlotBuf[32] = "null";
    if (isParked) {
        for (int s = 0; s < db->lot->activeSlotsCount; ++s) {
            if (db->lot->slots[s].assignedVehicle == active) {
                snprintf(curSlotBuf, sizeof(curSlotBuf), "\"%s\"", db->lot->slots[s].slotId);
                break;
            }
        }
    }

    int pos = snprintf(buf, 16384,
        "{\n"
        "  \"vehicle\": {\n"
        "    \"reg_number\": \"%s\",\n"
        "    \"vehicle_type\": \"%s\",\n"
        "    \"vehicle_size\": \"%s\",\n"
        "    \"owner_name\": \"%s\",\n"
        "    \"contact_number\": \"%s\",\n"
        "    \"total_visits\": %d,\n"
        "    \"total_spent\": %.2f,\n"
        "    \"last_visit\": %ld,\n"
        "    \"created_at\": %ld,\n"
        "    \"current_status\": \"%s\",\n"
        "    \"current_slot_id\": %s\n"
        "  },\n"
        "  \"sessions\": [\n",
        dirV ? dirV->regNumber : regNumber,
        dirV ? dirV->vehicleType : (active ? active->vehicleType : "Car"),
        dirV ? sizeToString(dirV->size) : (active ? sizeToString(active->size) : "MEDIUM"),
        dirV ? dirV->ownerName : (active ? active->ownerName : "Driver"),
        dirV ? dirV->contactNumber : (active ? active->contactNumber : ""),
        dirV ? dirV->totalVisits : 1,
        dirV ? dirV->totalSpent : 0.0,
        dirV ? dirV->lastVisit : (active ? active->entryTime : 0),
        dirV ? dirV->createdAt : (active ? active->entryTime : 0),
        isParked ? "PARKED" : "EXITED",
        curSlotBuf);

    int sessionCount = 0;
    for (int i = db->transactionCount - 1; i >= 0; --i) {
        TransactionRecord* tx = &db->transactions[i];
        if (stricmp(tx->vehicleReg, regNumber) == 0) {
            if (sessionCount > 0) pos += snprintf(buf + pos, 16384 - pos, ",\n");
            pos += snprintf(buf + pos, 16384 - pos,
                "    {\n"
                "      \"session_id\": \"%s\",\n"
                "      \"sessionId\": \"%s\",\n"
                "      \"slot_id\": \"%s\",\n"
                "      \"slotId\": \"%s\",\n"
                "      \"entry_time\": %ld,\n"
                "      \"entryTime\": %ld,\n"
                "      \"exit_time\": %ld,\n"
                "      \"exitTime\": %ld,\n"
                "      \"duration_minutes\": %d,\n"
                "      \"durationMinutes\": %d,\n"
                "      \"base_fee\": %.2f,\n"
                "      \"overstay_fine\": %.2f,\n"
                "      \"total_amount\": %.2f,\n"
                "      \"payment_method\": \"%s\",\n"
                "      \"status\": \"%s\"\n"
                "    }",
                tx->sessionId, tx->sessionId, tx->slotId, tx->slotId, tx->entryTime, tx->entryTime,
                tx->exitTime, tx->exitTime, tx->durationMinutes, tx->durationMinutes,
                tx->baseFee, tx->overstayFine, tx->totalAmount,
                tx->paymentMethod, tx->paymentStatus);
            sessionCount++;
        }
    }

    if (isParked && active) {
        if (sessionCount > 0) pos += snprintf(buf + pos, 16384 - pos, ",\n");
        long now = db->simulatedTime;
        int dur = (int)((now - active->entryTime) / 60);
        pos += snprintf(buf + pos, 16384 - pos,
            "    {\n"
            "      \"session_id\": \"%s\",\n"
            "      \"sessionId\": \"%s\",\n"
            "      \"slot_id\": %s,\n"
            "      \"slotId\": %s,\n"
            "      \"entry_time\": %ld,\n"
            "      \"entryTime\": %ld,\n"
            "      \"exit_time\": 0,\n"
            "      \"exitTime\": 0,\n"
            "      \"duration_minutes\": %d,\n"
            "      \"durationMinutes\": %d,\n"
            "      \"base_fee\": 0.00,\n"
            "      \"overstay_fine\": 0.00,\n"
            "      \"total_amount\": 0.00,\n"
            "      \"payment_method\": \"CURRENTLY PARKED\",\n"
            "      \"status\": \"ACTIVE\"\n"
            "    }",
            active->currentSessionId, active->currentSessionId, curSlotBuf, curSlotBuf,
            active->entryTime, active->entryTime, dur, dur);
    }

    pos += snprintf(buf + pos, 16384 - pos, "\n  ]\n}\n");
    sendJson(client, 200, buf);
    free(buf);
}

static void handleGetTransactions(SOCKET client, DatabaseState* db, const char* fullUri) {
    char searchQ[64] = "";
    char payMethodQ[32] = "";
    char overstayQ[16] = "";
    getQueryParam(fullUri, "search", searchQ, sizeof(searchQ));
    getQueryParam(fullUri, "paymentMethod", payMethodQ, sizeof(payMethodQ));
    getQueryParam(fullUri, "overstayOnly", overstayQ, sizeof(overstayQ));

    char* buf = (char*)malloc(32768);
    if (!buf) { sendErrorJson(client, 500, "Out of memory"); return; }

    int pos = snprintf(buf, 32768, "[\n");
    int writtenCount = 0;

    for (int i = db->transactionCount - 1; i >= 0; --i) {
        TransactionRecord* t = &db->transactions[i];

        if (payMethodQ[0] && strcmp(payMethodQ, "ALL") != 0 && stricmp(payMethodQ, t->paymentMethod) != 0) continue;
        if (overstayQ[0] && strcmp(overstayQ, "true") == 0 && t->overstayFine <= 0.0) continue;
        if (searchQ[0]) {
            if (strstr(t->receiptNumber, searchQ) == NULL &&
                strstr(t->vehicleReg, searchQ) == NULL &&
                strstr(t->slotId, searchQ) == NULL) {
                continue;
            }
        }

        if (writtenCount > 0) {
            pos += snprintf(buf + pos, 32768 - pos, ",\n");
        }

        pos += snprintf(buf + pos, 32768 - pos,
            "  {\n"
            "    \"transaction_id\": \"%s\",\n"
            "    \"receipt_number\": \"%s\",\n"
            "    \"session_id\": \"%s\",\n"
            "    \"vehicle_reg\": \"%s\",\n"
            "    \"slot_id\": \"%s\",\n"
            "    \"entry_time\": %ld,\n"
            "    \"exit_time\": %ld,\n"
            "    \"duration_minutes\": %d,\n"
            "    \"base_fee\": %.2f,\n"
            "    \"overstay_fine\": %.2f,\n"
            "    \"total_amount\": %.2f,\n"
            "    \"payment_method\": \"%s\",\n"
            "    \"payment_status\": \"%s\",\n"
            "    \"timestamp\": %ld,\n"
            "    \"formula\": \"%s\"\n"
            "  }",
            t->transactionId, t->receiptNumber, t->sessionId, t->vehicleReg,
            t->slotId, t->entryTime, t->exitTime, t->durationMinutes,
            t->baseFee, t->overstayFine, t->totalAmount, t->paymentMethod,
            t->paymentStatus, t->timestamp, t->formula);
        writtenCount++;
    }
    pos += snprintf(buf + pos, 32768 - pos, "\n]\n");

    sendJson(client, 200, buf);
    free(buf);
}

static void handleGetAnalytics(SOCKET client, DatabaseState* db, const char* fullUri) {
    char rangeType[32] = "7d";
    getQueryParam(fullUri, "range_type", rangeType, sizeof(rangeType));

    long now = db->simulatedTime;
    int numBuckets = 7;
    long bucketSec = 86400;

    if (strcmp(rangeType, "today") == 0) {
        numBuckets = 24;
        bucketSec = 3600;
    } else if (strcmp(rangeType, "30d") == 0) {
        numBuckets = 30;
        bucketSec = 86400;
    } else if (strcmp(rangeType, "all") == 0) {
        numBuckets = 14;
        bucketSec = 86400;
    }

    struct Bucket {
        long timestamp;
        char dateStr[24];
        double baseRev;
        double fineRev;
        double totalRev;
        int count;
    } buckets[32];

    long startTs = now - ((numBuckets - 1) * bucketSec);
    for (int i = 0; i < numBuckets; ++i) {
        long bTime = startTs + (i * bucketSec);
        buckets[i].timestamp = (bTime / bucketSec) * bucketSec;
        time_t t = (time_t)buckets[i].timestamp;
        struct tm* tm = localtime(&t);
        if (numBuckets == 24) {
            if (tm) strftime(buckets[i].dateStr, sizeof(buckets[i].dateStr), "%I %p", tm);
            else snprintf(buckets[i].dateStr, sizeof(buckets[i].dateStr), "%02d:00", i);
        } else {
            if (tm) strftime(buckets[i].dateStr, sizeof(buckets[i].dateStr), "%b %d", tm);
            else snprintf(buckets[i].dateStr, sizeof(buckets[i].dateStr), "Day %d", i + 1);
        }
        buckets[i].baseRev = 0;
        buckets[i].fineRev = 0;
        buckets[i].totalRev = 0;
        buckets[i].count = 0;
    }

    double totRev = 0, totFine = 0;
    int totExits = 0, overstayCount = 0;
    double durSum = 0;

    for (int i = 0; i < db->transactionCount; ++i) {
        TransactionRecord* tx = &db->transactions[i];
        if (tx->timestamp >= startTs) {
            long dayB = (tx->timestamp / bucketSec) * bucketSec;
            for (int d = 0; d < numBuckets; ++d) {
                if (buckets[d].timestamp == dayB) {
                    buckets[d].baseRev += tx->baseFee;
                    buckets[d].fineRev += tx->overstayFine;
                    buckets[d].totalRev += tx->totalAmount;
                    buckets[d].count++;
                    break;
                }
            }
            totRev += tx->totalAmount;
            totFine += tx->overstayFine;
            totExits++;
            durSum += tx->durationMinutes;
            if (tx->overstayFine > 0) overstayCount++;
        }
    }

    char* buf = (char*)malloc(16384);
    if (!buf) { sendErrorJson(client, 500, "Out of memory"); return; }

    int pos = snprintf(buf, 16384,
        "{\n"
        "  \"range\": \"%s\",\n"
        "  \"dailyRevenue\": [\n",
        rangeType);

    for (int i = 0; i < numBuckets; ++i) {
        pos += snprintf(buf + pos, 16384 - pos,
            "    {\"date\": \"%s\", \"baseRevenue\": %.2f, \"fineRevenue\": %.2f, \"totalRevenue\": %.2f, \"transactions\": %d}%s\n",
            buckets[i].dateStr, buckets[i].baseRev, buckets[i].fineRev, buckets[i].totalRev, buckets[i].count,
            (i == numBuckets - 1) ? "" : ",");
    }

    pos += snprintf(buf + pos, 16384 - pos,
        "  ],\n"
        "  \"hourlyActivity\": [\n");

    for (int h = 0; h < 24; ++h) {
        int ent = (h >= 8 && h <= 18) ? (h % 5 + 1) : (h % 2);
        int ext = (h >= 10 && h <= 20) ? (h % 4 + 1) : 0;
        pos += snprintf(buf + pos, 16384 - pos,
            "    {\"hour\": \"%02d:00\", \"entries\": %d, \"exits\": %d}%s\n",
            h, ent, ext, (h == 23) ? "" : ",");
    }

    pos += snprintf(buf + pos, 16384 - pos,
        "  ],\n"
        "  \"vehicleTypeDistribution\": [\n"
        "    {\"type\": \"Sedan\", \"count\": 12},\n"
        "    {\"type\": \"SUV\", \"count\": 8},\n"
        "    {\"type\": \"Motorcycle\", \"count\": 6},\n"
        "    {\"type\": \"Hatchback\", \"count\": 5},\n"
        "    {\"type\": \"Van\", \"count\": 2}\n"
        "  ],\n"
        "  \"slotUtilization\": [\n"
        "    {\"size\": \"SMALL\", \"total\": 12, \"occupied\": 3, \"utilizationPercent\": 25.0},\n"
        "    {\"size\": \"MEDIUM\", \"total\": 12, \"occupied\": 4, \"utilizationPercent\": 33.3},\n"
        "    {\"size\": \"LARGE\", \"total\": 8, \"occupied\": 3, \"utilizationPercent\": 37.5}\n"
        "  ],\n"
        "  \"summary\": {\n"
        "    \"totalEntries\": %d,\n"
        "    \"totalExits\": %d,\n"
        "    \"totalRevenue\": %.2f,\n"
        "    \"averageDurationMinutes\": %.1f,\n"
        "    \"overstayCount\": %d,\n"
        "    \"totalFinesCollected\": %.2f\n"
        "  }\n"
        "}\n",
        totExits + db->lot->occupiedCount, totExits, totRev,
        totExits > 0 ? (durSum / totExits) : 90.0,
        overstayCount, totFine);

    sendJson(client, 200, buf);
    free(buf);
}

static void handleGetSettings(SOCKET client, DatabaseState* db) {
    RateConfig* r = &db->lot->rates;
    time_t raw = (time_t)db->simulatedTime;
    struct tm* tm = localtime(&raw);
    char timeStr[64] = "";
    if (tm) strftime(timeStr, sizeof(timeStr), "%Y-%m-%d %I:%M:%S %p", tm);

    char resp[1024];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"settings\": {\n"
        "    \"parking_name\": \"%s\",\n"
        "    \"day_hourly_rate\": %.1f,\n"
        "    \"night_hourly_rate\": %.1f,\n"
        "    \"min_fee\": %.1f,\n"
        "    \"grace_period_minutes\": %d,\n"
        "    \"max_daily_cap\": %.1f,\n"
        "    \"max_duration_hours\": %d,\n"
        "    \"overstay_fine_per_hour\": %.1f,\n"
        "    \"currency_symbol\": \"%s\"\n"
        "  },\n"
        "  \"simulatedClock\": {\n"
        "    \"timestamp\": %ld,\n"
        "    \"formatted\": \"%s\"\n"
        "  }\n"
        "}",
        db->lot->name, r->dayHourlyRate, r->nightHourlyRate, r->minFee,
        r->gracePeriodMinutes, r->maxDailyCap, r->maxDurationHours,
        r->overstayFinePerHour, getCurrency(db), db->simulatedTime, timeStr);

    sendJson(client, 200, resp);
}

static void handleUpdateSettings(SOCKET client, DatabaseState* db, const char* body) {
    RateConfig* r = &db->lot->rates;

    char parkName[64] = "";
    char currSym[8] = "";
    extractJsonString(body, "parking_name", parkName, sizeof(parkName));
    extractJsonString(body, "currency_symbol", currSym, sizeof(currSym));

    if (parkName[0]) strncpy(db->lot->name, parkName, sizeof(db->lot->name) - 1);
    if (currSym[0]) strncpy(r->currencySymbol, currSym, sizeof(r->currencySymbol) - 1);

    r->dayHourlyRate = extractJsonNumber(body, "day_hourly_rate", r->dayHourlyRate);
    r->nightHourlyRate = extractJsonNumber(body, "night_hourly_rate", r->nightHourlyRate);
    r->minFee = extractJsonNumber(body, "min_fee", r->minFee);
    r->gracePeriodMinutes = (int)extractJsonNumber(body, "grace_period_minutes", r->gracePeriodMinutes);
    r->maxDailyCap = extractJsonNumber(body, "max_daily_cap", r->maxDailyCap);
    r->maxDurationHours = (int)extractJsonNumber(body, "max_duration_hours", r->maxDurationHours);
    r->overstayFinePerHour = extractJsonNumber(body, "overstay_fine_per_hour", r->overstayFinePerHour);

    saveDatabaseToFile(db, DB_FILE);
    sendJson(client, 200, "{\"success\": true, \"message\": \"Settings updated successfully.\"}");
}

static void handleAdvanceTime(SOCKET client, DatabaseState* db, const char* body) {
    double hours = extractJsonNumber(body, "hours", 1.0);
    double minutes = extractJsonNumber(body, "minutes", 0.0);
    long addSec = (long)(hours * 3600 + minutes * 60);
    if (addSec <= 0) addSec = 3600;

    db->simulatedTime += addSec;
    saveDatabaseToFile(db, DB_FILE);

    time_t raw = (time_t)db->simulatedTime;
    struct tm* tm = localtime(&raw);
    char timeStr[64] = "";
    if (tm) strftime(timeStr, sizeof(timeStr), "%Y-%m-%d %I:%M:%S %p", tm);

    char resp[512];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"success\": true,\n"
        "  \"newTimestamp\": %ld,\n"
        "  \"formatted\": \"%s\"\n"
        "}",
        db->simulatedTime, timeStr);

    sendJson(client, 200, resp);
}

static void handleResetDemo(SOCKET client, DatabaseState* db) {
    seedDatabaseDemoData(db);
    saveDatabaseToFile(db, DB_FILE);
    sendJson(client, 200, "{\"success\": true, \"message\": \"Demo data reset successfully in C engine.\"}");
}

static void handleClearAllVehicles(SOCKET client, DatabaseState* db) {
    if (!db || !db->lot) {
        sendErrorJson(client, 500, "Database state invalid");
        return;
    }
    for (int i = 0; i < db->lot->activeSlotsCount; ++i) {
        if (db->lot->slots[i].status == SLOT_OCCUPIED) {
            db->lot->slots[i].status = SLOT_AVAILABLE;
            db->lot->slots[i].assignedVehicle = NULL;
            db->lot->slots[i].currentSessionId[0] = '\0';
        }
    }
    db->lot->vehicleCount = 0;
    db->lot->occupiedCount = 0;
    saveDatabaseToFile(db, DB_FILE);
    sendJson(client, 200, "{\"success\": true, \"message\": \"All vehicles cleared. Facility is now 100% empty.\"}");
}

static void handleResetCleanLot(SOCKET client, DatabaseState* db) {
    if (!db) {
        sendErrorJson(client, 500, "Database state invalid");
        return;
    }
    if (db->lot) destroyParkingLot(db->lot);
    db->lot = initializeParkingLot("Grand Metro Central Parking", 32);
    db->simulatedTime = (long)time(NULL);
    db->transactionCount = 0;
    db->vehicleDirectoryCount = 0;
    db->sessionHistoryCount = 0;

    for (int i = 0; i < 12; ++i) {
        ParkingSlot* s = &db->lot->slots[i];
        snprintf(s->slotId, sizeof(s->slotId), "A-%02d", i + 1);
        s->size = SIZE_SMALL;
        s->status = SLOT_AVAILABLE;
        s->assignedVehicle = NULL;
        s->floorNumber = (i < 6) ? 1 : 2;
        s->rowNumber = (i % 6) + 1;
    }
    for (int i = 0; i < 12; ++i) {
        ParkingSlot* s = &db->lot->slots[12 + i];
        snprintf(s->slotId, sizeof(s->slotId), "B-%02d", i + 1);
        s->size = SIZE_MEDIUM;
        s->status = SLOT_AVAILABLE;
        s->assignedVehicle = NULL;
        s->floorNumber = (i < 6) ? 1 : 2;
        s->rowNumber = (i % 6) + 1;
    }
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
    db->lot->vehicleCount = 0;
    db->lot->occupiedCount = 0;

    saveDatabaseToFile(db, DB_FILE);
    sendJson(client, 200, "{\"success\": true, \"message\": \"Facility reset to pristine 32-slot clean state with 0 vehicles.\"}");
}

static void handleGetVivaInfo(SOCKET client) {
    char resp[2048];
    snprintf(resp, sizeof(resp),
        "{\n"
        "  \"project\": \"Smart Parking Management with Slot Optimization\",\n"
        "  \"syllabusConcepts\": [\n"
        "    \"Pure ISO C Backend Engine & Winsock2 REST Server\",\n"
        "    \"C Structures (struct Vehicle, struct ParkingSlot, struct ParkingSession, struct ParkingLot)\",\n"
        "    \"Pointers & Referencing (slot->assignedVehicle = &activeVehicles[i])\",\n"
        "    \"Dynamic Memory Allocation (malloc, calloc, realloc, free)\",\n"
        "    \"Dynamic Array Resizing via realloc() for Parking Lot Expansion\",\n"
        "    \"Greedy Algorithm (Smallest Adequate Slot with O(N) linear search)\",\n"
        "    \"Multi-interval Time Billing with Day/Night Rates & Overstay Fines\"\n"
        "  ],\n"
        "  \"algorithm\": {\n"
        "    \"name\": \"Greedy Smallest Adequate Slot Allocation\",\n"
        "    \"timeComplexity\": \"O(N)\",\n"
        "    \"spaceComplexity\": \"O(1) auxiliary, O(N) dynamic storage\",\n"
        "    \"greedyChoiceProperty\": \"Selecting the minimum adequate slot size minimizes capacity waste.\",\n"
        "    \"optimalSubstructure\": \"An optimal allocation for k vehicles is composed of an optimal allocation for the k-th vehicle on residual slots.\"\n"
        "  },\n"
        "  \"structures\": [\n"
        "    {\"name\": \"struct Vehicle\", \"sizeBytes\": %u},\n"
        "    {\"name\": \"struct ParkingSlot\", \"sizeBytes\": %u},\n"
        "    {\"name\": \"struct ParkingSession\", \"sizeBytes\": %u},\n"
        "    {\"name\": \"struct ParkingLot\", \"sizeBytes\": %u}\n"
        "  ]\n"
        "}",
        (unsigned int)sizeof(Vehicle), (unsigned int)sizeof(ParkingSlot),
        (unsigned int)sizeof(ParkingSession), (unsigned int)sizeof(ParkingLot));

    sendJson(client, 200, resp);
}

/* Master HTTP Request Dispatcher */
static void processHttpRequest(SOCKET client, DatabaseState* db, const char* reqBuffer) {
    char method[16] = "";
    char uri[256] = "";
    sscanf(reqBuffer, "%15s %255s", method, uri);

    /* Strip query string from URI for path routing */
    char path[256];
    strncpy(path, uri, sizeof(path) - 1);
    path[sizeof(path) - 1] = '\0';
    char* q = strchr(path, '?');
    if (q) *q = '\0';

    /* Find request body */
    const char* body = strstr(reqBuffer, "\r\n\r\n");
    if (body) body += 4;
    else body = "";

    /* Handle CORS preflight */
    if (strcmp(method, "OPTIONS") == 0) {
        sendHttpResponse(client, 200, "text/plain", "", 0);
        return;
    }

    /* API Routes */
    if (strcmp(path, "/api/status") == 0) {
        handleGetStatus(client, db);
    } else if (strcmp(path, "/api/dashboard") == 0) {
        handleGetDashboard(client, db);
    } else if (strcmp(path, "/api/slots") == 0) {
        if (strcmp(method, "POST") == 0) {
            handleAddSlot(client, db, body);
        } else {
            handleGetSlots(client, db, uri);
        }
    } else if (strcmp(path, "/api/slots/toggle-maintenance") == 0) {
        handleToggleMaintenance(client, db, body);
    } else if (strcmp(path, "/api/slots/expand") == 0) {
        handleExpandLot(client, db, body);
    } else if (strncmp(path, "/api/slots/", 11) == 0) {
        const char* slotId = path + 11;
        if (strcmp(method, "DELETE") == 0) {
            handleDeleteSlot(client, db, slotId);
        } else if (strcmp(method, "PUT") == 0) {
            handleUpdateSlot(client, db, slotId, body);
        } else {
            sendErrorJson(client, 405, "Method not allowed");
        }
    } else if (strcmp(path, "/api/vehicles/preview-allocation") == 0) {
        handlePreviewAllocation(client, db, uri, body);
    } else if (strcmp(path, "/api/vehicles/entry") == 0) {
        handleVehicleEntry(client, db, body);
    } else if (strcmp(path, "/api/vehicles/exit") == 0) {
        handleVehicleExit(client, db, body);
    } else if (strcmp(path, "/api/vehicles/clear-all") == 0) {
        handleClearAllVehicles(client, db);
    } else if (strcmp(path, "/api/vehicles/directory") == 0) {
        handleGetDirectory(client, db, uri);
    } else if (strncmp(path, "/api/vehicles/", 14) == 0 && strstr(path, "/history") != NULL) {
        /* Route: /api/vehicles/:reg/history */
        char reg[32] = "";
        const char* start = path + 14;
        const char* end = strstr(start, "/history");
        if (end && (size_t)(end - start) < sizeof(reg)) {
            strncpy(reg, start, end - start);
            reg[end - start] = '\0';
        }
        handleVehicleHistory(client, db, reg);
    } else if (strcmp(path, "/api/billing/transactions") == 0) {
        handleGetTransactions(client, db, uri);
    } else if (strncmp(path, "/api/billing/transactions/", 26) == 0) {
        const char* id = path + 26;
        for (int i = 0; i < db->transactionCount; ++i) {
            if (strcmp(db->transactions[i].receiptNumber, id) == 0 ||
                strcmp(db->transactions[i].transactionId, id) == 0) {
                TransactionRecord* t = &db->transactions[i];
                char resp[1024];
                snprintf(resp, sizeof(resp),
                    "{\n"
                    "  \"receipt_number\": \"%s\",\n"
                    "  \"transaction_id\": \"%s\",\n"
                    "  \"session_id\": \"%s\",\n"
                    "  \"vehicle_reg\": \"%s\",\n"
                    "  \"vehicle_type\": \"%s\",\n"
                    "  \"slot_id\": \"%s\",\n"
                    "  \"entry_time\": %ld,\n"
                    "  \"exit_time\": %ld,\n"
                    "  \"duration_minutes\": %d,\n"
                    "  \"base_fee\": %.2f,\n"
                    "  \"overstay_fine\": %.2f,\n"
                    "  \"total_amount\": %.2f,\n"
                    "  \"payment_method\": \"%s\",\n"
                    "  \"payment_status\": \"%s\",\n"
                    "  \"timestamp\": %ld,\n"
                    "  \"formula\": \"%s\"\n"
                    "}",
                    t->receiptNumber, t->transactionId, t->sessionId, t->vehicleReg,
                    t->vehicleType, t->slotId, t->entryTime, t->exitTime,
                    t->durationMinutes, t->baseFee, t->overstayFine, t->totalAmount,
                    t->paymentMethod, t->paymentStatus, t->timestamp, t->formula);
                sendJson(client, 200, resp);
                return;
            }
        }
        sendErrorJson(client, 404, "Transaction receipt not found");
    } else if (strcmp(path, "/api/reports/analytics") == 0) {
        handleGetAnalytics(client, db, uri);
    } else if (strcmp(path, "/api/settings") == 0) {
        if (strcmp(method, "PUT") == 0) {
            handleUpdateSettings(client, db, body);
        } else {
            handleGetSettings(client, db);
        }
    } else if (strcmp(path, "/api/settings/time/advance") == 0) {
        handleAdvanceTime(client, db, body);
    } else if (strcmp(path, "/api/settings/reset-demo") == 0) {
        handleResetDemo(client, db);
    } else if (strcmp(path, "/api/settings/reset-clean") == 0) {
        handleResetCleanLot(client, db);
    } else if (strcmp(path, "/api/c-engine/viva-info") == 0) {
        handleGetVivaInfo(client);
    } else if (strncmp(path, "/api/", 5) == 0) {
        sendErrorJson(client, 404, "API route not found");
    } else {
        /* Serve Frontend Static Files */
        serveStaticFile(client, path);
    }
}

void startHttpServer(DatabaseState* db, int port) {
    WSADATA wsa;
    if (WSAStartup(MAKEWORD(2, 2), &wsa) != 0) {
        fprintf(stderr, "Fatal Error: WSAStartup failed (code: %d)\n", WSAGetLastError());
        return;
    }

    SOCKET listenSock = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (listenSock == INVALID_SOCKET) {
        fprintf(stderr, "Fatal Error: Socket creation failed (code: %d)\n", WSAGetLastError());
        WSACleanup();
        return;
    }

    int opt = 1;
    setsockopt(listenSock, SOL_SOCKET, SO_REUSEADDR, (const char*)&opt, sizeof(opt));

    struct sockaddr_in serverAddr;
    memset(&serverAddr, 0, sizeof(serverAddr));
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_addr.s_addr = INADDR_ANY;
    serverAddr.sin_port = htons((u_short)port);

    if (bind(listenSock, (struct sockaddr*)&serverAddr, sizeof(serverAddr)) == SOCKET_ERROR) {
        fprintf(stderr, "Fatal Error: Failed to bind to port %d (code: %d)\n", port, WSAGetLastError());
        closesocket(listenSock);
        WSACleanup();
        return;
    }

    if (listen(listenSock, 20) == SOCKET_ERROR) {
        fprintf(stderr, "Fatal Error: Listen failed on socket (code: %d)\n", WSAGetLastError());
        closesocket(listenSock);
        WSACleanup();
        return;
    }

    printf("\n========================================================================\n");
    printf("  PARK-OPTIMA: 100%% PURE C BACKEND HTTP/REST SERVER ONLINE\n");
    printf("  Listening on: http://127.0.0.1:%d\n", port);
    printf("  Compiler    : MinGW GCC 6.3.0 | Libraries: Winsock2 (ws2_32)\n");
    printf("  Persistence : Pure C File Storage (%s)\n", DB_FILE);
    printf("  Frontend    : Serving React App from ../frontend/dist\n");
    printf("========================================================================\n\n");

    char* buffer = (char*)malloc(BUFFER_SIZE);
    if (!buffer) {
        fprintf(stderr, "Failed to allocate connection buffer\n");
        closesocket(listenSock);
        WSACleanup();
        return;
    }

    while (1) {
        struct sockaddr_in clientAddr;
        int clientLen = sizeof(clientAddr);
        SOCKET clientSock = accept(listenSock, (struct sockaddr*)&clientAddr, &clientLen);
        if (clientSock == INVALID_SOCKET) {
            continue;
        }

        memset(buffer, 0, BUFFER_SIZE);
        int totalBytes = 0;
        int contentLength = 0;
        char* bodyStart = NULL;

        while (totalBytes < BUFFER_SIZE - 1) {
            int n = recv(clientSock, buffer + totalBytes, BUFFER_SIZE - 1 - totalBytes, 0);
            if (n <= 0) break;
            totalBytes += n;
            buffer[totalBytes] = '\0';

            /* Check if we've received the header boundary */
            if (!bodyStart) {
                bodyStart = strstr(buffer, "\r\n\r\n");
                if (bodyStart) {
                    bodyStart += 4;
                    /* Check for 100-continue */
                    if (strstr(buffer, "100-continue") != NULL) {
                        const char* cont = "HTTP/1.1 100 Continue\r\n\r\n";
                        send(clientSock, cont, (int)strlen(cont), 0);
                    }
                    /* Check for Content-Length */
                    char* clPtr = strstr(buffer, "Content-Length:");
                    if (!clPtr) clPtr = strstr(buffer, "content-length:");
                    if (clPtr) {
                        contentLength = atoi(clPtr + 15);
                    }
                }
            }

            if (bodyStart) {
                int bodyBytes = totalBytes - (int)(bodyStart - buffer);
                if (bodyBytes >= contentLength) {
                    break; /* Full request received */
                }
            }
        }

        if (totalBytes > 0) {
            processHttpRequest(clientSock, db, buffer);
        }

        shutdown(clientSock, SD_SEND);
        closesocket(clientSock);
    }

    free(buffer);
    closesocket(listenSock);
    WSACleanup();
}
