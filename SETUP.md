# Setup & Deployment Guide

## Prerequisites

- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose v2.0+
- Git

## Installation Steps

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd energy-ingestion-engine
```

### 2. Start the Application

```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

This will:
- Start PostgreSQL database on port 5432
- Initialize database schema via init.sql
- Build and start the NestJS application on port 3000

### 3. Verify Services

```bash
# Check running containers
docker-compose ps

# View logs
docker-compose logs -f app

# Check database
docker-compose exec postgres psql -U postgres -d energy_ingestion -c "\dt"
```

## Testing the API

### Option 1: Using cURL (Windows)

Run the provided test script:
```bash
test-api.bat
```

### Option 2: Using Postman

1. Import `postman-collection.json` into Postman
2. Execute requests in sequence

### Option 3: Manual cURL Commands

**Ingest Meter Data:**
```bash
curl -X POST http://localhost:3000/v1/telemetry/meter ^
  -H "Content-Type: application/json" ^
  -d "{\"meterId\":\"METER_001\",\"kwhConsumedAc\":50.5,\"voltage\":240.0,\"timestamp\":\"2024-01-15T10:00:00Z\"}"
```

**Ingest Vehicle Data:**
```bash
curl -X POST http://localhost:3000/v1/telemetry/vehicle ^
  -H "Content-Type: application/json" ^
  -d "{\"vehicleId\":\"EV_001\",\"soc\":85.0,\"kwhDeliveredDc\":45.5,\"batteryTemp\":30.0,\"timestamp\":\"2024-01-15T10:00:00Z\"}"
```

**Get Analytics:**
```bash
curl http://localhost:3000/v1/analytics/performance/EV_001
```

## Database Access

Connect to PostgreSQL:
```bash
docker-compose exec postgres psql -U postgres -d energy_ingestion
```

Useful queries:
```sql
-- Check current states
SELECT * FROM meter_current_state;
SELECT * FROM vehicle_current_state;

-- Check historical data
SELECT COUNT(*) FROM meter_telemetry_history;
SELECT COUNT(*) FROM vehicle_telemetry_history;

-- View recent vehicle telemetry
SELECT * FROM vehicle_telemetry_history 
ORDER BY timestamp DESC LIMIT 10;
```

## Stopping the Application

```bash
# Stop services
docker-compose down

# Stop and remove volumes (clears database)
docker-compose down -v
```

## Local Development (Without Docker)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start PostgreSQL
```bash
docker-compose up postgres
```

### 3. Run Application
```bash
npm run start:dev
```

## Troubleshooting

### Port Already in Use
If port 3000 or 5432 is already in use:
```bash
# Edit .env file
PORT=3001
DATABASE_PORT=5433

# Update docker-compose.yml ports accordingly
```

### Database Connection Issues
```bash
# Check PostgreSQL is healthy
docker-compose ps

# View PostgreSQL logs
docker-compose logs postgres

# Restart services
docker-compose restart
```

### Application Crashes
```bash
# View application logs
docker-compose logs app

# Rebuild without cache
docker-compose build --no-cache
docker-compose up
```

## Performance Testing

### Simulate High Load

Create a load test script (requires Node.js):

```javascript
// load-test.js
const axios = require('axios');

async function sendTelemetry() {
  const promises = [];
  
  for (let i = 0; i < 1000; i++) {
    promises.push(
      axios.post('http://localhost:3000/v1/telemetry/vehicle', {
        vehicleId: `EV_${i % 100}`,
        soc: Math.random() * 100,
        kwhDeliveredDc: Math.random() * 50,
        batteryTemp: 25 + Math.random() * 10,
        timestamp: new Date().toISOString()
      })
    );
  }
  
  await Promise.all(promises);
  console.log('Sent 1000 telemetry records');
}

sendTelemetry();
```

Run:
```bash
npm install axios
node load-test.js
```

## Production Considerations

### Environment Variables
Create `.env.production`:
```
DATABASE_HOST=production-db-host
DATABASE_PORT=5432
DATABASE_USER=app_user
DATABASE_PASSWORD=<secure-password>
DATABASE_NAME=energy_ingestion
PORT=3000
NODE_ENV=production
```

### Security
- Use strong database passwords
- Enable SSL for database connections
- Implement rate limiting
- Add authentication/authorization
- Use secrets management (AWS Secrets Manager, HashiCorp Vault)

### Monitoring
- Add health check endpoint
- Implement logging (Winston, Pino)
- Set up metrics (Prometheus)
- Configure alerts (PagerDuty, Slack)

### Scaling
- Use managed PostgreSQL (AWS RDS, Azure Database)
- Implement connection pooling
- Add Redis for caching
- Deploy multiple app instances behind load balancer
- Consider message queue (Kafka, RabbitMQ) for ingestion
