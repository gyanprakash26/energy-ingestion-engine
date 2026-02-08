// sample-data-generator.js
// Run with: node sample-data-generator.js
// Requires: npm install axios

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const NUM_METERS = 10;
const NUM_VEHICLES = 10;
const HOURS_TO_SIMULATE = 24;

async function generateTelemetry() {
  console.log('🚀 Starting telemetry data generation...\n');

  const now = new Date();
  let totalRequests = 0;
  let successCount = 0;

  // Generate data for the last 24 hours
  for (let hour = HOURS_TO_SIMULATE; hour >= 0; hour--) {
    const timestamp = new Date(now.getTime() - hour * 60 * 60 * 1000);
    
    // Generate meter data
    for (let i = 1; i <= NUM_METERS; i++) {
      try {
        await axios.post(`${BASE_URL}/v1/telemetry/meter`, {
          meterId: `METER_${String(i).padStart(3, '0')}`,
          kwhConsumedAc: parseFloat((Math.random() * 10 + 40).toFixed(3)),
          voltage: parseFloat((Math.random() * 10 + 235).toFixed(2)),
          timestamp: timestamp.toISOString()
        });
        successCount++;
      } catch (error) {
        console.error(`❌ Meter ${i} failed:`, error.message);
      }
      totalRequests++;
    }

    // Generate vehicle data
    for (let i = 1; i <= NUM_VEHICLES; i++) {
      try {
        await axios.post(`${BASE_URL}/v1/telemetry/vehicle`, {
          vehicleId: `EV_${String(i).padStart(3, '0')}`,
          soc: parseFloat((Math.random() * 40 + 60).toFixed(2)),
          kwhDeliveredDc: parseFloat((Math.random() * 8 + 36).toFixed(3)),
          batteryTemp: parseFloat((Math.random() * 10 + 25).toFixed(2)),
          timestamp: timestamp.toISOString()
        });
        successCount++;
      } catch (error) {
        console.error(`❌ Vehicle ${i} failed:`, error.message);
      }
      totalRequests++;
    }

    process.stdout.write(`\r⏳ Progress: ${HOURS_TO_SIMULATE - hour}/${HOURS_TO_SIMULATE} hours | ${successCount}/${totalRequests} requests`);
  }

  console.log('\n\n✅ Data generation complete!\n');
  console.log(`📊 Statistics:`);
  console.log(`   - Total requests: ${totalRequests}`);
  console.log(`   - Successful: ${successCount}`);
  console.log(`   - Failed: ${totalRequests - successCount}`);
  console.log(`   - Success rate: ${((successCount / totalRequests) * 100).toFixed(2)}%`);

  // Test analytics endpoint
  console.log('\n🔍 Testing analytics endpoint...\n');
  
  for (let i = 1; i <= 3; i++) {
    try {
      const vehicleId = `EV_${String(i).padStart(3, '0')}`;
      const response = await axios.get(`${BASE_URL}/v1/analytics/performance/${vehicleId}`);
      
      console.log(`📈 ${vehicleId} Performance:`);
      console.log(`   - AC Consumed: ${response.data.totalEnergyConsumedAc} kWh`);
      console.log(`   - DC Delivered: ${response.data.totalEnergyDeliveredDc} kWh`);
      console.log(`   - Efficiency: ${response.data.efficiencyRatio}`);
      console.log(`   - Avg Battery Temp: ${response.data.avgBatteryTemp}°C\n`);
    } catch (error) {
      console.error(`❌ Analytics failed for EV_${String(i).padStart(3, '0')}:`, error.message);
    }
  }

  console.log('🎉 All tests complete!');
}

// Run the generator
generateTelemetry().catch(error => {
  console.error('💥 Fatal error:', error.message);
  process.exit(1);
});
