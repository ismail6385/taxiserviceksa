-- Payments received for a booking, in parts by different methods, e.g.
--   [{"method":"Cash","amount":500,"date":"2026-12-18","note":"to driver"},
--    {"method":"Bank Transfer","amount":150,"date":"2026-12-18","note":null}]
-- Shown on the invoice and receipt. See lib/payments.ts.
-- Run once in the Supabase SQL Editor (safe to re-run).

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payments jsonb;
