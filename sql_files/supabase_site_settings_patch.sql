-- =============================================================================
-- Hey Youth! Site Settings Singleton Patch (v3.2 - Fitur 6)
-- =============================================================================
-- Jalankan script ini di Supabase Dashboard -> SQL Editor.
-- Membuat tabel singleton public.site_settings (id = 1) untuk pengaturan
-- situs global, banner pengumuman, nomor WhatsApp resmi, dan maintenance mode.

CREATE TABLE IF NOT EXISTS public.site_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    announcement_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    announcement_text_id TEXT NOT NULL DEFAULT '',
    announcement_text_en TEXT NOT NULL DEFAULT '',
    announcement_link TEXT NOT NULL DEFAULT '',
    official_whatsapp TEXT NOT NULL DEFAULT '',
    instagram_url TEXT NOT NULL DEFAULT '',
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Tambahan kolom (idempotent, aman bila tabel sudah dibuat lebih dulu)
ALTER TABLE public.site_settings
    ADD COLUMN IF NOT EXISTS instagram_url TEXT NOT NULL DEFAULT '';

-- Seed row singleton awal (id = 1) secara idempotent
INSERT INTO public.site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- Aktifkan Row Level Security
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Policy SELECT: publik (anon & authenticated) dapat membaca pengaturan situs
DROP POLICY IF EXISTS "Allow public select on site_settings" ON public.site_settings;
CREATE POLICY "Allow public select on site_settings"
    ON public.site_settings
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- Policy UPDATE: hanya pengguna authenticated (CMS) yang dapat mengubah row singleton (id = 1).
-- Catatan: jika menggunakan hardening role admin seperti di supabase_admin_rls_hardening.sql,
-- Anda dapat menambahkan: AND (coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin')
DROP POLICY IF EXISTS "Allow authenticated update on site_settings" ON public.site_settings;
CREATE POLICY "Allow authenticated update on site_settings"
    ON public.site_settings
    FOR UPDATE
    TO authenticated
    USING (id = 1)
    WITH CHECK (id = 1);
