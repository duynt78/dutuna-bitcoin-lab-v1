import {listAddresses,getJSON,setJSON,pushEvent} from "../../lib/store.js";
import {isValidBitcoinAddress} from "../../lib/bitcoin.js";
async function notify(text){const t=process.env.TELEGRAM_BOT_TOKEN,c=process.env.TELEGRAM_CHAT_ID;if(!t||!c)return;try{await fetch("https://api.telegram.org/bot"+t+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:c,text})})}catch{}}
export default async function handler(req,res){
 if(!process.env.CRON_SECRET||req.headers.authorization!=="Bearer "+process.env.CRON_SECRET)return res.status(401).json({error:"Unauthorized"});
 try{
  const addresses=(await listAddresses()).filter(isValidBitcoinAddress).slice(0,20),checked=[],errors=[];
  for(const a of addresses){
   try{
    const r=await fetch("https://mempool.space/api/address/"+encodeURIComponent(a));if(!r.ok)throw new Error("mempool HTTP "+r.status);
    const d=await r.json(),bal=d.chain_stats.funded_txo_sum+d.mempool_stats.funded_txo_sum-d.chain_stats.spent_txo_sum-d.mempool_stats.spent_txo_sum;
    const now={address:a,balance_sats:bal,checked_at:new Date().toISOString()},old=await getJSON("cron:"+a);
    if(old&&old.balance_sats!==bal){const delta=bal-old.balance_sats;await pushEvent(a,{type:"scheduled_balance_change",delta_sats:delta,at:now.checked_at});await notify("DUTUNA BTC LAB V1.4\n"+a+"\nThay đổi: "+(delta/1e8).toFixed(8)+" BTC")}
    await setJSON("cron:"+a,now);checked.push(a);
   }catch(e){errors.push({address:a,error:e.message})}
  }
  return res.status(200).json({ok:true,checked_count:checked.length,checked,errors,limit:20,note:"Cron quét tối đa 20 địa chỉ trong danh sách Upstash mỗi lần chạy."});
 }catch(e){return res.status(502).json({error:e.message})}
}
