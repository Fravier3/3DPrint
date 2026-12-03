CREATE TABLE public.print3d_catalog (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,90}$'),
  entry jsonb NOT NULL CHECK (
    jsonb_typeof(entry) = 'object' AND entry ? 'id' AND entry->>'id' = id
    AND jsonb_typeof(entry->'name') = 'string'
    AND jsonb_typeof(entry->'source') = 'string'
    AND octet_length(entry::text) <= 8192
  ),
  added_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX print3d_catalog_added_idx ON public.print3d_catalog(added_at DESC);
ALTER TABLE public.print3d_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.print3d_catalog FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.print3d_catalog TO anon, authenticated;
CREATE POLICY print3d_public_read ON public.print3d_catalog
  FOR SELECT TO anon, authenticated USING (true);
