import crypto from "node:crypto";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function sha256(b) { return crypto.createHash("sha256").update(b).digest(); }

export function validBase58Address(address) {
  if (!/^[123][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(address)) return false;
  let n = 0n;
  for (const c of address) n = n * 58n + BigInt(ALPHABET.indexOf(c));
  let hex = n.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  let body = Buffer.from(hex, "hex");
  let zeros = 0;
  while (address[zeros] === "1") zeros++;
  body = Buffer.concat([Buffer.alloc(zeros), body]);
  if (body.length !== 25) return false;
  const payload = body.subarray(0, 21);
  return sha256(sha256(payload)).subarray(0, 4).equals(body.subarray(21));
}

const BECH32 = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
function polymod(values) {
  const gen = [0x3b6a57b2,0x26508e6d,0x1ea119fa,0x3d4233dd,0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i=0;i<5;i++) if ((top >>> i) & 1) chk ^= gen[i];
  }
  return chk >>> 0;
}
function hrpExpand(hrp) {
  return [...hrp].map(c=>c.charCodeAt(0)>>5).concat([0],[...hrp].map(c=>c.charCodeAt(0)&31));
}
export function validBech32Address(addr) {
  if (addr.length < 14 || addr.length > 90 || addr !== addr.toLowerCase()) return false;
  const pos = addr.lastIndexOf("1");
  if (pos < 1 || pos + 7 > addr.length) return false;
  const hrp = addr.slice(0,pos);
  if (hrp !== "bc" && hrp !== "tb" && hrp !== "bcrt") return false;
  const data = [...addr.slice(pos+1)].map(c=>BECH32.indexOf(c));
  if (data.some(v=>v<0)) return false;
  const pm = polymod(hrpExpand(hrp).concat(data));
  return pm === 1 || pm === 0x2bc830a3;
}
export function isValidBitcoinAddress(address) {
  return typeof address === "string" && (validBase58Address(address) || validBech32Address(address));
}
export function cleanAddress(address) {
  return String(address || "").trim();
}
