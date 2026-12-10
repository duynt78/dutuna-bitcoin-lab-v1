export default async function handler(req,res) {
  const minBtc=Math.max(1,Math.min(100000,Number(req.query.min_btc)||100));
  try {
    const tip=await fetch("https://mempool.space/api/blocks");
    if(!tip.ok) throw new Error("Không lấy được block mới");
    const blocks=await tip.json();
    const txs=[];
    for(const b of blocks.slice(0,2)) {
      const r=await fetch(`https://mempool.space/api/block/${b.id}/txs`);
      if(!r.ok) continue;
      const list=await r.json();
      for(const tx of list) {
        const total=(tx.vout||[]).reduce((s,o)=>s+(o.value||0),0)/1e8;
        if(total>=minBtc) txs.push({txid:tx.txid,total_btc:total,block_time:b.timestamp,explorer:`https://mempool.space/tx/${tx.txid}`});
      }
    }
    return res.status(200).json({min_btc:minBtc,transactions:txs.slice(0,50),note:"Giá trị là tổng output của giao dịch, không nhất thiết là lượng BTC chuyển cho một người.",checked_at:new Date().toISOString()});
  } catch(e) { return res.status(502).json({error:e.message}); }
}
