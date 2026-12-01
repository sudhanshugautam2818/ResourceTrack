CREATE TABLE departments (
    id UUID PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    location VARCHAR(120)
);

CREATE TABLE assets (
    id UUID PRIMARY KEY,
    asset_tag VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    serial_number VARCHAR(80),
    department_id UUID REFERENCES departments(id),
    purchase_date DATE,
    status VARCHAR(20) NOT NULL
);

CREATE TABLE inventory_items (
    id UUID PRIMARY KEY,
    sku VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    quantity_on_hand INTEGER NOT NULL CHECK (quantity_on_hand >= 0),
    reorder_level INTEGER NOT NULL CHECK (reorder_level >= 0),
    unit VARCHAR(40)
);

CREATE TABLE purchase_requests (
    id UUID PRIMARY KEY,
    request_number VARCHAR(40) NOT NULL UNIQUE,
    item_name VARCHAR(120) NOT NULL,
    requested_by VARCHAR(80) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    justification VARCHAR(500),
    status VARCHAR(20) NOT NULL,
    requested_on DATE NOT NULL
);

CREATE TABLE maintenance_records (
    id UUID PRIMARY KEY,
    ticket_number VARCHAR(40) NOT NULL UNIQUE,
    asset_id UUID NOT NULL REFERENCES assets(id),
    issue VARCHAR(500) NOT NULL,
    reported_by VARCHAR(80) NOT NULL,
    status VARCHAR(20) NOT NULL,
    reported_on DATE NOT NULL,
    completed_on DATE,
    CONSTRAINT maintenance_completion_after_report CHECK (completed_on IS NULL OR completed_on >= reported_on)
);
