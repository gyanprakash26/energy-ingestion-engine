import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TelemetryController } from './telemetry.controller';
import { TelemetryService } from './telemetry.service';
import { MeterCurrentState } from '../../database/entities/meter-current-state.entity';
import { VehicleCurrentState } from '../../database/entities/vehicle-current-state.entity';
import { MeterTelemetryHistory } from '../../database/entities/meter-telemetry-history.entity';
import { VehicleTelemetryHistory } from '../../database/entities/vehicle-telemetry-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MeterCurrentState,
      VehicleCurrentState,
      MeterTelemetryHistory,
      VehicleTelemetryHistory,
    ]),
  ],
  controllers: [TelemetryController],
  providers: [TelemetryService],
})
export class TelemetryModule {}
