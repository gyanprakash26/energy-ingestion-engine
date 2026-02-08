-- HOT STORAGE: Current state tables (UPSERT strategy)
CREATE TABLE IF NOT EXISTS meter_current_state (
    meter_id VARCHAR(50) PRIMARY KEY,
    kwh_consumed_ac DECIMAL(10, 3) NOT NULL,
    voltage DECIMAL(6, 2) NOT NULL,
    last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_current_state (
    vehicle_id VARCHAR(50) PRIMARY KEY,
    soc DECIMAL(5, 2) NOT NULL,
    kwh_delivered_dc DECIMAL(10, 3) NOT NULL,
    battery_temp DECIMAL(5, 2) NOT NULL,
    last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

-- COLD STORAGE: Historical telemetry (INSERT-only, append strategy)
CREATE TABLE IF NOT EXISTS meter_telemetry_history (
    id BIGSERIAL PRIMARY KEY,
    meter_id VARCHAR(50) NOT NULL,
    kwh_consumed_ac DECIMAL(10, 3) NOT NULL,
    voltage DECIMAL(6, 2) NOT NULL,
    timestamp TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_telemetry_history (
    id BIGSERIAL PRIMARY KEY,
    vehicle_id VARCHAR(50) NOT NULL,
    soc DECIMAL(5, 2) NOT NULL,
    kwh_delivered_dc DECIMAL(10, 3) NOT NULL,
    battery_temp DECIMAL(5, 2) NOT NULL,
    timestamp TIMESTAMP NOT NULL
);

-- Indexes for analytical queries (optimized for time-range scans)
CREATE INDEX IF NOT EXISTS idx_meter_history_id_time ON meter_telemetry_history(meter_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_vehicle_history_id_time ON vehicle_telemetry_history(vehicle_id, timestamp DESC);

-- Indexes for current state lookups
CREATE INDEX IF NOT EXISTS idx_meter_current_updated ON meter_current_state(last_updated);
CREATE INDEX IF NOT EXISTS idx_vehicle_current_updated ON vehicle_current_state(last_updated);
