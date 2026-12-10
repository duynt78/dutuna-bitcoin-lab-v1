import { isValidBitcoinAddress, cleanAddress } from "../lib/bitcoin.js";
import { getJSON, setJSON, appendEvent, getEvents, registerAddress } from "../lib/store.js";

async function fetchAddress(address) {
  const r = await fetch(`https://mempool.space/api/address/${encodeURIComponent(address)}`);
  if (!r.ok) throw new Error(`mempool.space returned ${r.status}`);
  const d = await r.json();
  const funded = d.chain_stats.funded_txo_sum + d.mempool_stats.funded_txo_sum;
  const spent = d.chain_stats.spent_txo_sum + d.mempool_stats.spent_txo_sum;
  return {
    address, balance_sats: funded-spent, received_sats: funded, spent_sats: spent,
    tx_count: d.chain_stats.tx_count + d.mempool_stats.tx_count,
    confirmed_tx_count: d.chain_stats.tx_count,
    mempool_tx_count: d.mempool_stats.tx_count,
    checked_at: new Date().toISOString()
  };
}
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  const address = cleanAddress(req.method === "GET" ? req.query.address : req.body?.address);
  if (!["GET","POST"].includes(req.method)) return res.status(405).json({error:"Method not allowed"});
  if (!isValidBitcoinAddress(address)) return res.status(400).json({error:"Địa chỉ Bitcoin không hợp lệ hoặc checksum sai."});
  try {
    const data = await fetchAddress(address);
    const previous = await getJSON("snapshot:"+address);
    const delta = previous ? data.balance_sats-previous.balance_sats : 0;
    const result = {...data, balance_btc:data.balance_sats/1e8, delta_sats:delta, first_check:!previous, storage_enabled:!!process.env.UPSTASH_REDIS_REST_URL};
    await setJSON("snapshot:"+address,data);
    await registerAddress(address);
    if (previous && delta !== 0) {
      const event = {type:delta>0?"balance_increase":"balance_decrease",delta_sats:delta,at:data.checked_at};
      await appendEvent(address,event);
      await notifyTelegram(`DUTUNA BTC LAB\nĐịa chỉ: ${address}\nBiến động số dư: ${(delta/1e8).toFixed(8)} BTC\nThời gian: ${data.checked_at}`);
    }
    result.events = await getEvents(address);
    return res.status(200).json(result);
  } catch(e) { return res.status(502).json({error:e.message || "Không lấy được dữ liệu blockchain"}); }
}
async function notifyTelegram(message) {
  const {TELEGRAM_BOT_TOKEN,TELEGRAM_CHAT_ID}=process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try { await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:TELEGRAM_CHAT_ID,text:message})}); } catch {}
}
