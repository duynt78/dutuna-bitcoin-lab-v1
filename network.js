export default async function handler(req,res) {
  try {
    const [price,tip,fee, mempool]=await Promise.all([
      fetch("https://mempool.space/api/v1/prices").then(r=>r.json()),
      fetch("https://mempool.space/api/blocks/tip/height").then(r=>r.text()),
      fetch("https://mempool.space/api/v1/fees/recommended").then(r=>r.json()),
      fetch("https://mempool.space/api/mempool").then(r=>r.json())
    ]);
    return res.status(200).json({btc_usd:price.USD,block_height:Number(tip),fees:fee,mempool:{count:mempool.count,vsize:mempool.vsize,total_fee:mempool.total_fee},checked_at:new Date().toISOString()});
  } catch(e) { return res.status(502).json({error:"Không lấy được dữ liệu mạng Bitcoin",detail:e.message}); }
}
