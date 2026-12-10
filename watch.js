import { isValidBitcoinAddress } from "../../lib/bitcoin.js";
import { getJSON,setJSON,appendEvent } from "../../lib/store.js";
export default async function handler(req,res) {
  const auth=req.headers.authorization||"";
  if(!process.env.CRON_SECRET || auth!==`Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({error:"Unauthorized"});
  const address=String(process.env.DEFAULT_WATCH_ADDRESS||"").trim();
  if(!isValidBitcoinAddress(address)) return res.status(200).json({skipped:true,reason:"DEFAULT_WATCH_ADDRESS chưa được cấu hình hoặc không hợp lệ"});
  try {
    const r=await fetch(`https://mempool.space/api/address/${encodeURIComponent(address)}`);
    if(!r.ok) throw new Error("mempool.space error");
    const d=await r.json();
    const balance=(d.chain_stats.funded_txo_sum+d.mempool_stats.funded_txo_sum)-(d.chain_stats.spent_txo_sum+d.mempool_stats.spent_txo_sum);
    const current={address,balance_sats:balance,checked_at:new Date().toISOString()};
    const old=await getJSON("cron:"+address);
    if(old && old.balance_sats!==balance) await appendEvent(address,{type:"cron_balance_change",delta_sats:balance-old.balance_sats,at:current.checked_at});
    await setJSON("cron:"+address,current);
    return res.status(200).json({ok:true,...current});
  } catch(e) { return res.status(502).json({error:e.message}); }
}
