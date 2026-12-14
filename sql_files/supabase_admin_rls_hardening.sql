-- Hey Youth! Admin RLS hardening
-- Requires the Supabase Auth account's app_metadata.role to equal 'admin'.
-- Set with: supabase.auth.admin.updateUserById(user_id, { app_metadata: { role: 'admin' } })

ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.about_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sd_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_settings ENABLE ROW LEVEL SECURITY;

-- Volunteer registrations: public submission only.
DROP POLICY IF EXISTS "Allow public select on volunteers" ON public.volunteers;
DROP POLICY IF EXISTS "Allow public update on volunteers" ON public.volunteers;
DROP POLICY IF EXISTS "Allow public delete on volunteers" ON public.volunteers;
DROP POLICY IF EXISTS "Allow authenticated full access on volunteers" ON public.volunteers;
CREATE POLICY "Admin read volunteers" ON public.volunteers FOR SELECT TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin update volunteers" ON public.volunteers FOR UPDATE TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin delete volunteers" ON public.volunteers FOR DELETE TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

-- Registration PII: public insert only; admin read/update/delete.
DROP POLICY IF EXISTS "Allow admin operations on event_registrations" ON public.event_registrations;
CREATE POLICY "Admin operations on event_registrations" ON public.event_registrations FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin operations on teacher_registrations" ON public.teacher_registrations;
CREATE POLICY "Admin operations on teacher_registrations" ON public.teacher_registrations FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

-- Admin audit log.
DROP POLICY IF EXISTS "Allow authenticated insert on admin_logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Allow authenticated select on admin_logs" ON public.admin_logs;
DROP POLICY IF EXISTS "Allow authenticated delete on admin_logs" ON public.admin_logs;
CREATE POLICY "Admin insert admin_logs" ON public.admin_logs FOR INSERT TO authenticated
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin select admin_logs" ON public.admin_logs FOR SELECT TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin delete admin_logs" ON public.admin_logs FOR DELETE TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

-- Master CMS data: public content remains readable, only app_metadata admins can write.
DROP POLICY IF EXISTS "Allow admin write operations on testimonials" ON public.testimonials;
CREATE POLICY "Admin write testimonials" ON public.testimonials FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on faqs" ON public.faqs;
CREATE POLICY "Admin write faqs" ON public.faqs FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on locations" ON public.locations;
CREATE POLICY "Admin write locations" ON public.locations FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on partners" ON public.partners;
CREATE POLICY "Admin write partners" ON public.partners FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on team_members" ON public.team_members;
CREATE POLICY "Admin write team_members" ON public.team_members FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on activities" ON public.activities;
CREATE POLICY "Admin write activities" ON public.activities FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on podcasts" ON public.podcasts;
CREATE POLICY "Admin write podcasts" ON public.podcasts FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on donation_settings" ON public.donation_settings;
CREATE POLICY "Admin write donation_settings" ON public.donation_settings FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on about_settings" ON public.about_settings;
CREATE POLICY "Admin write about_settings" ON public.about_settings FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on sd_categories" ON public.sd_categories;
CREATE POLICY "Admin write sd_categories" ON public.sd_categories FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin write operations on teacher_classes" ON public.teacher_classes;
CREATE POLICY "Admin write teacher_classes" ON public.teacher_classes FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

-- CMS field stories and events/certificate settings.
DROP POLICY IF EXISTS "Allow authenticated insert on field_stories" ON public.field_stories;
DROP POLICY IF EXISTS "Allow authenticated update on field_stories" ON public.field_stories;
DROP POLICY IF EXISTS "Allow authenticated delete on field_stories" ON public.field_stories;
CREATE POLICY "Admin insert field_stories" ON public.field_stories FOR INSERT TO authenticated
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin update field_stories" ON public.field_stories FOR UPDATE TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
CREATE POLICY "Admin delete field_stories" ON public.field_stories FOR DELETE TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin all on events" ON public.events;
CREATE POLICY "Admin write events" ON public.events FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));

DROP POLICY IF EXISTS "Allow admin all on certificate_settings" ON public.certificate_settings;
CREATE POLICY "Admin write certificate_settings" ON public.certificate_settings FOR ALL TO authenticated
USING ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'))
WITH CHECK ((coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'));
