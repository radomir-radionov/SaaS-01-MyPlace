-- Public bucket for business portfolio gallery images on owner pages.

INSERT INTO storage.buckets (id, name, public)
VALUES ('business-portfolio-images', 'business-portfolio-images', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY business_portfolio_images_select_public
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'business-portfolio-images');
