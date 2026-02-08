import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MeterCurrentState } from '../../database/entities/meter-current-state.entity';
import { VehicleCurrentState } from '../../database/entities/vehicle-current-state.entity';
import { MeterTelemetryHistory } from '../../database/entities/meter-telemetry-history.entity';
import { VehicleTelemetryHistory } from '../../database/entities/vehicle-telemetry-history.entity';
import { MeterTelemetryDto } from './dto/meter-telemetry.dto';
import { VehicleTelemetryDto } from './dto/vehicle-telemetry.dto';

@Injectable()
export class TelemetryService {
  constructor(
    @InjectRepository(MeterCurrentState)
    private meterCurrentRepo: Repository<MeterCurrentState>,
    @InjectRepository(VehicleCurrentState)
    private vehicleCurrentRepo: Repository<VehicleCurrentState>,
    @InjectRepository(MeterTelemetryHistory)
    private meterHistoryRepo: Repository<MeterTelemetryHistory>,
    @InjectRepository(VehicleTelemetryHistory)
    private vehicleHistoryRepo: Repository<VehicleTelemetryHistory>,
  ) {}

  async ingestMeterTelemetry(dto: MeterTelemetryDto): Promise<void> {
    const timestamp = new Date(dto.timestamp);

    await Promise.all([
      this.meterHistoryRepo.insert({
        meterId: dto.meterId,
        kwhConsumedAc: dto.kwhConsumedAc,
        voltage: dto.voltage,
        timestamp,
      }),
      this.meterCurrentRepo.upsert(
        {
          meterId: dto.meterId,
          kwhConsumedAc: dto.kwhConsumedAc,
          voltage: dto.voltage,
          lastUpdated: timestamp,
        },
        ['meterId'],
      ),
    ]);
  }

  async ingestVehicleTelemetry(dto: VehicleTelemetryDto): Promise<void> {
    const timestamp = new Date(dto.timestamp);

    await Promise.all([
      this.vehicleHistoryRepo.insert({
        vehicleId: dto.vehicleId,
        soc: dto.soc,
        kwhDeliveredDc: dto.kwhDeliveredDc,
        batteryTemp: dto.batteryTemp,
        timestamp,
      }),
      this.vehicleCurrentRepo.upsert(
        {
          vehicleId: dto.vehicleId,
          soc: dto.soc,
          kwhDeliveredDc: dto.kwhDeliveredDc,
          batteryTemp: dto.batteryTemp,
          lastUpdated: timestamp,
        },
        ['vehicleId'],
      ),
    ]);
  }
}
