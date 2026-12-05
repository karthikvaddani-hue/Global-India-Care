// Shared helpers for all API routes (files starting with _ are not exposed as routes)
const { createClient } = require('@supabase/supabase-js');

let client;
function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variable');
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

const SLOTS = ['09:00 AM', '09:30 AM', '10:30 AM', '11:00 AM', '12:00 PM', '02:30 PM', '03:00 PM', '04:00 PM', '05:30 PM'];
const MODES = ['Video', 'Audio'];
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const BOOKING_WINDOW_DAYS = 7;

// "Now" in India (IST = UTC+5:30), regardless of server timezone
const istNow = () => new Date(Date.now() + 5.5 * 3600 * 1000);
const istToday = () => istNow().toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const slotMinutes = s => {
  const [hm, ap] = s.split(' '); let [h, m] = hm.split(':').map(Number);
  if (ap === 'PM' && h !== 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};
const nowMinutesIST = () => { const n = istNow(); return n.getUTCHours() * 60 + n.getUTCMinutes(); };

const cleanPhone = p => String(p || '').replace(/\D/g, '').slice(-10);
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const clean = (s, max) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = 'GIC';
  for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return c;
}

const send = (res, code, body) => res.status(code).json(body);
const fail = (res, e) => { console.error(e); return send(res, 500, { error: 'Server error. Please try again.' }); };

module.exports = { db, SLOTS, MODES, STATUSES, BOOKING_WINDOW_DAYS, istToday, addDays, slotMinutes, nowMinutesIST, cleanPhone, validDate, clean, makeCode, send, fail };
