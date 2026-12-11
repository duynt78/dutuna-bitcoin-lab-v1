import {isValidBitcoinAddress} from "../lib/bitcoin.js";
import {addAddress,removeAddress,listAddresses,storageEnabled} from "../lib/store.js";
export default async function handler(req,res){
 if(req.method==="GET"){return res.status(200).json({addresses:await listAddresses(),storage_enabled:storageEnabled(),limit:100})}
 if(req.method==="POST"){
  const a=String(req.body?.address||"").trim();if(!isValidBitcoinAddress(a))return res.status(400).json({error:"Địa chỉ không hợp lệ"});
  if(!storageEnabled())return res.status(503).json({error:"Cần cấu hình Upstash Redis để lưu danh sách theo dõi lâu dài"});
  const list=await listAddresses();if(!list.includes(a)&&list.length>=100)return res.status(409).json({error:"Danh sách đã đạt giới hạn 100 địa chỉ"});
  await addAddress(a);return res.status(200).json({ok:true,addresses:await listAddresses()});
 }
 if(req.method==="DELETE"){
  const a=String(req.body?.address||req.query.address||"").trim();if(!isValidBitcoinAddress(a))return res.status(400).json({error:"Địa chỉ không hợp lệ"});
  await removeAddress(a);return res.status(200).json({ok:true,addresses:await listAddresses()});
 }
 return res.status(405).json({error:"Method not allowed"});
}
