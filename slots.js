const { db, send, fail, validDate } = require('./_lib');

// GET /api/slots?doctor_id=4&date=2026-12-07  → { booked: ["09:00 AM", ...] }
module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const doctorId = Number(req.query.doctor_id), date = String(req.query.date || '');
  if (!Number.isInteger(doctorId) || !validDate(date)) return send(res, 400, { error: 'doctor_id and date (YYYY-MM-DD) are required' });
  try {
    const { data, error } = await db()
      .from('appointments').select('slot')
      .eq('doctor_id', doctorId).eq('appt_date', date).neq('status', 'cancelled');
    if (error) throw error;
    res.setHeader('Cache-Control', 'no-store');
    return send(res, 200, { booked: data.map(r => r.slot) });
  } catch (e) { return fail(res, e); }
};
