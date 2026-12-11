import crypto from "node:crypto";
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B32 = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const sha = b => crypto.createHash("sha256").update(b).digest();

export function validBase58Address(s) {
  if (!/^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(s)) return false;
  let n=0n;
  for (const c of s) n=n*58n+BigInt(B58.indexOf(c));
  let h=n.toString(16); if(h.length%2) h="0"+h;
  let b=Buffer.from(h,"hex"), z=0;
  while(s[z]==="1") z++;
  b=Buffer.concat([Buffer.alloc(z),b]);
  if(b.length!==25) return false;
  const p=b.subarray(0,21);
  return sha(sha(p)).subarray(0,4).equals(b.subarray(21));
}
function expandHrp(h){return [...h].map(c=>c.charCodeAt(0)>>5).concat([0],[...h].map(c=>c.charCodeAt(0)&31));}
function polymod(v){const g=[0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];let c=1;for(const x of v){const t=c>>>25;c=((c&0x1ffffff)<<5)^x;for(let i=0;i<5;i++)if((t>>>i)&1)c^=g[i];}return c>>>0;}
export function validBech32Address(s){
  if(typeof s!=="string"||s.length<14||s.length>90||s!==s.toLowerCase())return false;
  const p=s.lastIndexOf("1");if(p<1||p+7>s.length)return false;
  const hrp=s.slice(0,p);if(!["bc","tb","bcrt"].includes(hrp))return false;
  const data=[...s.slice(p+1)].map(c=>B32.indexOf(c));if(data.some(x=>x<0))return false;
  const m=polymod(expandHrp(hrp).concat(data));return m===1||m===0x2bc830a3;
}
export const isValidBitcoinAddress = s => typeof s==="string" && (validBase58Address(s)||validBech32Address(s));
export const cleanAddress = s => String(s||"").trim();
