const P="dutuna:btc:v14:";
const configured=()=>!!(process.env.UPSTASH_REDIS_REST_URL&&process.env.UPSTASH_REDIS_REST_TOKEN);
async function cmd(...args){
  if(!configured())return null;
  const base=process.env.UPSTASH_REDIS_REST_URL.replace(/\/$/,"");
  const r=await fetch(base+"/"+args.map(x=>encodeURIComponent(String(x))).join("/"),{headers:{Authorization:"Bearer "+process.env.UPSTASH_REDIS_REST_TOKEN}});
  if(!r.ok)throw new Error("Redis HTTP "+r.status);
  const j=await r.json();return j.result;
}
export const storageEnabled=configured;
export async function getJSON(k){const x=await cmd("GET",P+k);if(!x)return null;try{return JSON.parse(x)}catch{return null}}
export async function setJSON(k,v,ttl=2592000){await cmd("SET",P+k,JSON.stringify(v),"EX",ttl);return configured()}
export async function pushEvent(a,e){await cmd("LPUSH",P+"events:"+a,JSON.stringify(e));await cmd("LTRIM",P+"events:"+a,0,99)}
export async function getEvents(a){const x=await cmd("LRANGE",P+"events:"+a,0,99);return(x||[]).map(s=>{try{return JSON.parse(s)}catch{return null}}).filter(Boolean)}
export async function addAddress(a){await cmd("SADD",P+"watchlist",a)}
export async function removeAddress(a){await cmd("SREM",P+"watchlist",a);await cmd("DEL",P+"snapshot:"+a);await cmd("DEL",P+"events:"+a)}
export async function listAddresses(){return(await cmd("SMEMBERS",P+"watchlist"))||[]}
