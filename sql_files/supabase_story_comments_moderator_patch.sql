-- Feature [v3.2 - ARIEF] — Moderator access for story_comments
-- Adapted to the existing schema in sql_files/supabase_field_stories_interactions_patch.sql:
--   story_comments.story_id is bigint REFERENCES field_stories(id) ON DELETE CASCADE
--   (not field_story_id/uuid as in the v3.2 spec PDF), author_name varchar(80),
--   comment_text varchar(1000). Visitor submissions stay RPC-only via
--   submit_story_comment(); no anon INSERT policy is added here.
-- Idempotent: safe to re-run. Existing rows are untouched by the NOT VALID checks.

BEGIN;

ALTER TABLE public.story_comments ENABLE ROW LEVEL SECURITY;

-- Authenticated moderators (CMS admins) can read, approve/hide, and delete all comments.
DROP POLICY IF EXISTS "Admin dapat membaca semua komentar" ON public.story_comments;
CREATE POLICY "Admin dapat membaca semua komentar" ON public.story_comments
    FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admin dapat memperbarui komentar" ON public.story_comments;
CREATE POLICY "Admin dapat memperbarui komentar" ON public.story_comments
    FOR UPDATE TO authenticated
    USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admin dapat menghapus komentar" ON public.story_comments;
CREATE POLICY "Admin dapat menghapus komentar" ON public.story_comments
    FOR DELETE TO authenticated
    USING (true);

-- Grants (anon SELECT on approved rows already granted by the interactions patch).
GRANT SELECT, DELETE ON TABLE public.story_comments TO authenticated;
GRANT UPDATE (is_approved) ON TABLE public.story_comments TO authenticated;

-- Minimum trimmed lengths for new writes only; existing rows untouched.
ALTER TABLE public.story_comments
    DROP CONSTRAINT IF EXISTS story_comments_author_min_len;
ALTER TABLE public.story_comments
    ADD CONSTRAINT story_comments_author_min_len
    CHECK (char_length(btrim(author_name)) >= 2) NOT VALID;

ALTER TABLE public.story_comments
    DROP CONSTRAINT IF EXISTS story_comments_comment_min_len;
ALTER TABLE public.story_comments
    ADD CONSTRAINT story_comments_comment_min_len
    CHECK (char_length(btrim(comment_text)) >= 3) NOT VALID;

COMMIT;
