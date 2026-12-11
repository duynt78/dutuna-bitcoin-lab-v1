import {isValidBitcoinAddress} from "../lib/bitcoin.js";
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"POST required"});
 const a=[...new Set((req.body?.addresses||[]).map(x=>String(x).trim()).filter(Boolean))].slice(0,100);
 if(!a.length)return res.status(400).json({error:"Nhập ít nhất một địa chỉ"});
 const invalid=a.filter(x=>!isValidBitcoinAddress(x));if(invalid.length)return res.status(400).json({error:"Địa chỉ sai checksum",invalid});
 const results = new Array(a.length);
 const concurrency = 10;
 let cursor = 0;
 async function worker() {
  while (true) {
   const i = cursor++;
   if (i >= a.length) return;
   const address = a[i];
   try {
    const r = await fetch("https://mempool.space/api/address/"+encodeURIComponent(address));
    if (!r.ok) throw new Error("HTTP "+r.status);
    const d = await r.json();
    const received = d.chain_stats.funded_txo_sum + d.mempool_stats.funded_txo_sum;
    const spent = d.chain_stats.spent_txo_sum + d.mempool_stats.spent_txo_sum;
    results[i] = {address,balance_btc:(received-spent)/1e8,received_btc:received/1e8,spent_btc:spent/1e8,tx_count:d.chain_stats.tx_count+d.mempool_stats.tx_count};
   } catch { results[i] = {address,error:"Không truy xuất được"}; }
  }
 }
 await Promise.all(Array.from({length:Math.min(concurrency,a.length)},worker));
 return res.status(200).json({results,total_requested:a.length,limit:100,checked_at:new Date().toISOString()});
}
