import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MeterTelemetryHistory } from '../../database/entities/meter-telemetry-history.entity';
import { VehicleTelemetryHistory } from '../../database/entities/vehicle-telemetry-history.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(MeterTelemetryHistory)
    private meterHistoryRepo: Repository<MeterTelemetryHistory>,
    @InjectRepository(VehicleTelemetryHistory)
    private vehicleHistoryRepo: Repository<VehicleTelemetryHistory>,
  ) {}

  async getVehiclePerformance(vehicleId: string) {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    console.log('Server time (now):', now);
    console.log('24h ago:', twentyFourHoursAgo);

    const vehicleData = await this.vehicleHistoryRepo
      .createQueryBuilder('v')
      .select('SUM(v.kwh_delivered_dc)', 'totalDcDelivered')
      .addSelect('AVG(v.battery_temp)', 'avgBatteryTemp')
      .addSelect('v.vehicle_id', 'vehicleId')
      .where('v.vehicle_id = :vehicleId', { vehicleId })
      .andWhere('v.timestamp >= :startTime', { startTime: twentyFourHoursAgo })
      .andWhere('v.timestamp <= :endTime', { endTime: now })
      .groupBy('v.vehicle_id')
      .getRawOne();

    console.log('Vehicle data found:', vehicleData);

    if (!vehicleData) {
      throw new NotFoundException(`No data found for vehicle ${vehicleId} in the last 24 hours`);
    }

    const meterData = await this.meterHistoryRepo
      .createQueryBuilder('m')
      .select('SUM(m.kwh_consumed_ac)', 'totalAcConsumed')
      .where('m.timestamp >= :startTime', { startTime: twentyFourHoursAgo })
      .andWhere('m.timestamp <= :endTime', { endTime: now })
      .getRawOne();

    const totalAcConsumed = parseFloat(meterData?.totalAcConsumed || '0');
    const totalDcDelivered = parseFloat(vehicleData.totalDcDelivered || '0');
    const avgBatteryTemp = parseFloat(vehicleData.avgBatteryTemp || '0');

    const efficiencyRatio = totalAcConsumed > 0 ? (totalDcDelivered / totalAcConsumed) * 100 : 0;

    return {
      vehicleId,
      period: '24h',
      totalEnergyConsumedAc: totalAcConsumed.toFixed(3),
      totalEnergyDeliveredDc: totalDcDelivered.toFixed(3),
      efficiencyRatio: efficiencyRatio.toFixed(2) + '%',
      avgBatteryTemp: avgBatteryTemp.toFixed(2),
      timestamp: now.toISOString(),
    };
  }
}
