# High-Scale Energy Ingestion Engine

A production-ready NestJS backend system designed to handle 14.4 million telemetry records daily from 10,000+ Smart Meters and EV Fleets.

## Architecture Overview

### Data Flow Strategy

The system implements a **dual-path persistence architecture** optimizing for both real-time access and historical analytics:

```
Telemetry Input → Polymorphic Validation → Dual Write
                                              ├─→ HOT Path (UPSERT)
                                              └─→ COLD Path (INSERT)
```

### Hot vs Cold Storage

#### HOT Storage (Current State Tables)
- **Purpose**: Instant access to latest device status
- **Strategy**: UPSERT operations using `ON CONFLICT` clause
- **Tables**: 
  - `meter_current_state` - Latest meter readings
  - `vehicle_current_state` - Current SoC and battery status
- **Access Pattern**: O(1) lookup by primary key (meterId/vehicleId)
- **Use Case**: Dashboard queries, real-time monitoring

#### COLD Storage (Historical Tables)
- **Purpose**: Append-only audit trail for analytics
- **Strategy**: INSERT-only operations (no updates/deletes)
- **Tables**:
  - `meter_telemetry_history` - All meter readings over time
  - `vehicle_telemetry_history` - Complete vehicle telemetry history
- **Optimization**: Composite indexes on (device_id, timestamp DESC)
- **Use Case**: 24-hour performance reports, trend analysis

### Why This Approach?

**Problem**: With 10,000 devices × 1,440 readings/day = 14.4M records daily, querying "current battery %" from historical tables requires scanning millions of rows.

**Solution**: 
- Hot tables maintain only the latest state (10K rows max)
- Cold tables store complete history with time-range indexes
- Analytics queries use indexed time-range scans, not full table scans

### Database Schema

```sql
-- HOT: O(1) lookups for current state
meter_current_state (meter_id PK, kwh_consumed_ac, voltage, last_updated)
vehicle_current_state (vehicle_id PK, soc, kwh_delivered_dc, battery_temp, last_updated)

-- COLD: Time-series optimized for analytics
meter_telemetry_history (id, meter_id, kwh_consumed_ac, voltage, timestamp)
  INDEX: (meter_id, timestamp DESC)
  
vehicle_telemetry_history (id, vehicle_id, soc, kwh_delivered_dc, battery_temp, timestamp)
  INDEX: (vehicle_id, timestamp DESC)
```

### Performance Characteristics

| Operation | Hot Path | Cold Path |
|-----------|----------|-----------|
| Write | UPSERT (10K rows) | INSERT (14.4M/day) |
| Read Current State | O(1) PK lookup | O(n) full scan ❌ |
| Read 24h Analytics | N/A | O(log n) index scan ✅ |
| Storage Growth | Constant (10K) | Linear (5.3B/year) |

### Data Correlation Logic

The system correlates meter (AC) and vehicle (DC) data to calculate efficiency:

```
Efficiency Ratio = (Total DC Delivered / Total AC Consumed) × 100%
```

- **Normal Range**: 85-95% (accounting for conversion losses)
- **Alert Threshold**: <85% indicates hardware fault or energy leakage

## API Endpoints

### 1. Meter Telemetry Ingestion
```http
POST /v1/telemetry/meter
Content-Type: application/json

{
  "meterId": "METER_001",
  "kwhConsumedAc": 45.234,
  "voltage": 240.5,
  "timestamp": "2024-01-15T10:30:00Z"
}

Response: 202 Accepted
{
  "status": "accepted"
}
```

### 2. Vehicle Telemetry Ingestion
```http
POST /v1/telemetry/vehicle
Content-Type: application/json

{
  "vehicleId": "EV_001",
  "soc": 78.5,
  "kwhDeliveredDc": 42.1,
  "batteryTemp": 32.4,
  "timestamp": "2024-01-15T10:30:00Z"
}

Response: 202 Accepted
{
  "status": "accepted"
}
```

### 3. 24-Hour Performance Analytics
```http
GET /v1/analytics/performance/EV_001

Response: 200 OK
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

## Technology Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL 15
- **ORM**: TypeORM
- **Validation**: class-validator
- **Containerization**: Docker + Docker Compose

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)

### Running with Docker

```bash
# Clone the repository
git clone <repository-url>
cd energy-ingestion-engine

# Start the entire stack
docker-compose up --build

# The API will be available at http://localhost:3000
# PostgreSQL will be available at localhost:5432
```

### Local Development

```bash
# Install dependencies
npm install

# Start PostgreSQL (via Docker)
docker-compose up postgres

# Run the application
npm run start:dev
```

## Testing the System

### Sample Data Ingestion

```bash
# Ingest meter data
curl -X POST http://localhost:3000/v1/telemetry/meter \
  -H "Content-Type: application/json" \
  -d '{
    "meterId": "METER_001",
    "kwhConsumedAc": 50.5,
    "voltage": 240.0,
    "timestamp": "2024-01-15T10:00:00Z"
  }'

# Ingest vehicle data
curl -X POST http://localhost:3000/v1/telemetry/vehicle \
  -H "Content-Type: application/json" \
  -d '{
    "vehicleId": "EV_001",
    "soc": 85.0,
    "kwhDeliveredDc": 45.5,
    "batteryTemp": 30.0,
    "timestamp": "2024-01-15T10:00:00Z"
  }'

# Query analytics
curl http://localhost:3000/v1/analytics/performance/EV_001
```

## Handling 14.4M Records Daily

### Write Optimization
- **Parallel Writes**: Hot and cold paths execute concurrently via `Promise.all()`
- **Batch Capability**: Architecture supports batch inserts (extend with array DTOs)
- **Connection Pooling**: TypeORM manages PostgreSQL connection pool

### Read Optimization
- **Indexed Queries**: All analytics queries use composite indexes
- **Query Plan**: `WHERE vehicle_id = ? AND timestamp >= ? AND timestamp <= ?` uses index scan
- **Aggregation**: Database-level SUM/AVG operations (no application-level iteration)

### Scalability Considerations
- **Partitioning**: Historical tables can be partitioned by timestamp (monthly/yearly)
- **Archival**: Cold data older than 1 year can be moved to cheaper storage
- **Caching**: Redis layer can cache hot state for sub-millisecond reads
- **Horizontal Scaling**: Stateless API allows multiple instances behind load balancer

## Project Structure

```
src/
├── database/
│   ├── entities/           # TypeORM entities
│   │   ├── meter-current-state.entity.ts
│   │   ├── vehicle-current-state.entity.ts
│   │   ├── meter-telemetry-history.entity.ts
│   │   └── vehicle-telemetry-history.entity.ts
│   └── data-source.ts      # Database configuration
├── modules/
│   ├── telemetry/          # Ingestion layer
│   │   ├── dto/
│   │   ├── telemetry.controller.ts
│   │   ├── telemetry.service.ts
│   │   └── telemetry.module.ts
│   └── analytics/          # Analytics layer
│       ├── analytics.controller.ts
│       ├── analytics.service.ts
│       └── analytics.module.ts
├── app.module.ts           # Root module
└── main.ts                 # Application entry point
```

## Design Decisions

### 1. Why UPSERT for Hot Tables?
- Ensures dashboard always shows latest state without scanning history
- Prevents duplicate key errors on concurrent writes
- Atomic operation guarantees consistency

### 2. Why INSERT-only for Cold Tables?
- Append-only design enables time-series optimizations
- Immutable audit trail for compliance
- Simplifies backup and replication strategies

### 3. Why Separate Tables Instead of Flags?
- Physical separation improves query performance
- Different indexing strategies per use case
- Easier to implement partitioning/archival policies

### 4. Why Composite Indexes on (id, timestamp)?
- Enables index-only scans for time-range queries
- Avoids heap lookups for aggregations
- Supports both single-device and fleet-wide analytics

## Future Enhancements

- **Message Queue**: Kafka/RabbitMQ for decoupled ingestion
- **Time-Series DB**: TimescaleDB extension for hypertables
- **Real-time Alerts**: WebSocket notifications for efficiency drops
- **Batch Ingestion**: Bulk insert endpoints for backfill scenarios
- **Data Retention**: Automated archival policies

## License

MIT

## Author

Backend Developer Assignment - Zynetic
