@echo off
echo === Energy Ingestion Engine Test Script ===
echo.

set BASE_URL=http://localhost:3000

echo 1. Testing Meter Telemetry Ingestion...
curl -X POST "%BASE_URL%/v1/telemetry/meter" -H "Content-Type: application/json" -d "{\"meterId\":\"METER_001\",\"kwhConsumedAc\":50.5,\"voltage\":240.0,\"timestamp\":\"2024-01-15T10:00:00Z\"}"
echo.

curl -X POST "%BASE_URL%/v1/telemetry/meter" -H "Content-Type: application/json" -d "{\"meterId\":\"METER_001\",\"kwhConsumedAc\":55.5,\"voltage\":240.0,\"timestamp\":\"2024-01-15T11:00:00Z\"}"
echo.

echo.
echo 2. Testing Vehicle Telemetry Ingestion...
curl -X POST "%BASE_URL%/v1/telemetry/vehicle" -H "Content-Type: application/json" -d "{\"vehicleId\":\"EV_001\",\"soc\":80.5,\"kwhDeliveredDc\":45.5,\"batteryTemp\":30.0,\"timestamp\":\"2024-01-15T10:00:00Z\"}"
echo.

curl -X POST "%BASE_URL%/v1/telemetry/vehicle" -H "Content-Type: application/json" -d "{\"vehicleId\":\"EV_001\",\"soc\":85.5,\"kwhDeliveredDc\":50.5,\"batteryTemp\":31.0,\"timestamp\":\"2024-01-15T11:00:00Z\"}"
echo.

echo.
echo 3. Testing Analytics Endpoint...
curl "%BASE_URL%/v1/analytics/performance/EV_001"
echo.

echo.
echo === Test Complete ===
pause
