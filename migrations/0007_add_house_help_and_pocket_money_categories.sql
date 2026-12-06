-- Migration 0007: Add House Help and Pocket Money categories

INSERT OR IGNORE INTO categories (id, name, icon) VALUES
    ('house_help', 'House Help', '🧹'),
    ('pocket_money', 'Pocket Money', '👛');
