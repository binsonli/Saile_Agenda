-- SaileReservas: permite mostrar en el calendario qué fechas ya fueron reservadas,
-- sin exponer nombres ni cuentas de Instagram.

CREATE OR REPLACE FUNCTION public.get_public_booked_dates(
  p_start date,
  p_end date
)
RETURNS TABLE(session_date date)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT b.session_date
  FROM public.bookings AS b
  WHERE b.session_date BETWEEN p_start AND p_end
  ORDER BY b.session_date;
$$;

REVOKE ALL ON FUNCTION public.get_public_booked_dates(date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_booked_dates(date, date) TO anon, authenticated;
