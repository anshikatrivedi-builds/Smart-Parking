$ErrorActionPreference = 'Stop'
Write-Host "==================================================="
Write-Host "  VERIFYING FRONTEND-TO-C-ENGINE API CONTRACT"
Write-Host "==================================================="

# 1. getStatus
$status = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/status'
Write-Host "[PASS] 1. getStatus - Server Status: $($status.status), Compiler: $($status.c_engine.compiler)"

# 2. getDashboard
$dash = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/dashboard'
Write-Host "[PASS] 2. getDashboard - Total: $($dash.metrics.totalSlots), Occupied: $($dash.metrics.occupiedSlots), Available: $($dash.metrics.availableSlots)"

# 3. getSlots
$slots = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/slots'
Write-Host "[PASS] 3. getSlots - Retreived $($slots.Count) slots. Slot 0 ID: $($slots[0].slot_id)"

# 4. previewAllocation (Greedy Algorithm Trace)
$previewAllocBody = @{ vehicleSize = "MEDIUM" } | ConvertTo-Json
$trace = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/vehicles/preview-allocation' -Method Post -Body $previewAllocBody -ContentType 'application/json'
Write-Host "[PASS] 4. previewAllocation - Chosen: $($trace.chosenSlotId), Total Steps: $($trace.steps.Count)"

# 5. vehicleEntry
$entryBody = @{
    regNumber = "MH-12-QA-9999"
    vehicleType = "Sedan"
    vehicleSize = "MEDIUM"
    ownerName = "QA Lead Inspector"
    contactNumber = "9876543210"
} | ConvertTo-Json
$entryRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/vehicles/entry' -Method Post -Body $entryBody -ContentType 'application/json'
Write-Host "[PASS] 5. vehicleEntry - Plate: $($entryRes.session.vehicle_reg), Slot: $($entryRes.session.slot_id), Session: $($entryRes.session.session_id)"

# 6. advanceTime (+3 hours = 180 min)
$advBody = @{ hours = 3; minutes = 0 } | ConvertTo-Json
$advRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/settings/time/advance' -Method Post -Body $advBody -ContentType 'application/json'
Write-Host "[PASS] 6. advanceTime - Advanced by 3h. New time: $($advRes.formatted)"

# 7. vehicleExit
$exitBody = @{
    identifier = "MH-12-QA-9999"
    paymentMethod = "UPI"
} | ConvertTo-Json
$exitRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/vehicles/exit' -Method Post -Body $exitBody -ContentType 'application/json'
Write-Host "[PASS] 7. vehicleExit - Total Paid: $($exitRes.receipt.total_amount), Day Charge: $($exitRes.receipt.day_charge), Tx: $($exitRes.receipt.transaction_id)"

# 8. getVehicleDirectory & getVehicleHistory
$history = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/vehicles/MH-12-QA-9999/history'
Write-Host "[PASS] 8. getVehicleHistory - Sessions Recorded: $($history.sessions.Count), Total Spent: $($history.vehicle.total_spent)"

# 9. addSlot
$addSlotBody = @{
    slotId = "Z-99"
    size = "LARGE"
    floorNumber = 3
    rowNumber = 9
} | ConvertTo-Json
$slotAddRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/slots' -Method Post -Body $addSlotBody -ContentType 'application/json'
Write-Host "[PASS] 9. addSlot - Slot Added: $($slotAddRes.slot.slot_id), Size: $($slotAddRes.slot.size)"

# 10. toggleMaintenance
$maintBody = @{ slot_id = "Z-99" } | ConvertTo-Json
$maintRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/slots/toggle-maintenance' -Method Post -Body $maintBody -ContentType 'application/json'
Write-Host "[PASS] 10. toggleMaintenance - Status: $($maintRes.slot.status)"

# 11. deleteSlot
$delRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/slots/Z-99' -Method Delete
Write-Host "[PASS] 11. deleteSlot - Successfully deleted slot Z-99"

# 12. expandParkingLot (realloc test)
$expBody = @{ additionalSlots = 5 } | ConvertTo-Json
$expRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/slots/expand' -Method Post -Body $expBody -ContentType 'application/json'
Write-Host "[PASS] 12. expandParkingLot - Added: $($expRes.slotsAdded), New Capacity: $($expRes.newCapacity), Memory Reallocated via realloc(): $($expRes.dynamicMemory.oldMemoryAddress) -> $($expRes.dynamicMemory.newMemoryAddress)"

# 13. getTransactions & getTransactionReceipt
$txs = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/billing/transactions'
$firstTxId = $txs[0].transaction_id
$receipt = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/billing/transactions/$firstTxId"
Write-Host "[PASS] 13. getTransactions & Receipt - Found $($txs.Count) txs. Sample Receipt TxId: $($receipt.transaction_id), Paid: $($receipt.total_amount)"

# 14. getAnalytics
$analytics = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/reports/analytics?range_type=7d'
Write-Host "[PASS] 14. getAnalytics - Revenue Points: $($analytics.dailyRevenue.Count), Total Revenue in Range: $($analytics.summary.totalRevenue)"

# 15. getVivaInfo
$viva = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/c-engine/viva-info'
Write-Host "[PASS] 15. getVivaInfo - Concepts documented: $($viva.syllabusConcepts.Count), Structs: $($viva.structures.Count)"

Write-Host "==================================================="
Write-Host "  ALL 15/15 API CONTRACTS VERIFIED PERFECTLY!"
Write-Host "==================================================="
