import {isValidBitcoinAddress} from "../lib/bitcoin.js";
export default async function handler(req,res){
 const a=String(req.query.address||"").trim();if(!isValidBitcoinAddress(a))return res.status(400).json({error:"Địa chỉ không hợp lệ"});
 const page=Math.max(0,Math.min(4,Number(req.query.page)||0));
 try{
  const r=await fetch("https://mempool.space/api/address/"+encodeURIComponent(a)+"/txs"+(page?"/chain/"+String(req.query.last_seen_txid||""):""));
  if(!r.ok)throw new Error("mempool.space HTTP "+r.status);
  const txs=await r.json();
  return res.status(200).json({address:a,transactions:txs.map(t=>({txid:t.txid,version:t.version,locktime:t.locktime,fee_sats:t.fee,status:t.status,inputs:(t.vin||[]).length,outputs:(t.vout||[]).length,explorer:"https://mempool.space/tx/"+t.txid})),note:"Dữ liệu đầu vào/đầu ra không xác định danh tính chủ sở hữu.",checked_at:new Date().toISOString()});
 }catch(e){return res.status(502).json({error:e.message})}
}
