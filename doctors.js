const { db, send, fail } = require('./_lib');

// GET /api/doctors  → active doctors (public info only)
module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  try {
    const { data, error } = await db()
      .from('doctors')
      .select('id,name,specialty,qualification,languages,experience,rating,reviews,fee_min,fee_max,verified')
      .eq('active', true)
      .order('id');
    if (error) throw error;
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return send(res, 200, data);
  } catch (e) { return fail(res, e); }
};
