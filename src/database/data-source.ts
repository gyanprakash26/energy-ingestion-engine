import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { MeterCurrentState } from './entities/meter-current-state.entity';
import { VehicleCurrentState } from './entities/vehicle-current-state.entity';
import { MeterTelemetryHistory } from './entities/meter-telemetry-history.entity';
import { VehicleTelemetryHistory } from './entities/vehicle-telemetry-history.entity';

config();

const configService = new ConfigService();

export default new DataSource({
  type: 'postgres',
  host: configService.get('DATABASE_HOST'),
  port: configService.get('DATABASE_PORT'),
  username: configService.get('DATABASE_USER'),
  password: configService.get('DATABASE_PASSWORD'),
  database: configService.get('DATABASE_NAME'),
  entities: [
    MeterCurrentState,
    VehicleCurrentState,
    MeterTelemetryHistory,
    VehicleTelemetryHistory,
  ],
  synchronize: false,
});
