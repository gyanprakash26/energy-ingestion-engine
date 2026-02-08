import { IsString, IsNumber, IsDateString, IsPositive } from 'class-validator';

export class MeterTelemetryDto {
  @IsString()
  meterId: string;

  @IsNumber()
  @IsPositive()
  kwhConsumedAc: number;

  @IsNumber()
  @IsPositive()
  voltage: number;

  @IsDateString()
  timestamp: string;
}
