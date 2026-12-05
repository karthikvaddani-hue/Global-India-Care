const L = require('./_lib');
const { db, send, fail } = L;

module.exports = async (req, res) => {
  try {
    /* ---------- POST /api/appointments : book ---------- */
    if (req.method === 'POST') {
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      const doctorId = Number(b.doctor_id);
      const date = String(b.date || ''), slot = String(b.slot || ''), mode = String(b.mode || '');
      const name = L.clean(b.name, 80), phone = L.cleanPhone(b.phone), note = L.clean(b.note, 300);

      if (name.length < 2) return send(res, 400, { error: 'Please enter your name.' });
      if (phone.length !== 10) return send(res, 400, { error: 'Please enter a valid 10-digit mobile number.' });
      if (!Number.isInteger(doctorId)) return send(res, 400, { error: 'Invalid doctor.' });
      if (!L.MODES.includes(mode)) return send(res, 400, { error: 'Invalid consultation mode.' });
      if (!L.SLOTS.includes(slot)) return send(res, 400, { error: 'Invalid time slot.' });
      if (!L.validDate(date)) return send(res, 400, { error: 'Invalid date.' });

      const today = L.istToday();
      if (date < today || date > L.addDays(today, L.BOOKING_WINDOW_DAYS - 1))
        return send(res, 400, { error: `Bookings are open for the next ${L.BOOKING_WINDOW_DAYS} days.` });
      if (date === today && L.slotMinutes(slot) <= L.nowMinutesIST())
        return send(res, 400, { error: 'That time has already passed.' });

      const { data: doc, error: dErr } = await db().from('doctors').select('id,name,specialty').eq('id', doctorId).eq('active', true).maybeSingle();
      if (dErr) throw dErr;
      if (!doc) return send(res, 404, { error: 'Doctor not found.' });

      // basic abuse guard: max 5 active bookings per phone
      const { count } = await db().from('appointments').select('id', { count: 'exact', head: true })
        .eq('patient_phone', phone).in('status', ['pending', 'confirmed']);
      if ((count || 0) >= 5) return send(res, 429, { error: 'Too many active bookings for this number.' });

      for (let attempt = 0; attempt < 3; attempt++) {
        const code = L.makeCode();
        const { error } = await db().from('appointments').insert({
          code, doctor_id: doctorId, appt_date: date, slot, mode,
          patient_name: name, patient_phone: phone, note: note || null,
        });
        if (!error) return send(res, 201, { code, doctor: doc.name, specialty: doc.specialty, date, slot, mode, status: 'pending' });
        if (error.code === '23505') {
          if (String(error.message).includes('code')) continue;      // code collision → retry
          return send(res, 409, { error: 'That slot was just booked. Please choose another.' });
        }
        throw error;
      }
      return send(res, 500, { error: 'Could not create booking.' });
    }

    /* ---------- GET /api/appointments?code=..&phone=.. : look up one booking ---------- */
    if (req.method === 'GET') {
      const code = L.clean(req.query.code, 12).toUpperCase(), phone = L.cleanPhone(req.query.phone);
      if (!code || phone.length !== 10) return send(res, 400, { error: 'code and phone are required' });
      const { data, error } = await db().from('appointments')
        .select('code,appt_date,slot,mode,status,note,doctors(name,specialty)')
        .eq('code', code).eq('patient_phone', phone).maybeSingle();
      if (error) throw error;
      if (!data) return send(res, 404, { error: 'No booking found.' });
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, data);
    }

    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) { return fail(res, e); }
};
