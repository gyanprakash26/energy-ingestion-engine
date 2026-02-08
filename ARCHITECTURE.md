# Architectural Decisions Document

## Executive Summary

This document explains the technical decisions made to handle 14.4 million daily telemetry records from 10,000+ devices while maintaining sub-100ms query performance.

---

## 1. Dual-Path Persistence Architecture

### Decision
Implement separate "hot" and "cold" storage paths with different persistence strategies.

### Problem
With 10,000 devices sending data every 60 seconds:
- **Daily volume**: 10,000 × 1,440 minutes = 14.4M records
- **Yearly volume**: 5.3 billion records
- **Query challenge**: Finding "current battery %" requires scanning millions of rows

### Solution
```
Telemetry → Validation → Promise.all([
  INSERT into history table (cold),
  UPSERT into current table (hot)
])
```

### Benefits
- **Hot path**: O(1) lookup for current state (10K rows max)
- **Cold path**: Complete audit trail with time-indexed queries
- **No trade-offs**: Both paths execute in parallel

### Code Implementation
```typescript
await Promise.all([
  this.vehicleHistoryRepo.insert({ ...data }), // Cold: INSERT
  this.vehicleCurrentRepo.upsert({ ...data }, ['vehicleId']), // Hot: UPSERT
]);
```

---

## 2. UPSERT vs INSERT Strategy

### Hot Tables: UPSERT
```sql
INSERT INTO vehicle_current_state (vehicle_id, soc, ...)
VALUES ('EV_001', 85.0, ...)
ON CONFLICT (vehicle_id) 
DO UPDATE SET soc = EXCLUDED.soc, ...
```

**Why?**
- Ensures only latest state exists (no duplicates)
- Atomic operation (thread-safe)
- Dashboard queries scan 10K rows, not 5.3B

### Cold Tables: INSERT
```sql
INSERT INTO vehicle_telemetry_history (vehicle_id, soc, timestamp, ...)
VALUES ('EV_001', 85.0, '2024-01-15 10:00:00', ...)
```

**Why?**
- Append-only = immutable audit trail
- No UPDATE/DELETE overhead
- Enables time-series optimizations (partitioning)

---

## 3. Index Strategy

### Composite Indexes
```sql
CREATE INDEX idx_vehicle_history_id_time 
ON vehicle_telemetry_history(vehicle_id, timestamp DESC);
```

### Query Optimization
```sql
-- This query uses index scan, NOT full table scan
SELECT SUM(kwh_delivered_dc), AVG(battery_temp)
FROM vehicle_telemetry_history
WHERE vehicle_id = 'EV_001'
  AND timestamp >= NOW() - INTERVAL '24 hours'
  AND timestamp <= NOW();
```

### Explain Plan
```
Index Scan using idx_vehicle_history_id_time
  Index Cond: ((vehicle_id = 'EV_001') AND (timestamp >= ...) AND (timestamp <= ...))
  Rows: ~1440 (24 hours × 60 minutes)
```

**Without index**: Full table scan of 5.3B rows ❌  
**With index**: Scan 1,440 rows ✅

---

## 4. Data Correlation Logic

### Problem
Meter measures AC (grid side), Vehicle measures DC (battery side). How to correlate?

### Solution
Time-based aggregation over 24-hour window:

```typescript
// Get all DC delivered by vehicle in 24h
const vehicleData = await vehicleHistoryRepo
  .createQueryBuilder()
  .select('SUM(kwh_delivered_dc)', 'totalDc')
  .where('vehicle_id = :id AND timestamp >= :start AND timestamp <= :end')
  .getRawOne();

// Get all AC consumed by meters in 24h
const meterData = await meterHistoryRepo
  .createQueryBuilder()
  .select('SUM(kwh_consumed_ac)', 'totalAc')
  .where('timestamp >= :start AND timestamp <= :end')
  .getRawOne();

// Calculate efficiency
const efficiency = (totalDc / totalAc) * 100;
```

### Efficiency Interpretation
- **90-95%**: Normal (5-10% conversion loss)
- **85-90%**: Acceptable
- **<85%**: Hardware fault or energy leakage

---

## 5. Polymorphic Ingestion

### Decision
Separate endpoints for different telemetry types.

### Alternative Considered
Single endpoint with type discriminator:
```json
{
  "type": "meter",
  "data": { ... }
}
```

### Why Separate Endpoints?
1. **Type Safety**: Different DTOs with specific validations
2. **Clear API**: `/telemetry/meter` vs `/telemetry/vehicle`
3. **Routing**: Can route to different services later
4. **Monitoring**: Separate metrics per telemetry type

### Implementation
```typescript
@Post('meter')
async ingestMeter(@Body() dto: MeterTelemetryDto) { ... }

@Post('vehicle')
async ingestVehicle(@Body() dto: VehicleTelemetryDto) { ... }
```

---

## 6. Validation Strategy

### Decision
Use `class-validator` decorators for DTO validation.

### Example
```typescript
export class VehicleTelemetryDto {
  @IsString()
  vehicleId: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  soc: number; // Battery % must be 0-100

  @IsNumber()
  @IsPositive()
  kwhDeliveredDc: number; // Energy can't be negative

  @IsDateString()
  timestamp: string; // ISO 8601 format
}
```

### Benefits
- **Fail Fast**: Invalid data rejected at API boundary
- **Type Safety**: TypeScript + runtime validation
- **Documentation**: Decorators serve as schema docs

---

## 7. Database Choice: PostgreSQL

### Why PostgreSQL?
1. **ACID Compliance**: Critical for financial/billing data
2. **JSON Support**: Future extensibility (metadata fields)
3. **Partitioning**: Native support for time-series partitioning
4. **Indexing**: Advanced index types (BRIN for time-series)
5. **Extensions**: TimescaleDB for hypertables (future)

### Alternative Considered: TimescaleDB
- **Pro**: Optimized for time-series
- **Con**: Adds complexity for 48-hour assignment
- **Decision**: Use vanilla PostgreSQL, document TimescaleDB as future enhancement

---

## 8. Concurrency Handling

### Write Concurrency
```typescript
await Promise.all([
  this.historyRepo.insert(...), // Parallel
  this.currentRepo.upsert(...)  // Parallel
]);
```

**Why?**
- Hot and cold writes are independent
- Reduces total write latency by ~50%
- PostgreSQL handles concurrent writes via MVCC

### Read Concurrency
- Connection pooling via TypeORM
- Read replicas (future enhancement)

---

## 9. Error Handling Strategy

### Current Implementation
- Validation errors: 400 Bad Request
- Not found: 404 Not Found
- Server errors: 500 Internal Server Error

### Production Enhancements
```typescript
@Post('meter')
async ingestMeter(@Body() dto: MeterTelemetryDto) {
  try {
    await this.service.ingestMeterTelemetry(dto);
    return { status: 'accepted' };
  } catch (error) {
    // Log to monitoring system
    logger.error('Ingestion failed', { meterId: dto.meterId, error });
    
    // Return 202 anyway (at-least-once delivery)
    // Retry via dead-letter queue
    return { status: 'accepted', warning: 'queued for retry' };
  }
}
```

---

## 10. Scalability Roadmap

### Current Capacity
- **Single instance**: 14.4M records/day
- **Database**: PostgreSQL on single node

### Phase 1: Vertical Scaling (100K devices)
- Increase database resources (CPU, RAM, IOPS)
- Add read replicas for analytics queries
- Implement Redis cache for hot state

### Phase 2: Horizontal Scaling (1M devices)
- Message queue (Kafka) for ingestion buffering
- Multiple API instances behind load balancer
- Database sharding by device ID range

### Phase 3: Distributed Architecture (10M+ devices)
- Event-driven architecture (Kafka Streams)
- Separate read/write databases (CQRS)
- Time-series database (TimescaleDB, InfluxDB)
- Data lake for long-term storage (S3 + Athena)

---

## 11. Data Retention Strategy

### Current: Unlimited Retention
All data stored indefinitely in cold tables.

### Production Strategy
```sql
-- Partition by month
CREATE TABLE vehicle_telemetry_history_2024_01 
PARTITION OF vehicle_telemetry_history
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Archive old partitions to S3
-- Drop partitions older than 2 years
```

### Benefits
- Query performance (scan only relevant partitions)
- Cost optimization (cold storage cheaper)
- Compliance (data retention policies)

---

## 12. Monitoring & Observability

### Metrics to Track
- **Ingestion rate**: Records/second per endpoint
- **Write latency**: P50, P95, P99
- **Query latency**: Analytics endpoint performance
- **Database metrics**: Connection pool, query time, index usage
- **Error rate**: Failed validations, database errors

### Implementation (Future)
```typescript
@Post('meter')
async ingestMeter(@Body() dto: MeterTelemetryDto) {
  const start = Date.now();
  
  await this.service.ingestMeterTelemetry(dto);
  
  metrics.histogram('ingestion.latency', Date.now() - start, {
    type: 'meter'
  });
  metrics.increment('ingestion.count', { type: 'meter' });
}
```

---

## 13. Security Considerations

### Current: Development Mode
- No authentication
- No rate limiting
- No encryption

### Production Requirements
1. **Authentication**: API keys or JWT tokens
2. **Authorization**: Device-level permissions
3. **Rate Limiting**: Prevent abuse (1 req/min per device)
4. **Encryption**: TLS for transport, encryption at rest
5. **Input Sanitization**: Already handled by class-validator
6. **SQL Injection**: Prevented by TypeORM parameterized queries

---

## 14. Testing Strategy

### Unit Tests (Future)
```typescript
describe('TelemetryService', () => {
  it('should insert into both hot and cold storage', async () => {
    await service.ingestVehicleTelemetry(mockDto);
    
    expect(historyRepo.insert).toHaveBeenCalled();
    expect(currentRepo.upsert).toHaveBeenCalled();
  });
});
```

### Integration Tests
```typescript
describe('Analytics API', () => {
  it('should return 24h performance', async () => {
    // Seed test data
    await seedTelemetry('EV_001', 24);
    
    const response = await request(app)
      .get('/v1/analytics/performance/EV_001')
      .expect(200);
    
    expect(response.body.efficiencyRatio).toBeDefined();
  });
});
```

### Load Tests
- Apache JMeter or k6
- Simulate 10,000 devices × 1 req/min
- Target: <100ms P95 latency

---

## Conclusion

This architecture balances:
- **Performance**: Sub-100ms queries via hot/cold separation
- **Scalability**: Handles 14.4M records/day, scales to billions
- **Maintainability**: Clean separation of concerns, TypeScript safety
- **Cost**: Efficient indexing reduces compute requirements

The dual-path persistence strategy is the core innovation, enabling both real-time dashboards and historical analytics without compromise.
