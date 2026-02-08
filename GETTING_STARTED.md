# Getting Started - Energy Ingestion Engine

## 🎯 Quick Start (5 Minutes)

### Step 1: Start the System
```bash
docker-compose up --build
```

Wait for this message:
```
Energy Ingestion Engine running on port 3000
```

### Step 2: Test the API
**Windows:**
```bash
test-api.bat
```

**Linux/Mac:**
```bash
chmod +x test-api.sh
./test-api.sh
```

### Step 3: View Results
Open your browser or use curl:
```bash
curl http://localhost:3000/v1/analytics/performance/EV_001
```

**That's it! The system is running.** 🎉

---

## 📚 Documentation Guide

### For Quick Testing
→ Read **QUICKSTART.md** (5 min read)

### For Understanding Architecture
→ Read **ARCHITECTURE.md** (15 min read)

### For Deployment
→ Read **SETUP.md** (10 min read)

### For Submission Review
→ Read **SUBMISSION.md** (10 min read)

### For API Reference
→ Read **README.md** (20 min read)

---

## 🔧 What Was Built

### 1. Ingestion Endpoints
```http
POST /v1/telemetry/meter
POST /v1/telemetry/vehicle
```
Accepts telemetry data from 10,000+ devices every 60 seconds.

### 2. Analytics Endpoint
```http
GET /v1/analytics/performance/:vehicleId
```
Returns 24-hour performance summary with efficiency calculations.

### 3. Database Architecture
- **Hot Storage**: Current state (UPSERT strategy)
- **Cold Storage**: Historical data (INSERT strategy)
- **Indexes**: Optimized for time-range queries

---

## 🏗️ Project Structure

```
energy-ingestion-engine/
│
├── 📁 src/                          # Application source code
│   ├── 📁 database/
│   │   ├── 📁 entities/             # TypeORM models (4 tables)
│   │   └── data-source.ts           # Database configuration
│   ├── 📁 modules/
│   │   ├── 📁 telemetry/            # Ingestion layer
│   │   │   ├── 📁 dto/              # Data validation
│   │   │   ├── telemetry.controller.ts
│   │   │   ├── telemetry.service.ts
│   │   │   └── telemetry.module.ts
│   │   └── 📁 analytics/            # Analytics layer
│   │       ├── analytics.controller.ts
│   │       ├── analytics.service.ts
│   │       └── analytics.module.ts
│   ├── app.module.ts                # Root module
│   └── main.ts                      # Entry point
│
├── 📄 docker-compose.yml            # Container orchestration
├── 📄 Dockerfile                    # App container definition
├── 📄 init.sql                      # Database schema
├── 📄 package.json                  # Node.js dependencies
├── 📄 tsconfig.json                 # TypeScript config
│
├── 📖 README.md                     # Main documentation
├── 📖 ARCHITECTURE.md               # Design decisions
├── 📖 SETUP.md                      # Deployment guide
├── 📖 QUICKSTART.md                 # Quick reference
├── 📖 SUBMISSION.md                 # Submission summary
├── 📖 DATA_GENERATOR.md             # Test data guide
│
├── 🧪 test-api.bat                  # Windows test script
├── 🧪 test-api.sh                   # Linux/Mac test script
├── 🧪 sample-data-generator.js      # Advanced testing
└── 🧪 postman-collection.json       # Postman tests
```

---

## 🎓 Key Concepts

### Dual-Path Persistence
Every telemetry record is written to TWO places:

1. **Hot Path (Current State)**
   - Only stores latest value per device
   - Uses UPSERT (ON CONFLICT DO UPDATE)
   - Enables O(1) lookups for dashboards

2. **Cold Path (Historical)**
   - Stores every single reading
   - Uses INSERT (append-only)
   - Enables time-series analytics

### Why This Matters
Without hot storage, finding "current battery %" requires scanning millions of historical records. With hot storage, it's a single primary key lookup.

### Data Correlation
```
Efficiency = (DC Delivered / AC Consumed) × 100%
```
- **AC (Meter)**: Energy pulled from grid
- **DC (Vehicle)**: Energy stored in battery
- **Loss**: Heat and conversion inefficiency

---

## 🧪 Testing Options

### Option 1: Simple Test (Recommended)
```bash
# Windows
test-api.bat

# Linux/Mac
./test-api.sh
```

### Option 2: Advanced Test
```bash
npm install axios
node sample-data-generator.js
```
Generates 24 hours of data for 10 meters and 10 vehicles.

### Option 3: Postman
1. Import `postman-collection.json`
2. Run the collection

### Option 4: Manual cURL
```bash
# Ingest meter data
curl -X POST http://localhost:3000/v1/telemetry/meter \
  -H "Content-Type: application/json" \
  -d '{"meterId":"M1","kwhConsumedAc":50.5,"voltage":240,"timestamp":"2024-01-15T10:00:00Z"}'

# Ingest vehicle data
curl -X POST http://localhost:3000/v1/telemetry/vehicle \
  -H "Content-Type: application/json" \
  -d '{"vehicleId":"EV1","soc":85,"kwhDeliveredDc":45.5,"batteryTemp":30,"timestamp":"2024-01-15T10:00:00Z"}'

# Get analytics
curl http://localhost:3000/v1/analytics/performance/EV1
```

---

## 🔍 Verify Installation

### Check Containers
```bash
docker-compose ps
```
Should show:
- `energy-postgres` (healthy)
- `energy-app` (running)

### Check Database
```bash
docker-compose exec postgres psql -U postgres -d energy_ingestion -c "\dt"
```
Should show 4 tables:
- `meter_current_state`
- `vehicle_current_state`
- `meter_telemetry_history`
- `vehicle_telemetry_history`

### Check API
```bash
curl http://localhost:3000/v1/analytics/performance/EV_001
```
Should return JSON (may be empty if no data ingested yet).

---

## 🐛 Troubleshooting

### Problem: Port 3000 already in use
**Solution:**
```bash
# Edit .env
PORT=3001

# Edit docker-compose.yml
ports:
  - "3001:3001"
```

### Problem: Database connection failed
**Solution:**
```bash
# Check PostgreSQL is running
docker-compose logs postgres

# Restart services
docker-compose restart
```

### Problem: Application crashes
**Solution:**
```bash
# View logs
docker-compose logs app

# Rebuild
docker-compose down
docker-compose up --build
```

### Problem: No data in analytics
**Solution:**
You need to ingest data first! Run:
```bash
test-api.bat  # or test-api.sh
```

---

## 📊 Performance Metrics

### Current Capacity
- **Devices**: 10,000+
- **Frequency**: 60-second heartbeats
- **Daily Records**: 14.4 million
- **Yearly Records**: 5.3 billion
- **Query Time**: <100ms for 24h analytics

### Database Size Estimates
- **Hot Storage**: ~1 MB (constant)
- **Cold Storage**: ~500 MB/day, ~180 GB/year

---

## 🚀 Next Steps

### For Development
1. Install dependencies: `npm install`
2. Start PostgreSQL: `docker-compose up postgres`
3. Run app: `npm run start:dev`

### For Production
1. Update `.env` with production credentials
2. Enable SSL for database connections
3. Add authentication/authorization
4. Implement monitoring (Prometheus)
5. Set up CI/CD pipeline

### For Scaling
1. Add read replicas for analytics queries
2. Implement Redis caching for hot storage
3. Use message queue (Kafka) for ingestion
4. Partition historical tables by time
5. Deploy multiple app instances

---

## 📞 Support

### Documentation
- **README.md** - Complete overview
- **ARCHITECTURE.md** - Design decisions
- **SETUP.md** - Deployment guide
- **QUICKSTART.md** - Quick reference

### Code Comments
All critical code sections have inline comments explaining the logic.

### Database Schema
See `init.sql` for complete schema with comments.

---

## ✅ Checklist

Before submitting or presenting:

- [ ] System starts with `docker-compose up --build`
- [ ] Test script runs successfully
- [ ] Analytics endpoint returns data
- [ ] Database contains records
- [ ] All documentation is readable
- [ ] Code is clean and commented

---

## 🎉 Success Criteria

You'll know the system is working when:

1. ✅ Docker containers are running
2. ✅ Test script completes without errors
3. ✅ Analytics endpoint returns efficiency ratio
4. ✅ Database shows records in all 4 tables
5. ✅ Query performance is <100ms

**Congratulations! The Energy Ingestion Engine is operational.** 🚀
