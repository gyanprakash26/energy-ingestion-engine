#!/bin/bash

echo "=== Energy Ingestion Engine Test Script ==="
echo ""

BASE_URL="http://localhost:3000"

echo "1. Testing Meter Telemetry Ingestion..."
for i in {1..5}; do
  TIMESTAMP=$(date -u -d "$i minutes ago" +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null || date -u -v-${i}M +"%Y-%m-%dT%H:%M:%SZ")
  curl -s -X POST "$BASE_URL/v1/telemetry/meter" \
    -H "Content-Type: application/json" \
    -d "{
      \"meterId\": \"METER_001\",
      \"kwhConsumedAc\": $((50 + i)).5,
      \"voltage\": 240.0,
      \"timestamp\": \"$TIMESTAMP\"
    }" | jq .
  echo ""
done

echo ""
echo "2. Testing Vehicle Telemetry Ingestion..."
for i in {1..5}; do
  TIMESTAMP=$(date -u -d "$i minutes ago" +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null || date -u -v-${i}M +"%Y-%m-%dT%H:%M:%SZ")
  curl -s -X POST "$BASE_URL/v1/telemetry/vehicle" \
    -H "Content-Type: application/json" \
    -d "{
      \"vehicleId\": \"EV_001\",
      \"soc\": $((80 + i)).5,
      \"kwhDeliveredDc\": $((45 + i)).5,
      \"batteryTemp\": 30.0,
      \"timestamp\": \"$TIMESTAMP\"
    }" | jq .
  echo ""
done

echo ""
echo "3. Testing Analytics Endpoint..."
curl -s "$BASE_URL/v1/analytics/performance/EV_001" | jq .

echo ""
echo "=== Test Complete ==="
