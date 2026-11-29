

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1
CREATE TABLE security_levels (
    id SERIAL PRIMARY KEY,
    level_name VARCHAR(50) UNIQUE,
    description TEXT,
    name VARCHAR(50),
    rank SMALLINT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT mac_four_levels CHECK (
        name IS NOT NULL AND rank IS NOT NULL AND
        ((name = 'PUBLIC' AND rank = 0) OR
         (name = 'INTERNAL' AND rank = 1) OR
         (name = 'CONFIDENTIAL' AND rank = 2) OR
         (name = 'RESTRICTED' AND rank = 3))
    )
);

-- 2
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100),
    password_hash TEXT NOT NULL,
    role VARCHAR(30),
    email VARCHAR(255),
    phone VARCHAR(30),
    failed_login_count INTEGER DEFAULT 0,
    locked_until TIMESTAMP,
    security_level_id INTEGER NOT NULL DEFAULT 1 REFERENCES security_levels(id),
    status VARCHAR(30),
    created_at TIMESTAMP DEFAULT NOW(),
    full_name VARCHAR(150),
    avatar_url TEXT,
    avatar_public_id TEXT,
    avatar_size_bytes BIGINT,
    is_active BOOLEAN DEFAULT TRUE,
    is_locked BOOLEAN DEFAULT FALSE,
    failed_login_attempts INTEGER DEFAULT 0,
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    email_encrypted TEXT,
    phone_encrypted TEXT,
    email_lookup_hash CHAR(64),
    phone_lookup_hash CHAR(64),
    db_user VARCHAR(63),
    can_manage_contract_mac BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT users_role_check CHECK (
        UPPER(role) IN ('ADMIN', 'MANAGER', 'STAFF', 'CUSTOMER')
    )
);

-- 3
CREATE TABLE permission_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    employee_code VARCHAR(50) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30),
    email VARCHAR(255) NOT NULL,
    position VARCHAR(100),
    department VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    permission_group_id INTEGER REFERENCES permission_groups(id) ON DELETE SET NULL
);

-- 5
CREATE TABLE permission_group_features (
    group_id INTEGER NOT NULL REFERENCES permission_groups(id) ON DELETE CASCADE,
    feature_key VARCHAR(50) NOT NULL,
    privilege VARCHAR(10) NOT NULL,
    PRIMARY KEY (group_id, feature_key, privilege)
);

-- 6
CREATE TABLE employee_feature_permissions (
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    feature_key VARCHAR(50) NOT NULL,
    privilege VARCHAR(10) NOT NULL,
    PRIMARY KEY (employee_id, feature_key, privilege)
);

-- 7
CREATE TABLE user_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash CHAR(64),
    device_id VARCHAR(255),
    device_type VARCHAR(30) DEFAULT 'unknown',
    user_agent TEXT,
    ip_address INET,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    full_name VARCHAR(150),
    created_at TIMESTAMP DEFAULT NOW(),
    email VARCHAR(255),
    phone VARCHAR(30),
    address TEXT,
    encrypted_profile TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    cccd_encrypted TEXT,
    email_encrypted TEXT,
    phone_encrypted TEXT,
    address_encrypted TEXT
);

-- 9
CREATE TABLE customer_storage (
    id BIGSERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    quota_mb NUMERIC(14,6) NOT NULL DEFAULT 500 CHECK (quota_mb > 0),
    used_mb NUMERIC(14,6) NOT NULL DEFAULT 0 CHECK (used_mb >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (used_mb <= quota_mb)
);

-- 10
CREATE TABLE vehicles (
    id SERIAL PRIMARY KEY,
    brand VARCHAR(80),
    model VARCHAR(100),
    manufacture_year INTEGER,
    color VARCHAR(50),
    price NUMERIC(15,2),
    status VARCHAR(30) DEFAULT 'available',
    created_at TIMESTAMP DEFAULT NOW(),
    vin VARCHAR(50),
    description TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT vehicles_status_check CHECK (
        UPPER(status) IN ('AVAILABLE', 'RESERVED', 'SOLD', 'INSPECTION',
                          'MAINTENANCE', 'INACTIVE')
    )
);

-- 11
CREATE TABLE accessories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150),
    quantity INTEGER DEFAULT 0,
    price NUMERIC(15,2),
    sku VARCHAR(80),
    stock INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    images JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    vehicle_id INTEGER REFERENCES vehicles(id),
    order_date TIMESTAMP DEFAULT NOW(),
    status VARCHAR(30) DEFAULT 'pending',
    total_amount NUMERIC(15,2) DEFAULT 0,
    note TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    confirmed_by INTEGER REFERENCES users(id),
    confirmed_at TIMESTAMPTZ,
    CONSTRAINT orders_status_check CHECK (
        UPPER(status) IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED')
    )
);

-- 13
CREATE TABLE accessory_orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    accessory_id INTEGER NOT NULL REFERENCES accessories(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    total_amount NUMERIC(15,2) DEFAULT 0,
    note TEXT,
    created_by INTEGER REFERENCES users(id),
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT accessory_orders_status_check CHECK (
        UPPER(status) IN ('PENDING', 'CONFIRMED', 'SHIPPING', 'CANCELLED', 'COMPLETED')
    )
);

-- 14
CREATE TABLE contracts (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    customer_id INTEGER REFERENCES customers(id),
    contract_number VARCHAR(80),
    total_amount NUMERIC(15,2),
    status VARCHAR(30) DEFAULT 'draft',
    security_level_id INTEGER NOT NULL REFERENCES security_levels(id),
    created_at TIMESTAMP DEFAULT NOW(),
    terms TEXT,
    approved_by INTEGER REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    signed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by INTEGER REFERENCES users(id),
    submitted_at TIMESTAMPTZ,
    signed_by INTEGER REFERENCES users(id),
    decision_reason TEXT,
    decision_by INTEGER REFERENCES users(id),
    decision_at TIMESTAMPTZ,
    CONSTRAINT contracts_status_check CHECK (LOWER(status) IN (
        'created', 'draft', 'revision_requested', 'pending_manager', 'approved',
        'pending_director', 'signed', 'rejected', 'cancelled', 'completed'
    ))
);

-- 15
CREATE TABLE contract_workflow_history (
    id BIGSERIAL PRIMARY KEY,
    contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    from_status VARCHAR(40),
    to_status VARCHAR(40) NOT NULL,
    action VARCHAR(40) NOT NULL,
    reason TEXT,
    performed_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16
CREATE TABLE contract_security_level_history (
    id BIGSERIAL PRIMARY KEY,
    contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    old_security_level_id INTEGER REFERENCES security_levels(id),
    new_security_level_id INTEGER NOT NULL REFERENCES security_levels(id),
    changed_by INTEGER NOT NULL REFERENCES users(id),
    reason TEXT NOT NULL CHECK (BTRIM(reason) <> ''),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    contract_id INTEGER REFERENCES contracts(id),
    amount NUMERIC(15,2),
    payment_method VARCHAR(30),
    payment_date TIMESTAMP DEFAULT NOW(),
    status VARCHAR(30),
    method VARCHAR(30),
    reference VARCHAR(100),
    paid_at TIMESTAMPTZ DEFAULT NOW(),
    created_by INTEGER REFERENCES users(id)
);

-- 18
CREATE TABLE inspections (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER REFERENCES vehicles(id),
    contract_id INTEGER REFERENCES contracts(id),
    inspector_id INTEGER REFERENCES users(id),
    result VARCHAR(30),
    note TEXT,
    inspection_date TIMESTAMP DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'pending',
    order_id INTEGER REFERENCES orders(id),
    checklist JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    inspected_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT inspections_result_check CHECK (
        result IN ('PASS', 'FAIL', 'WAITING')
    ),
    CONSTRAINT inspections_vehicle_required CHECK (vehicle_id IS NOT NULL) NOT VALID,
    CONSTRAINT inspections_order_required CHECK (order_id IS NOT NULL) NOT VALID,
    CONSTRAINT inspections_contract_required CHECK (contract_id IS NOT NULL) NOT VALID
);

-- 19
CREATE TABLE inspection_images (
    id SERIAL PRIMARY KEY,
    inspection_id INTEGER REFERENCES inspections(id) ON DELETE CASCADE,
    image_url TEXT,
    url TEXT,
    public_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    size_bytes BIGINT,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL
);

-- 20
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    contract_id INTEGER REFERENCES contracts(id),
    action VARCHAR(50),
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    entity_type VARCHAR(80),
    entity_id TEXT,
    old_values JSONB,
    new_values JSONB,
    ip_address INET
);

-- 21
CREATE TABLE backup_records (
    id SERIAL PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    status VARCHAR(20) NOT NULL,
    size_bytes BIGINT,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22
CREATE TABLE backup_history (
    id BIGSERIAL PRIMARY KEY,
    backup_record_id INTEGER REFERENCES backup_records(id) ON DELETE SET NULL,
    file_name TEXT NOT NULL,
    size BIGINT,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 23
CREATE TABLE backup_settings (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    enabled BOOLEAN NOT NULL,
    hour SMALLINT NOT NULL CHECK (hour BETWEEN 0 AND 23),
    retention_days INTEGER NOT NULL CHECK (retention_days BETWEEN 1 AND 3650),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24
CREATE TABLE monitoring_alert_configs (
    id SERIAL PRIMARY KEY,
    cpu_threshold NUMERIC(5,2) DEFAULT 85,
    memory_threshold NUMERIC(5,2) DEFAULT 85,
    load_threshold NUMERIC(8,2) DEFAULT 5,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    response_time_threshold_ms NUMERIC(10,2) DEFAULT 2000,
    db_pool_threshold NUMERIC(5,2) DEFAULT 80
);

-- 25
CREATE TABLE monitoring_alerts (
    id BIGSERIAL PRIMARY KEY,
    metric VARCHAR(50) NOT NULL,
    measured_value NUMERIC(14,2) NOT NULL,
    threshold_value NUMERIC(14,2) NOT NULL,
    message TEXT NOT NULL,
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'logged',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26
CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL,
    reference_id INTEGER,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Explicit application indexes (primary-key/UNIQUE constraints create their
-- own PostgreSQL indexes automatically and are not redundantly repeated).
CREATE UNIQUE INDEX security_levels_name_unique ON security_levels(name);
CREATE INDEX security_levels_rank_idx ON security_levels(rank);

CREATE UNIQUE INDEX users_email_unique_ci
    ON users (LOWER(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX users_email_lookup_hash_unique
    ON users (email_lookup_hash) WHERE email_lookup_hash IS NOT NULL;
CREATE UNIQUE INDEX users_phone_lookup_hash_unique
    ON users (phone_lookup_hash) WHERE phone_lookup_hash IS NOT NULL;
CREATE UNIQUE INDEX users_db_user_unique_ci
    ON users (LOWER(db_user)) WHERE db_user IS NOT NULL;

CREATE UNIQUE INDEX permission_groups_name_unique_ci ON permission_groups(LOWER(name));
CREATE UNIQUE INDEX employees_user_unique ON employees(user_id);
CREATE UNIQUE INDEX employees_code_unique_ci ON employees(LOWER(employee_code));
CREATE UNIQUE INDEX employees_email_unique_ci ON employees(LOWER(email));
CREATE INDEX employees_permission_group_idx ON employees(permission_group_id);

CREATE INDEX user_sessions_user_active_idx ON user_sessions(user_id, revoked_at);
CREATE INDEX user_sessions_user_device_active_idx
    ON user_sessions(user_id, device_type, revoked_at);

CREATE UNIQUE INDEX vehicles_vin_unique ON vehicles(vin) WHERE vin IS NOT NULL;
CREATE UNIQUE INDEX accessories_sku_unique ON accessories(sku) WHERE sku IS NOT NULL;
CREATE INDEX accessory_orders_customer_idx ON accessory_orders(customer_id);

CREATE UNIQUE INDEX contracts_order_unique ON contracts(order_id);
CREATE UNIQUE INDEX contracts_number_unique ON contracts(contract_number);
CREATE INDEX contract_workflow_history_contract_idx
    ON contract_workflow_history(contract_id, created_at DESC);
CREATE INDEX contract_security_level_history_contract_idx
    ON contract_security_level_history(contract_id, changed_at DESC);

CREATE INDEX audit_logs_entity_idx
    ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX backup_history_created_at_idx ON backup_history(created_at DESC);
CREATE INDEX monitoring_alerts_created_at_idx ON monitoring_alerts(created_at DESC);
CREATE INDEX notifications_user_created_idx ON notifications(user_id, created_at DESC);
CREATE INDEX notifications_user_unread_idx
    ON notifications(user_id, is_read, created_at DESC);

COMMIT;


