-- Shops table: Core shop information
CREATE TABLE shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    logo TEXT,
    owner_id TEXT NOT NULL,
    phone VARCHAR(8) CHECK (phone ~ '^[0-9]{8}$'),
    connect_account_id TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for shops
CREATE INDEX idx_shops_slug ON shops(slug);
CREATE INDEX idx_shops_owner_id ON shops(owner_id);