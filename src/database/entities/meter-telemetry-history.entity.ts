import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('meter_telemetry_history')
export class MeterTelemetryHistory {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ name: 'meter_id' })
  meterId: string;

  @Column({ name: 'kwh_consumed_ac', type: 'decimal', precision: 10, scale: 3 })
  kwhConsumedAc: number;

  @Column({ type: 'decimal', precision: 6, scale: 2 })
  voltage: number;

  @Column({ type: 'timestamp' })
  timestamp: Date;
}
