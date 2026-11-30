-- Ejecutar en Supabase > SQL Editor.
CREATE TABLE IF NOT EXISTS public.admin_users (
 user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_saile_admin()
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id=(SELECT auth.uid())); $$;
REVOKE ALL ON FUNCTION public.is_saile_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_saile_admin() TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.availability_id_seq TO authenticated;
GRANT SELECT, DELETE ON public.bookings TO authenticated;

DROP POLICY IF EXISTS "Saile admin can view all availability" ON public.availability;
CREATE POLICY "Saile admin can view all availability" ON public.availability
 FOR SELECT TO authenticated USING (public.is_saile_admin());
DROP POLICY IF EXISTS "Saile admin can insert availability" ON public.availability;
CREATE POLICY "Saile admin can insert availability" ON public.availability
 FOR INSERT TO authenticated WITH CHECK (public.is_saile_admin());
DROP POLICY IF EXISTS "Saile admin can update availability" ON public.availability;
CREATE POLICY "Saile admin can update availability" ON public.availability
 FOR UPDATE TO authenticated USING (public.is_saile_admin()) WITH CHECK (public.is_saile_admin());
DROP POLICY IF EXISTS "Saile admin can delete availability" ON public.availability;
CREATE POLICY "Saile admin can delete availability" ON public.availability
 FOR DELETE TO authenticated USING (public.is_saile_admin());
DROP POLICY IF EXISTS "Saile admin can view bookings" ON public.bookings;
CREATE POLICY "Saile admin can view bookings" ON public.bookings
 FOR SELECT TO authenticated USING (public.is_saile_admin());
DROP POLICY IF EXISTS "Saile admin can delete bookings" ON public.bookings;
CREATE POLICY "Saile admin can delete bookings" ON public.bookings
 FOR DELETE TO authenticated USING (public.is_saile_admin());

-- Después de crear el usuario en Authentication > Users > Add user:
-- INSERT INTO public.admin_users (user_id) VALUES ('PEGAR_UUID_REAL');
