-- Bucket y políticas de Storage para imágenes de camisas
INSERT INTO storage.buckets (id, name, public)
VALUES ('productos', 'productos', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DROP POLICY IF EXISTS "Lectura publica de imagenes de productos" ON storage.objects;
CREATE POLICY "Lectura publica de imagenes de productos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'productos');

DROP POLICY IF EXISTS "Solo admin sube imagenes de productos" ON storage.objects;
CREATE POLICY "Solo admin sube imagenes de productos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'productos' AND public.is_admin());

DROP POLICY IF EXISTS "Solo admin actualiza imagenes de productos" ON storage.objects;
CREATE POLICY "Solo admin actualiza imagenes de productos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'productos' AND public.is_admin());

DROP POLICY IF EXISTS "Solo admin elimina imagenes de productos" ON storage.objects;
CREATE POLICY "Solo admin elimina imagenes de productos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'productos' AND public.is_admin());
