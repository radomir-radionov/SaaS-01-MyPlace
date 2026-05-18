-- Rename catalog table goods → products (data, constraints, and grants preserved).
ALTER TABLE IF EXISTS public.goods RENAME TO products;
