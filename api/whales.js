export default async function handler(req,res){
 const min=Math.max(1,Math.min(100000,Number(req.query.min_btc)||100)),blocksN=Math.max(1,Math.min(50,Number(req.query.blocks)||2));
 try{
  const br=await fetch("https://mempool.space/api/blocks");if(!br.ok)throw new Error("Không lấy được block list");
  const blocks=await br.json(),selected=blocks.slice(0,blocksN),out=[];
  let cursor=0;
  async function worker(){
   while(true){
    const i=cursor++;if(i>=selected.length)return;
    const b=selected[i];
    try{
     const r=await fetch("https://mempool.space/api/block/"+b.id+"/txs");
     if(!r.ok)continue;
     const txs=await r.json();
     for(const tx of txs){
      const total=(tx.vout||[]).reduce((sum,v)=>sum+(v.value||0),0)/1e8;
      if(total>=min)out.push({txid:tx.txid,total_output_btc:total,block_height:b.height,block_time:b.timestamp,explorer:"https://mempool.space/tx/"+tx.txid});
     }
    }catch{}
   }
  }
  await Promise.all(Array.from({length:Math.min(5,selected.length)},worker));
  return res.status(200).json({min_btc:min,blocks_scanned:selected.length,transactions:out.sort((a,b)=>b.total_output_btc-a.total_output_btc).slice(0,100),note:"Đã truy vấn endpoint giao dịch cho từng block. API mempool.space có thể chỉ trả một phần giao dịch của mỗi block; đây không phải chỉ mục đầy đủ mọi giao dịch. Tổng output có thể gồm tiền thối và nhiều đầu ra; không đồng nghĩa chuyển cho một cá nhân."});
 }catch(e){return res.status(502).json({error:e.message})}
}
