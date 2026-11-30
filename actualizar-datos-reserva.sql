-- SAILE iE | Datos adicionales para las reservas
-- Ejecutar UNA SOLA VEZ en Supabase > SQL Editor > New query.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS reservation_type TEXT,
  ADD COLUMN IF NOT EXISTS time_slot TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE OR REPLACE FUNCTION public.request_booking(
    p_session_date DATE,
    p_model_name TEXT,
    p_instagram TEXT DEFAULT NULL,
    p_reservation_type TEXT DEFAULT NULL,
    p_time_slot TEXT DEFAULT NULL,
    p_notes TEXT DEFAULT NULL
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
    IF p_reservation_type IS NULL OR p_reservation_type NOT IN (
        'Sesión fotográfica', 'Sesión videográfica', 'Creación de contenido',
        'Evento social', 'Evento institucional o empresarial', 'Otro'
    ) THEN
        RETURN QUERY SELECT FALSE, 'Elegí un tipo de reserva válido.';
        RETURN;
    END IF;
    IF p_time_slot IS NULL OR p_time_slot NOT IN ('Mañana', 'Tarde', 'Noche', 'A coordinar') THEN
        RETURN QUERY SELECT FALSE, 'Elegí un turno válido.';
        RETURN;
    END IF;
    IF p_notes IS NOT NULL AND LENGTH(p_notes) > 1200 THEN
        RETURN QUERY SELECT FALSE, 'Las anotaciones no pueden superar los 1200 caracteres.';
        RETURN;
    END IF;
    IF p_session_date < CURRENT_DATE THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha ya pasó.';
        RETURN;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.availability
        WHERE session_date = p_session_date AND is_available = TRUE
    ) THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha no está disponible.';
        RETURN;
    END IF;

    INSERT INTO public.bookings (
        session_date, model_name, instagram, reservation_type, time_slot, notes
    ) VALUES (
        p_session_date, TRIM(p_model_name), NULLIF(TRIM(p_instagram), ''),
        p_reservation_type, p_time_slot, NULLIF(TRIM(p_notes), '')
    );
    UPDATE public.availability SET is_available = FALSE WHERE session_date = p_session_date;
    RETURN QUERY SELECT TRUE, 'Solicitud recibida correctamente.';
EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT FALSE, 'Esa fecha acaba de ser reservada.';
END;
$$;

-- Retirar la firma anterior: el formulario actualizado llama a la de seis parámetros.
DROP FUNCTION IF EXISTS public.request_booking(DATE, TEXT, TEXT);
GRANT EXECUTE ON FUNCTION public.request_booking(DATE, TEXT, TEXT, TEXT, TEXT, TEXT)
TO anon, authenticated;
