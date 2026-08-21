# Swachh Nagar — Supabase Setup Guide
# SIH 2025 | Team: The Black Pearl

## Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → Sign in with GitHub
2. Click **New Project**
3. Name: `swachh-nagar-sih2025`
4. Database Password: Choose a strong password and save it
5. Region: **Southeast Asia (Singapore)** ← closest to India
6. Click **Create new project** (takes ~2 minutes)

---

## Step 2: Run the Database Migration

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click **New query**
3. Open the file: `supabase/migrations/001_initial_schema.sql`
4. Copy the entire contents and paste into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)
6. Verify: you should see "Success. No rows returned."

### Verify Tables Were Created
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```
Expected output: `comments`, `profiles`, `reports`, `upvotes`

---

## Step 3: Verify Storage Buckets

1. Go to **Storage** in the left sidebar
2. You should see two buckets:
   - `report-images` (public)
   - `voice-notes` (public)

If buckets are missing, run this in SQL Editor:
```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('report-images', 'report-images', true, 10485760, 
   ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']),
  ('voice-notes', 'voice-notes', true, 5242880, 
   ARRAY['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg'])
ON CONFLICT (id) DO NOTHING;
```

---

## Step 4: Get Your API Keys

1. Go to **Settings** → **API** (left sidebar)
2. Copy these two values:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`

---

## Step 5: Configure Your .env File

Edit `.env` in the project root:
```
VITE_SUPABASE_URL=https://your-actual-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...your-actual-key
```

---

## Step 6: Restart Dev Server

```bash
npm run dev
```

Open the browser console — you should NOT see the yellow warning about Supabase not being configured.

---

## Step 7: Seed Demo Data (Optional but Recommended)

In Supabase SQL Editor, uncomment and run the `SECTION 6: SEED DATA` block at 
the bottom of `supabase/migrations/001_initial_schema.sql`.

This pre-populates 5 realistic Siliguri reports so the home screen is not empty during the demo.

---

## Verify Connection (Quick Test)

After setting env vars and restarting, open browser DevTools → Console and run:
```javascript
// This should return { data: [], error: null } or your seeded reports
const { data, error } = await window.__supabase?.from('reports').select('id, title').limit(3)
console.log(data, error)
```

Or check Supabase Dashboard → **Table Editor** → `reports` to see if data is being written.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Missing Supabase environment variables" warning | Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env |
| Tables not showing in Table Editor | Re-run the SQL migration in SQL Editor |
| RLS blocking reads | Ensure `reports_select_public` policy exists |
| Storage bucket not found | Run the bucket INSERT SQL in SQL Editor |
| Auth not working | Check that Email auth is enabled in Authentication → Providers |

---

## Enable Email Authentication

1. Go to **Authentication** → **Providers**
2. Ensure **Email** is enabled (it is by default)
3. For the hackathon demo, disable "Confirm email" so users can sign up instantly:
   - **Authentication** → **Settings** → toggle off "Enable email confirmations"
