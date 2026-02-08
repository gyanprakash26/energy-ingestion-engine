import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { MeterTelemetryDto } from './dto/meter-telemetry.dto';
import { VehicleTelemetryDto } from './dto/vehicle-telemetry.dto';

@Controller('v1/telemetry')
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Post('meter')
  @HttpCode(HttpStatus.ACCEPTED)
  async ingestMeter(@Body() dto: MeterTelemetryDto): Promise<{ status: string }> {
    await this.telemetryService.ingestMeterTelemetry(dto);
    return { status: 'accepted' };
  }

  @Post('vehicle')
  @HttpCode(HttpStatus.ACCEPTED)
  async ingestVehicle(@Body() dto: VehicleTelemetryDto): Promise<{ status: string }> {
    await this.telemetryService.ingestVehicleTelemetry(dto);
    return { status: 'accepted' };
  }
}
