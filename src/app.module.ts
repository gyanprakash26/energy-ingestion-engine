import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_PIPE } from '@nestjs/core';
import { TelemetryModule } from './modules/telemetry/telemetry.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { MeterCurrentState } from './database/entities/meter-current-state.entity';
import { VehicleCurrentState } from './database/entities/vehicle-current-state.entity';
import { MeterTelemetryHistory } from './database/entities/meter-telemetry-history.entity';
import { VehicleTelemetryHistory } from './database/entities/vehicle-telemetry-history.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST'),
        port: +configService.get('DATABASE_PORT'),
        username: configService.get('DATABASE_USER'),
        password: configService.get('DATABASE_PASSWORD'),
        database: configService.get('DATABASE_NAME'),
        entities: [
          MeterCurrentState,
          VehicleCurrentState,
          MeterTelemetryHistory,
          VehicleTelemetryHistory,
        ],
        synchronize: true,
      }),
      inject: [ConfigService],
    }),
    TelemetryModule,
    AnalyticsModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ValidationPipe,
    },
  ],
})
export class AppModule {}
