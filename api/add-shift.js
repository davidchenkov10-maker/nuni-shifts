const BIN_ID = '6af60405ffd5d16053bcdf7b';
const BIN_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;
const MASTER_KEY = '$2a$10$NvHuTPTAlpvfeND2uD55EO17n4ieXNTLgnFAuoCbiF3gDbjuSJ70q';

function calcWaitingHours(arrivalTime, startTime) {
  if (!arrivalTime || !startTime) return 0;
  const [aH, aM] = String(arrivalTime).split(':').map(Number);
  const [sH, sM] = String(startTime).split(':').map(Number);
  if ([aH, aM, sH, sM].some(Number.isNaN)) return 0;

  let diffMinutes = (sH * 60 + sM) - (aH * 60 + aM);
  if (diffMinutes < 0) diffMinutes += 24 * 60;
  return Number((diffMinutes / 60).toFixed(2));
}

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
      arrivalTime,
      startTime,
      endTime,
      hours,
      waitingHours,
      cash = 0,
      card = 0,
      travel = 16
    } = body || {};

    if (!date || !startTime || !endTime || hours === undefined) {
      return res.status(400).json({ error: 'Missing required shift fields' });
    }

    const getRes = await fetch(`${BIN_URL}/latest`, {
      headers: {
        'X-Master-Key': MASTER_KEY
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
    const computedWaiting =
      waitingHours !== undefined && waitingHours !== '' && !Number.isNaN(Number(waitingHours))
        ? Number(Number(waitingHours).toFixed(2))
        : calcWaitingHours(arrivalTime, startTime);
    const numCash = Number(cash) || 0;
    const numCard = Number(card) || 0;
    const numTravel = Number(travel) || 0;
    const basePay = Number((numHours * 34.5).toFixed(3));
    const totalPay = basePay;

    const newShift = {
      id: Date.now(),
      date: String(date),
      arrivalTime: String(arrivalTime || startTime),
      startTime: String(startTime),
      endTime: String(endTime),
      hours: numHours,
      waitingHours: computedWaiting,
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
        'X-Master-Key': MASTER_KEY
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
};
