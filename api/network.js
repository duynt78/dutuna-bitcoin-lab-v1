export default async function handler(req,res){
 try{
  const urls=["https://mempool.space/api/v1/prices","https://mempool.space/api/blocks/tip/height","https://mempool.space/api/v1/fees/recommended","https://mempool.space/api/mempool"];
  const [p,h,f,m]=await Promise.all(urls.map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return u.endsWith("/height")?r.text():r.json()})));
  return res.status(200).json({btc_usd:p.USD,block_height:Number(h),fees:f,mempool:{count:m.count,vsize:m.vsize,total_fee:m.total_fee},checked_at:new Date().toISOString()});
 }catch(e){return res.status(502).json({error:"Không lấy được dữ liệu mạng",detail:e.message})}
}
