-- Add signature_url column to students table
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS signature_url TEXT;

-- Ensure storage bucket for student-documents exists (created by earlier migration or already exists)
-- Students can update their own signature_url
CREATE POLICY IF NOT EXISTS "Students can update own signature_url"
  ON public.students FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
