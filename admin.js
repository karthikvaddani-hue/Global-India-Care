const crypto = require('crypto');
const L = require('./_lib');
const { db, send, fail } = L;

const authed = req => {
  const key = process.env.ADMIN_KEY || '', got = String(req.headers['x-admin-key'] || '');
  if (key.length < 12) return false;                       // refuse weak / missing keys
  const a = Buffer.from(key), b = Buffer.from(got);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// GET   /api/admin               → latest appointments   (header: x-admin-key)
// PATCH /api/admin {id, status}  → change status
module.exports = async (req, res) => {
  if (!authed(req)) return send(res, 401, { error: 'Unauthorized' });
  try {
    if (req.method === 'GET') {
      const { data, error } = await db().from('appointments')
        .select('id,code,appt_date,slot,mode,status,patient_name,patient_phone,note,created_at,doctors(name,specialty)')
        .order('appt_date', { ascending: false }).order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, data);
    }
    if (req.method === 'PATCH') {
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      if (!Number.isInteger(Number(b.id)) || !L.STATUSES.includes(b.status)) return send(res, 400, { error: 'Invalid id or status' });
      const { error } = await db().from('appointments').update({ status: b.status }).eq('id', Number(b.id));
      if (error) throw error;
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) { return fail(res, e); }
};
