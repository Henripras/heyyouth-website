-- =============================================================================
-- Hey Youth! Site Settings — Instagram URL Patch (v3.2)
-- =============================================================================
-- Jalankan script ini di Supabase Dashboard -> SQL Editor JIKA tabel
-- public.site_settings sudah dibuat sebelumnya (sebelum kolom instagram_url ada).
-- Idempotent: aman dijalankan berulang.

BEGIN;

ALTER TABLE public.site_settings
    ADD COLUMN IF NOT EXISTS instagram_url TEXT NOT NULL DEFAULT '';

-- Refresh schema cache PostgREST agar kolom baru langsung dikenali API.
NOTIFY pgrst, 'reload schema';

COMMIT;
