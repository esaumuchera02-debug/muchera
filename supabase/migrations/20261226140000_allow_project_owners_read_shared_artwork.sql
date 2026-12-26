-- Allow a project's owner to open artwork proofs explicitly shared for review.
-- The existing project-deliveries policy only covers paths listed in delivery_files;
-- artwork proofs are tracked separately in project_artwork_reviews.
CREATE POLICY "Project owners read shared artwork proofs"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'project-deliveries'
  AND EXISTS (
    SELECT 1
    FROM public.project_artwork_reviews r
    JOIN public.client_projects p ON p.id = r.project_id
    WHERE p.user_id = (SELECT auth.uid())
      AND r.file_path = name
  )
);
