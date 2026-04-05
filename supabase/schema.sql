-- Jambar Performance: Database Schema
-- Run this in the Supabase SQL Editor (supabase.com > your project > SQL Editor)

-- 1. Sessions table
-- Each Jambar facilitation session gets a record here.
-- Created by an admin (James/Barbara), shared with participants via a link.
create table public.sessions (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now() not null
);

-- 2. Action points table
-- The follow-up items assigned during a session.
create table public.action_points (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.sessions(id) on delete cascade not null,
  text text not null,
  sort_order integer default 0,
  created_at timestamptz default now() not null
);

-- 3. Observations table
-- Notes that participants log against each action point.
create table public.observations (
  id uuid default gen_random_uuid() primary key,
  action_point_id uuid references public.action_points(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  text text not null,
  created_at timestamptz default now() not null
);

-- 4. Session participants table
-- Links users to the sessions they are part of.
create table public.session_participants (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.sessions(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  joined_at timestamptz default now() not null,
  unique (session_id, user_id)
);

-- ============================================================
-- Row Level Security (RLS)
-- Each participant can only see/edit their own observations.
-- They can view action points and session info for sessions they belong to.
-- ============================================================

alter table public.sessions enable row level security;
alter table public.action_points enable row level security;
alter table public.observations enable row level security;
alter table public.session_participants enable row level security;

-- Sessions: participants can view sessions they belong to
create policy "Users can view their sessions"
  on public.sessions for select
  using (
    id in (
      select session_id from public.session_participants
      where user_id = auth.uid()
    )
    or created_by = auth.uid()
  );

-- Sessions: only creator can insert
create policy "Admins can create sessions"
  on public.sessions for insert
  with check (created_by = auth.uid());

-- Action points: visible to session participants
create policy "Participants can view action points"
  on public.action_points for select
  using (
    session_id in (
      select session_id from public.session_participants
      where user_id = auth.uid()
    )
    or session_id in (
      select id from public.sessions
      where created_by = auth.uid()
    )
  );

-- Action points: only session creator can manage
create policy "Admins can manage action points"
  on public.action_points for insert
  with check (
    session_id in (
      select id from public.sessions
      where created_by = auth.uid()
    )
  );

-- Observations: users can only see their own
create policy "Users can view own observations"
  on public.observations for select
  using (user_id = auth.uid());

-- Observations: users can only create their own
create policy "Users can create own observations"
  on public.observations for insert
  with check (user_id = auth.uid());

-- Observations: users can only delete their own
create policy "Users can delete own observations"
  on public.observations for delete
  using (user_id = auth.uid());

-- Session participants: users can see their own memberships
create policy "Users can view own participation"
  on public.session_participants for select
  using (user_id = auth.uid());

-- Session participants: session creator can add participants
create policy "Admins can add participants"
  on public.session_participants for insert
  with check (
    session_id in (
      select id from public.sessions
      where created_by = auth.uid()
    )
    or user_id = auth.uid()
  );
