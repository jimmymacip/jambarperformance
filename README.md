# Jambar Performance

Session follow-up dashboard for Jambar Team Building participants. Lets people track observations and notes against their action points after a facilitated session.

## Tech stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend/Auth/Database:** Supabase (magic link + Google sign-in)
- **Hosting:** Vercel or Netlify (free tier)

## Getting started

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project, and grab your:
- Project URL (e.g. `https://abc123.supabase.co`)
- Anon/public API key

### 2. Set up the database

Open the SQL Editor in your Supabase dashboard and run the contents of `supabase/schema.sql`. This creates all tables and row-level security policies.

### 3. Configure authentication

In your Supabase dashboard under Authentication > Providers:

**Magic link (enabled by default):**
- Under URL Configuration, add your site URL (e.g. `http://localhost:5173` for local dev)

**Google sign-in (optional):**
- Enable the Google provider
- Add your Google OAuth client ID and secret ([create one here](https://console.cloud.google.com/apis/credentials))
- Add the Supabase callback URL to your Google OAuth config

### 4. Set up environment variables

```bash
cp .env.example .env
```

Fill in your Supabase URL and anon key in the `.env` file.

### 5. Install and run

```bash
npm install
npm run dev
```

The app will be running at `http://localhost:5173`.

## How it works

1. **You (admin)** create sessions and action points via Supabase (or a future admin panel)
2. **Participants** sign in with email magic link or Google
3. They see their assigned sessions, expand action points, and log observations
4. Each participant's notes are private (row-level security ensures they only see their own)

## Deploying to Vercel

1. Push the repo to GitHub
2. Go to [vercel.com](https://vercel.com), import the repo
3. Add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables
4. Deploy

## Project structure

```
jambarperformance/
  public/            Static assets
  src/
    components/      Shared components
    lib/
      supabase.js    Supabase client
      AuthContext.jsx Auth provider + hooks
    pages/
      LoginPage.jsx      Magic link + Google sign-in
      SessionsPage.jsx   List of user's sessions
      DashboardPage.jsx  Action points + observations
    App.jsx          Routes and layout
    main.jsx         Entry point
  supabase/
    schema.sql       Database tables + RLS policies
```
