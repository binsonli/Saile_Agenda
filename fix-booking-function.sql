-- SAILE RESERVAS | Corrección de función de reserva
-- Ejecutar en Supabase > SQL Editor > New query.
-- Esta versión marca el día como no disponible después de reservar.

CREATE OR REPLACE FUNCTION public.request_booking(
    p_session_date DATE,
    p_model_name TEXT,
    p_instagram TEXT DEFAULT NULL
)
RETURNS TABLE(success BOOLEAN, message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_model_name IS NULL OR LENGTH(TRIM(p_model_name)) < 2
       OR LENGTH(TRIM(p_model_name)) > 80 THEN
        RETURN QUERY SELECT FALSE, 'Ingresá un nombre válido.';
        RETURN;
    END IF;

    IF p_instagram IS NOT NULL AND LENGTH(p_instagram) > 40 THEN
        RETURN QUERY SELECT FALSE, 'El Instagram es demasiado largo.';
        RETURN;
    END IF;

    IF p_session_date < CURRENT_DATE THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha ya pasó.';
        RETURN;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.availability
        WHERE session_date = p_session_date
          AND is_available = TRUE
    ) THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha no está disponible.';
        RETURN;
    END IF;

    INSERT INTO public.bookings (
        session_date, model_name, instagram
    )
    VALUES (
        p_session_date, TRIM(p_model_name), NULLIF(TRIM(p_instagram), '')
    );

    UPDATE public.availability
    SET is_available = FALSE
    WHERE session_date = p_session_date;

    RETURN QUERY SELECT TRUE, 'Solicitud recibida correctamente.';

EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha acaba de ser reservada.';
END;
$$;

GRANT EXECUTE ON FUNCTION public.request_booking(DATE, TEXT, TEXT)
TO anon, authenticated;
