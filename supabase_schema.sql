-- Unsit Database Schema
-- Paste this script into your Supabase SQL Editor to initialize your project tables!

-- 1. Enable UUID Extension if not already done
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing tables if they exist (for a clean start)
DROP TABLE IF EXISTS fitness_goals;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS user_stats;
DROP TABLE IF EXISTS profiles;

-- 3. Create PROFILES Table (holds display preferences and coach settings)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT DEFAULT 'Champion',
  avatar_url TEXT,
  personality_mode TEXT NOT NULL DEFAULT 'funny' CHECK (personality_mode IN ('savage', 'funny', 'calm')),
  alert_threshold INTEGER NOT NULL DEFAULT 50 CHECK (alert_threshold > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create USER STATS Table (main gamified scores)
CREATE TABLE user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  activity_score INTEGER NOT NULL DEFAULT 50 CHECK (activity_score >= 0 AND activity_score <= 100),
  sitting_minutes INTEGER NOT NULL DEFAULT 0 CHECK (sitting_minutes >= 0),
  streak INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  total_breaks INTEGER NOT NULL DEFAULT 0 CHECK (total_breaks >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Create ACTIVITY LOGS Table (chronological log of finished workouts)
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  exercise_name TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 30 CHECK (duration_seconds > 0),
  xp_earned INTEGER NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Create FITNESS GOALS Table (tracked goal metrics)
CREATE TABLE fitness_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  goal_type TEXT NOT NULL DEFAULT 'breaks' CHECK (goal_type IN ('breaks', 'xp', 'exercise')),
  target_count INTEGER NOT NULL DEFAULT 5 CHECK (target_count > 0),
  current_count INTEGER NOT NULL DEFAULT 0 CHECK (current_count >= 0),
  deadline TIMESTAMPTZ,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Add foreign key relations linking to auth.users (if running on Supabase with actual users)
-- In Supabase, auth.users is managed by the system.
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_users FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE user_stats ADD CONSTRAINT fk_stats_users FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE activity_logs ADD CONSTRAINT fk_logs_users FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE fitness_goals ADD CONSTRAINT fk_goals_users FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 8. Setup automatic updated_at trigger mechanisms
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_modtime BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
CREATE TRIGGER update_stats_modtime BEFORE UPDATE ON user_stats FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
CREATE TRIGGER update_goals_modtime BEFORE UPDATE ON fitness_goals FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- 9. Row Level Security (RLS) Configuration
-- Each user must only read and write their own records!
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_goals ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view their own profile." ON profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile." ON profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile." ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User Stats Policies
CREATE POLICY "Users can view their own stats." ON user_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own stats." ON user_stats FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own stats." ON user_stats FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Activity Logs Policies
CREATE POLICY "Users can view their own activity logs." ON activity_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own activity logs." ON activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Fitness Goals Policies
CREATE POLICY "Users can view their own goals." ON fitness_goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own goals." ON fitness_goals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own goals." ON fitness_goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own goals." ON fitness_goals FOR DELETE USING (auth.uid() = user_id);

-- 10. Automatically create user profile and stats on Auth sign up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, alert_threshold)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'display_name', 'Champion'), 50);

  INSERT INTO public.user_stats (user_id, activity_score, sitting_minutes, streak, xp, level, total_breaks)
  VALUES (new.id, 100, 0, 0, 0, 1, 0);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
