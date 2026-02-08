# Sample Data Generator

This script generates realistic telemetry data for testing the Energy Ingestion Engine.

## What It Does

- Generates 24 hours of historical data
- Creates data for 10 smart meters and 10 EV vehicles
- Sends 500+ telemetry records (25 hours × 20 devices)
- Tests analytics endpoints automatically
- Shows performance metrics

## Prerequisites

```bash
npm install axios
```

## Usage

### 1. Start the Application
```bash
docker-compose up --build
```

### 2. Run the Generator
```bash
node sample-data-generator.js
```

## Expected Output

```
🚀 Starting telemetry data generation...

⏳ Progress: 24/24 hours | 500/500 requests

✅ Data generation complete!

📊 Statistics:
   - Total requests: 500
   - Successful: 500
   - Failed: 0
   - Success rate: 100.00%

🔍 Testing analytics endpoint...

📈 EV_001 Performance:
   - AC Consumed: 1200.450 kWh
   - DC Delivered: 1080.405 kWh
   - Efficiency: 90.00%
   - Avg Battery Temp: 29.85°C

📈 EV_002 Performance:
   - AC Consumed: 1195.320 kWh
   - DC Delivered: 1075.788 kWh
   - Efficiency: 90.00%
   - Avg Battery Temp: 30.12°C

📈 EV_003 Performance:
   - AC Consumed: 1203.890 kWh
   - DC Delivered: 1083.501 kWh
   - Efficiency: 90.00%
   - Avg Battery Temp: 29.67°C

🎉 All tests complete!
```

## Data Characteristics

### Meter Data (AC)
- **kwhConsumedAc**: Random between 40-50 kWh
- **voltage**: Random between 235-245V
- **Frequency**: Every hour for 24 hours

### Vehicle Data (DC)
- **soc**: Random between 60-100%
- **kwhDeliveredDc**: Random between 36-44 kWh (90% of AC)
- **batteryTemp**: Random between 25-35°C
- **Frequency**: Every hour for 24 hours

## Customization

Edit the constants at the top of `sample-data-generator.js`:

```javascript
const NUM_METERS = 10;        // Number of smart meters
const NUM_VEHICLES = 10;      // Number of EV vehicles
const HOURS_TO_SIMULATE = 24; // Hours of historical data
```

## Troubleshooting

### Connection Refused
**Problem**: `ECONNREFUSED 127.0.0.1:3000`  
**Solution**: Ensure the application is running (`docker-compose up`)

### Validation Errors
**Problem**: `400 Bad Request`  
**Solution**: Check the data format matches the DTO requirements

### Slow Performance
**Problem**: Script takes too long  
**Solution**: Reduce `NUM_METERS`, `NUM_VEHICLES`, or `HOURS_TO_SIMULATE`

## Verify Data in Database

After running the generator:

```bash
docker-compose exec postgres psql -U postgres -d energy_ingestion
```

```sql
-- Check hot storage
SELECT * FROM meter_current_state LIMIT 5;
SELECT * FROM vehicle_current_state LIMIT 5;

-- Check cold storage counts
SELECT COUNT(*) FROM meter_telemetry_history;
SELECT COUNT(*) FROM vehicle_telemetry_history;

-- View recent data
SELECT vehicle_id, soc, kwh_delivered_dc, timestamp 
FROM vehicle_telemetry_history 
ORDER BY timestamp DESC 
LIMIT 10;
```

## Performance Testing

To test high-volume ingestion, increase the constants:

```javascript
const NUM_METERS = 100;       // 100 meters
const NUM_VEHICLES = 100;     // 100 vehicles
const HOURS_TO_SIMULATE = 24; // 24 hours

// Total: 4,800 requests (200 devices × 24 hours)
```

## Integration with CI/CD

Use this script in automated testing:

```bash
#!/bin/bash
# test-pipeline.sh

# Start services
docker-compose up -d

# Wait for services to be ready
sleep 10

# Generate test data
node sample-data-generator.js

# Run assertions
if [ $? -eq 0 ]; then
  echo "✅ Integration tests passed"
  exit 0
else
  echo "❌ Integration tests failed"
  exit 1
fi
```

## Alternative: Manual Testing

If you prefer manual testing, use the simpler scripts:
- **Windows**: `test-api.bat`
- **Linux/Mac**: `test-api.sh`
- **Postman**: Import `postman-collection.json`
