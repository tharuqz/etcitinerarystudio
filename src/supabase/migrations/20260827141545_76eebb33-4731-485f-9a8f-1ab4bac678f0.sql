CREATE TABLE public.day_library (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  overnight TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.day_library TO authenticated;
GRANT ALL ON public.day_library TO service_role;

ALTER TABLE public.day_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own day library"
ON public.day_library FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX day_library_user_order_idx ON public.day_library (user_id, sort_order, created_at);

CREATE TRIGGER update_day_library_updated_at
BEFORE UPDATE ON public.day_library
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();