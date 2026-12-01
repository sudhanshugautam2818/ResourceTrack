INSERT INTO departments (id, name, code, location) VALUES
    ('10000000-0000-4000-8000-000000000001', 'Engineering', 'ENG', 'Pune'),
    ('10000000-0000-4000-8000-000000000002', 'Product Design', 'DESIGN', 'Bengaluru'),
    ('10000000-0000-4000-8000-000000000003', 'People & Culture', 'PEOPLE', 'Pune');

INSERT INTO assets (id, asset_tag, name, category, serial_number, department_id, purchase_date, status) VALUES
    ('20000000-0000-4000-8000-000000000001', 'AST-2026-001', 'Demo MacBook Pro 14', 'Computer', 'DEMO-MBP-001', '10000000-0000-4000-8000-000000000002', '2026-01-15', 'ASSIGNED'),
    ('20000000-0000-4000-8000-000000000002', 'AST-2026-002', 'Demo UltraSharp Monitor', 'Monitor', 'DEMO-MON-002', '10000000-0000-4000-8000-000000000001', '2026-02-12', 'AVAILABLE'),
    ('20000000-0000-4000-8000-000000000003', 'AST-2026-003', 'Demo Office Chair', 'Furniture', 'DEMO-CHR-003', '10000000-0000-4000-8000-000000000003', '2025-11-04', 'MAINTENANCE');

INSERT INTO inventory_items (id, sku, name, quantity_on_hand, reorder_level, unit) VALUES
    ('30000000-0000-4000-8000-000000000001', 'SUP-USB-C-001', 'USB-C cable', 18, 5, 'pieces'),
    ('30000000-0000-4000-8000-000000000002', 'SUP-NOTE-002', 'A5 notebook', 42, 10, 'pieces');

INSERT INTO purchase_requests (id, request_number, item_name, requested_by, quantity, justification, status, requested_on) VALUES
    ('40000000-0000-4000-8000-000000000001', 'PR-2026-001', 'Laptop stand', 'Aarav Demo', 3, 'Ergonomic desk setup for the design team', 'PENDING', '2026-03-02');

INSERT INTO maintenance_records (id, ticket_number, asset_id, issue, reported_by, status, reported_on, completed_on) VALUES
    ('50000000-0000-4000-8000-000000000001', 'MT-2026-001', '20000000-0000-4000-8000-000000000003', 'Demo chair needs a caster replacement', 'Mira Demo', 'OPEN', '2026-03-05', NULL);
