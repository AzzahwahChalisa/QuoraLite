-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- QUESTIONS TABLE
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ANSWERS TABLE
CREATE TABLE IF NOT EXISTS public.answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- TAGS TABLE
CREATE TABLE IF NOT EXISTS public.tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL
);

-- QUESTION_TAGS TABLE (Many-to-Many relationship)
CREATE TABLE IF NOT EXISTS public.question_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    tag_id UUID REFERENCES public.tags(id) ON DELETE CASCADE NOT NULL,
    UNIQUE(question_id, tag_id)
);

-- VOTES TABLE
CREATE TABLE IF NOT EXISTS public.votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_type TEXT CHECK (target_type IN ('question', 'answer')) NOT NULL,
    target_id UUID NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    vote_value INTEGER CHECK (vote_value IN (1, -1)) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(target_type, target_id, user_id)
);

-- VIEW FOR QUESTION SCORES
CREATE OR REPLACE VIEW public.question_scores AS
SELECT 
    q.id AS question_id, 
    COALESCE(SUM(v.vote_value), 0)::INTEGER AS score
FROM public.questions q
LEFT JOIN public.votes v ON q.id = v.target_id AND v.target_type = 'question'
GROUP BY q.id;

-- VIEW FOR ANSWER SCORES
CREATE OR REPLACE VIEW public.answer_scores AS
SELECT 
    a.id AS answer_id, 
    COALESCE(SUM(v.vote_value), 0)::INTEGER AS score
FROM public.answers a
LEFT JOIN public.votes v ON a.id = v.target_id AND v.target_type = 'answer'
GROUP BY a.id;

-- COMBINED DETAILED QUESTIONS VIEW
CREATE OR REPLACE VIEW public.detailed_questions AS
SELECT
    q.id,
    q.title,
    q.description,
    q.image_url,
    q.created_at,
    q.user_id,
    p.username,
    p.full_name,
    p.avatar_url,
    COALESCE(s.score, 0)::INTEGER AS score
FROM public.questions q
JOIN public.profiles p ON q.user_id = p.id
LEFT JOIN public.question_scores s ON q.id = s.question_id;

-- COMBINED DETAILED ANSWERS VIEW
CREATE OR REPLACE VIEW public.detailed_answers AS
SELECT
    a.id,
    a.question_id,
    a.content,
    a.image_url,
    a.created_at,
    a.user_id,
    p.username,
    p.full_name,
    p.avatar_url,
    COALESCE(s.score, 0)::INTEGER AS score
FROM public.answers a
JOIN public.profiles p ON a.user_id = p.id
LEFT JOIN public.answer_scores s ON a.id = s.answer_id;

-- ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- RLS POLICIES FOR PROFILES
CREATE POLICY "Allow public read access to profiles" ON public.profiles
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow users to update their own profile" ON public.profiles
    FOR UPDATE TO authenticated USING (auth.uid() = id);

-- RLS POLICIES FOR QUESTIONS
CREATE POLICY "Allow public read access to questions" ON public.questions
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to insert questions" ON public.questions
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow owners to update their own questions" ON public.questions
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Allow owners to delete their own questions" ON public.questions
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS POLICIES FOR ANSWERS
CREATE POLICY "Allow public read access to answers" ON public.answers
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to insert answers" ON public.answers
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow owners to update their own answers" ON public.answers
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Allow owners to delete their own answers" ON public.answers
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS POLICIES FOR TAGS
CREATE POLICY "Allow public read access to tags" ON public.tags
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to insert tags" ON public.tags
    FOR INSERT TO authenticated WITH CHECK (true);

-- RLS POLICIES FOR QUESTION_TAGS
CREATE POLICY "Allow public read access to question_tags" ON public.question_tags
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to insert question_tags" ON public.question_tags
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow question owners to delete question_tags" ON public.question_tags
    FOR DELETE TO authenticated USING (
        EXISTS (
            SELECT 1 FROM public.questions 
            WHERE questions.id = question_tags.question_id 
            AND questions.user_id = auth.uid()
        )
    );

-- RLS POLICIES FOR VOTES
CREATE POLICY "Allow public read access to votes" ON public.votes
    FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to insert votes" ON public.votes
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow owners to update their own votes" ON public.votes
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Allow owners to delete their own votes" ON public.votes
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- PROFILE TRIGGER ON SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username, full_name, avatar_url)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'username', 'user_' || SUBSTR(new.id::text, 1, 8)),
        COALESCE(new.raw_user_meta_data->>'full_name', 'QueryHub User'),
        COALESCE(new.raw_user_meta_data->>'avatar_url', 'https://api.dicebear.com/7.x/bottts/svg?seed=' || new.id)
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) VALUES ('question-images', 'question-images', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('answer-images', 'answer-images', true) ON CONFLICT (id) DO NOTHING;

-- STORAGE POLICIES
CREATE POLICY "Allow public read storage" ON storage.objects
    FOR SELECT TO public USING (bucket_id = 'question-images' OR bucket_id = 'answer-images');

CREATE POLICY "Allow auth upload storage" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'question-images' OR bucket_id = 'answer-images');

CREATE POLICY "Allow owner update storage" ON storage.objects
    FOR UPDATE TO authenticated USING (auth.uid() = owner);

CREATE POLICY "Allow owner delete storage" ON storage.objects
    FOR DELETE TO authenticated USING (auth.uid() = owner);
