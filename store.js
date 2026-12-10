const PREFIX = "dutuna:btc:v13:";
function configured() {
  return process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;
}
async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const res = await fetch(url.replace(/\/$/,"") + "/" + command.map(v=>encodeURIComponent(String(v))).join("/"), {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  const data = await res.json();
  return data.result;
}
export async function getJSON(key) {
  if (!configured()) return null;
  const raw = await redis(["GET", PREFIX + key]);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
export async function setJSON(key, value, ttl=2592000) {
  if (!configured()) return false;
  await redis(["SET", PREFIX + key, JSON.stringify(value), "EX", ttl]);
  return true;
}
export async function appendEvent(address, event) {
  if (!configured()) return false;
  const key = PREFIX + "events:" + address;
  await redis(["LPUSH", key, JSON.stringify(event)]);
  await redis(["LTRIM", key, "0", "99"]);
  return true;
}
export async function getEvents(address) {
  if (!configured()) return [];
  const raw = await redis(["LRANGE", PREFIX + "events:" + address, "0", "99"]);
  return (raw || []).map(v=>{ try{return JSON.parse(v)}catch{return null} }).filter(Boolean);
}
export async function registerAddress(address) {
  if (!configured()) return false;
  await redis(["SADD", PREFIX + "addresses", address]);
  return true;
}
export async function listAddresses() {
  if (!configured()) return [];
  return (await redis(["SMEMBERS", PREFIX + "addresses"])) || [];
}
