import { checkAddress, validateAddress } from '../../lib/address-watch.js';

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return res.status(500).json({ error: 'Thiếu CRON_SECRET.' });
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Unauthorized' });
  const address = String(process.env.DEFAULT_WATCH_ADDRESS || '').trim();
  if (!validateAddress(address)) return res.status(400).json({ error: 'Thiếu DEFAULT_WATCH_ADDRESS hợp lệ. Cron hiện chạy cho một địa chỉ mặc định.' });
  try {
    const result = await checkAddress(process.env, address, { source: 'cron' });
    return res.status(200).json(result);
  } catch (e) { return res.status(500).json({ error: e.message }); }
}
