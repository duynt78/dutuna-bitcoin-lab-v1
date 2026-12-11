import {isValidBitcoinAddress,cleanAddress} from "../lib/bitcoin.js";
import {getJSON,setJSON,pushEvent,getEvents,addAddress,storageEnabled} from "../lib/store.js";
async function readAddress(a){
 const r=await fetch("https://mempool.space/api/address/"+encodeURIComponent(a));if(!r.ok)throw new Error("mempool.space HTTP "+r.status);
 const d=await r.json(),f=d.chain_stats.funded_txo_sum+d.mempool_stats.funded_txo_sum,s=d.chain_stats.spent_txo_sum+d.mempool_stats.spent_txo_sum;
 return{address:a,balance_sats:f-s,received_sats:f,spent_sats:s,confirmed_tx_count:d.chain_stats.tx_count,mempool_tx_count:d.mempool_stats.tx_count,tx_count:d.chain_stats.tx_count+d.mempool_stats.tx_count,checked_at:new Date().toISOString()};
}
async function telegram(text){const t=process.env.TELEGRAM_BOT_TOKEN,c=process.env.TELEGRAM_CHAT_ID;if(!t||!c)return;try{await fetch("https://api.telegram.org/bot"+t+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:c,text})})}catch{}}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(!["GET","POST"].includes(req.method))return res.status(405).json({error:"Method not allowed"});
 const a=cleanAddress(req.method==="GET"?req.query.address:req.body?.address);
 if(!isValidBitcoinAddress(a))return res.status(400).json({error:"Địa chỉ Bitcoin không hợp lệ hoặc checksum sai."});
 try{
  const d=await readAddress(a),old=await getJSON("snapshot:"+a),delta=old?d.balance_sats-old.balance_sats:0;
  await setJSON("snapshot:"+a,d);await addAddress(a);
  if(old&&delta!==0){const e={type:delta>0?"balance_increase":"balance_decrease",delta_sats:delta,at:d.checked_at};await pushEvent(a,e);await telegram("DUTUNA BTC LAB V1.4\n"+a+"\nBiến động: "+(delta/1e8).toFixed(8)+" BTC\n"+d.checked_at)}
  return res.status(200).json({...d,balance_btc:d.balance_sats/1e8,delta_sats:delta,first_check:!old,storage_enabled:storageEnabled(),events:await getEvents(a)});
 }catch(e){return res.status(502).json({error:e.message||"Blockchain API unavailable"})}
}
