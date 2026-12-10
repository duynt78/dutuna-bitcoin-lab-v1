import { isValidBitcoinAddress } from "../lib/bitcoin.js";
export default async function handler(req,res) {
  if(req.method!=="POST") return res.status(405).json({error:"POST required"});
  const addresses=[...new Set((req.body?.addresses||[]).map(x=>String(x).trim()).filter(Boolean))].slice(0,20);
  if(!addresses.length) return res.status(400).json({error:"Nhập ít nhất một địa chỉ"});
  const invalid=addresses.filter(a=>!isValidBitcoinAddress(a));
  if(invalid.length) return res.status(400).json({error:"Có địa chỉ sai checksum",invalid});
  const results=await Promise.all(addresses.map(async address=>{
    try {
      const r=await fetch(`https://mempool.space/api/address/${encodeURIComponent(address)}`);
      if(!r.ok) throw new Error("API error");
      const d=await r.json();
      const received=d.chain_stats.funded_txo_sum+d.mempool_stats.funded_txo_sum;
      const spent=d.chain_stats.spent_txo_sum+d.mempool_stats.spent_txo_sum;
      return {address,balance_btc:(received-spent)/1e8,received_btc:received/1e8,spent_btc:spent/1e8,tx_count:d.chain_stats.tx_count+d.mempool_stats.tx_count};
    } catch { return {address,error:"Không truy xuất được dữ liệu"}; }
  }));
  return res.status(200).json({results,checked_at:new Date().toISOString()});
}
