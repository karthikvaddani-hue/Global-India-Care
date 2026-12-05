# Global India Care — Backend + Database

Stack: **static site + Vercel Serverless Functions (`/api`) + Supabase Postgres** (all have free tiers).

```
public/index.html    ← your website (now talks to the API)
public/admin.html    ← admin dashboard  (/admin.html)
api/doctors.js       GET  /api/doctors
api/slots.js         GET  /api/slots?doctor_id=4&date=2026-12-07
api/appointments.js  POST /api/appointments   |  GET /api/appointments?code=..&phone=..
api/cancel.js        POST /api/cancel
api/admin.js         GET/PATCH /api/admin   (needs x-admin-key)
supabase/schema.sql  ← database tables + sample doctors
```

## Steps

### 1. Create the database (Supabase)
1. Sign up at https://supabase.com → **New project** (choose region *Mumbai / ap-south-1*, set a DB password).
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, click **Run**.
3. Check **Table Editor**: `doctors` (12 rows) and `appointments` (empty) should exist.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** key (secret!) → `SUPABASE_SERVICE_KEY`

### 2. Put the code on GitHub
```bash
cd global-india-care
git init && git add . && git commit -m "Global India Care"
# create an empty repo on github.com, then:
git remote add origin https://github.com/YOUR-USER/global-india-care.git
git push -u origin main
```
(`.env` files are git-ignored — never commit secrets.)

### 3. Deploy on Vercel
1. https://vercel.com → **Add New → Project** → import the GitHub repo (replace your old HTML-only deployment, or reuse that project and point it to this repo).
2. Framework preset: **Other**. Leave build settings empty. Vercel serves `public/` and turns `api/*.js` into endpoints.
3. **Settings → Environment Variables** (add for Production + Preview):
   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_SERVICE_KEY` | your service_role key |
   | `ADMIN_KEY` | a long random password (16+ chars) |
4. **Deploy** (or Redeploy after adding variables).

### 4. Test
- Open `https://YOUR-SITE.vercel.app/api/doctors` → should show JSON doctors.
- Book an appointment on the site → check Supabase **Table Editor → appointments**.
- Try booking the same doctor/date/time again → "slot was just taken".
- Open `/admin.html`, enter `ADMIN_KEY` → see bookings, change status (pending → confirmed…).

### Run locally (optional)
```bash
npm i -g vercel
npm install
cp .env.example .env.local   # fill the 3 values
vercel dev                   # http://localhost:3000
```

## Before real patients use it
- Replace sample doctors with **real, verified practitioners** (fill `license_no`, set `verified = true`). Edit in Supabase Table Editor.
- Add **SMS/WhatsApp/email confirmation** (e.g. MSG91, Twilio, Resend) inside `api/appointments.js` after the insert.
- Add **phone OTP** so people can't book/cancel with someone else's number.
- Add **payments** (Razorpay) and a **video room** (Daily, Jitsi, Twilio, or Agora).
- Add rate limiting / CAPTCHA (Cloudflare Turnstile) on booking.
- Health data is sensitive: add a Privacy Policy & consent, follow India's DPDP Act and the Telemedicine Practice Guidelines; don't log patient details.
- Keep the service_role key server-side only (it already is — it is never sent to the browser).
