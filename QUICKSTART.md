# Quick Reference Guide

## Start the System
```bash
docker-compose up --build
```

## API Endpoints

### 1. POST /v1/telemetry/meter
Ingest smart meter readings (AC power from grid)

**Request:**
```json
{
  "meterId": "METER_001",
  "kwhConsumedAc": 50.5,
  "voltage": 240.0,
  "timestamp": "2024-01-15T10:00:00Z"
}
```

**Response:** `202 Accepted`

---

### 2. POST /v1/telemetry/vehicle
Ingest EV telemetry (DC power to battery)

**Request:**
```json
{
  "vehicleId": "EV_001",
  "soc": 85.0,
  "kwhDeliveredDc": 45.5,
  "batteryTemp": 30.0,
  "timestamp": "2024-01-15T10:00:00Z"
}
```

**Response:** `202 Accepted`

---

### 3. GET /v1/analytics/performance/:vehicleId
Get 24-hour performance summary

**Response:**
```json
{
  "vehicleId": "EV_001",
  "period": "24h",
  "totalEnergyConsumedAc": "120.450",
  "totalEnergyDeliveredDc": "108.405",
  "efficiencyRatio": "90.00%",
  "avgBatteryTemp": "31.25",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Architecture at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│                    INGESTION LAYER                          │
│  POST /v1/telemetry/meter    POST /v1/telemetry/vehicle    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │  Validation (DTO)     │
         │  - class-validator    │
         └───────────┬───────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │   DUAL-PATH WRITE     │
         │   Promise.all([       │
         │     INSERT (history), │
         │     UPSERT (current)  │
         │   ])                  │
         └───────────┬───────────┘
                     │
        ┌────────────┴────────────┐
        ▼                         ▼
┌───────────────┐         ┌──────────────┐
│  HOT STORAGE  │         │ COLD STORAGE │
│  (Current)    │         │ (History)    │
├───────────────┤         ├──────────────┤
│ 10K rows max  │         │ 14.4M/day    │
│ UPSERT        │         │ INSERT-only  │
│ O(1) lookup   │         │ Time-indexed │
└───────────────┘         └──────┬───────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │   ANALYTICS LAYER      │
                    │ GET /v1/analytics/...  │
                    │ - Indexed time-range   │
                    │ - Aggregations (SUM)   │
                    └────────────────────────┘
```

## Database Tables

### HOT (Current State)
- `meter_current_state` - Latest meter reading per device
- `vehicle_current_state` - Latest vehicle status per device

### COLD (Historical)
- `meter_telemetry_history` - All meter readings (append-only)
- `vehicle_telemetry_history` - All vehicle readings (append-only)

## Key Design Decisions

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| **Hot Storage** | UPSERT | O(1) current state lookup |
| **Cold Storage** | INSERT | Append-only audit trail |
| **Indexes** | (id, timestamp) | Time-range query optimization |
| **Writes** | Parallel | Hot + Cold paths concurrent |
| **Analytics** | Index scan | Avoids full table scan |

## Scale Metrics

- **Devices**: 10,000+
- **Frequency**: 60-second heartbeats
- **Daily Records**: 14.4 million
- **Yearly Records**: 5.3 billion
- **Query Performance**: <100ms for 24h analytics

## Testing Commands

```bash
# Windows
test-api.bat

# Linux/Mac
chmod +x test-api.sh
./test-api.sh

# Manual
curl -X POST http://localhost:3000/v1/telemetry/meter \
  -H "Content-Type: application/json" \
  -d '{"meterId":"M1","kwhConsumedAc":50,"voltage":240,"timestamp":"2024-01-15T10:00:00Z"}'
```

## Troubleshooting

**Port conflict?**
- Edit `.env`: Change `PORT=3000` to `PORT=3001`

**Database not ready?**
- Wait 10 seconds after `docker-compose up`
- Check: `docker-compose logs postgres`

**App crashes?**
- View logs: `docker-compose logs app`
- Rebuild: `docker-compose up --build --force-recreate`

## Next Steps

1. ✅ Start system: `docker-compose up --build`
2. ✅ Test ingestion: Run `test-api.bat`
3. ✅ Query analytics: `curl http://localhost:3000/v1/analytics/performance/EV_001`
4. ✅ Check database: `docker-compose exec postgres psql -U postgres -d energy_ingestion`
5. ✅ Review logs: `docker-compose logs -f app`
