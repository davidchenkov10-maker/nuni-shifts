const BIN_ID = '6af60405ffd5d16053bcdf7b';
const BIN_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;
const MASTER_KEY = '$2a$10$NvHuTPTAlpvfeND2uD55EO17n4ieXNTLgnFAuoCbiF3gDbjuSJ70q';

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const {
      date,
      startTime,
      endTime,
      hours,
      cash = 0,
      card = 0,
      travel = 16
    } = body || {};

    if (!date || !startTime || !endTime || hours === undefined) {
      return res.status(400).json({ error: 'Missing required shift fields' });
    }

    const getRes = await fetch(`${BIN_URL}/latest`, {
      headers: {
        'X-Master-Key': $2a$10$NvHuTPTAlpvfeND2uD55EO17n4ieXNTLgnFAuoCbiF3gDbjuSJ70q
      }
    });

    if (!getRes.ok) {
      return res.status(502).json({ error: `JSONBin GET failed (${getRes.status})` });
    }

    const getData = await getRes.json();
    const record =
      getData.record && Array.isArray(getData.record.shifts)
        ? getData.record
        : { shifts: [] };

    const numHours = Number(hours);
    const numCash = Number(cash) || 0;
    const numCard = Number(card) || 0;
    const numTravel = Number(travel) || 0;
    const basePay = Number((numHours * 34.5).toFixed(3));
    const totalPay = basePay;

    const newShift = {
      id: Date.now(),
      date: String(date),
      startTime: String(startTime),
      endTime: String(endTime),
      hours: numHours,
      basePay,
      travel: numTravel,
      cash: numCash,
      card: numCard,
      totalPay
    };

    record.shifts.push(newShift);

    const putRes = await fetch(BIN_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': $2a$10$NvHuTPTAlpvfeND2uD55EO17n4ieXNTLgnFAuoCbiF3gDbjuSJ70q
      },
      body: JSON.stringify(record)
    });

    if (!putRes.ok) {
      return res.status(502).json({ error: `JSONBin PUT failed (${putRes.status})` });
    }

    return res.status(200).json({ ok: true, shift: newShift });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
```[cite: 7]
