const L = require('./_lib');
const { db, send, fail } = L;

// POST /api/cancel  { code, phone }  → cancels the booking and frees the slot
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const code = L.clean(b.code, 12).toUpperCase(), phone = L.cleanPhone(b.phone);
  if (!code || phone.length !== 10) return send(res, 400, { error: 'code and phone are required' });
  try {
    const { data, error } = await db().from('appointments')
      .update({ status: 'cancelled' })
      .eq('code', code).eq('patient_phone', phone).in('status', ['pending', 'confirmed'])
      .select('code');
    if (error) throw error;
    if (!data.length) return send(res, 404, { error: 'Booking not found or already closed.' });
    return send(res, 200, { ok: true });
  } catch (e) { return fail(res, e); }
};
