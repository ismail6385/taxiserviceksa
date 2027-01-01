-- Group bookings: one client, many transfers on different dates (e.g. a film
-- crew or event team). Run once in Supabase > SQL Editor.
--
-- The group holds the client, the money (discount, extra lines, VAT, payments)
-- and one invoice/receipt. Each transfer stays a normal booking (own date,
-- driver, status, reminders) linked by bookings.group_id.
--
-- No browser policy on purpose: the table is only read and written by the
-- admin API routes (service role, admin-checked), never straight from the browser.

CREATE TABLE IF NOT EXISTS booking_groups (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name            text NOT NULL,
    company         text,
    customer_name   text,
    customer_email  text,
    cc_emails       text,           -- extra reminder recipients, comma separated
    customer_phone  text,
    currency        text NOT NULL DEFAULT 'SAR',
    discount_amount numeric(12,2) NOT NULL DEFAULT 0,
    discount_label  text,
    extra_lines     jsonb,          -- [{ "label": "...", "amount": 100 }]
    vat_added       boolean NOT NULL DEFAULT false,
    payments        jsonb,          -- same shape as bookings.payments
    status          text NOT NULL DEFAULT 'pending',
    notes           text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE booking_groups ENABLE ROW LEVEL SECURITY;

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES booking_groups(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_group_id ON bookings(group_id);
