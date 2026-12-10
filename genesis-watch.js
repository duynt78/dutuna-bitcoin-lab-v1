const ADDRESS = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
const API = 'https://mempool.space/api';
const STATE_KEY = 'dutuna:genesis-watch:v1:state';
const EVENTS_KEY = 'dutuna:genesis-watch:v1:events';

async function redis(env, command) {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    throw new Error('Thiếu UPSTASH_REDIS_REST_URL hoặc UPSTASH_REDIS_REST_TOKEN.');
  }
  const response = await fetch(env.UPSTASH_REDIS_REST_URL.replace(/\/$/, ''), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });
  if (!response.ok) throw new Error(`Redis HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function telegram(env, tx) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    return { sent: false, reason: 'Chưa cấu hình Telegram; sự kiện vẫn được lưu trong Redis.' };
  }
  const text = [
    '₿ DUTUNA BITCOIN LAB — GENESIS WATCH',
    'Phát hiện giao dịch mới liên quan địa chỉ đang theo dõi.',
    `Địa chỉ: ${ADDRESS}`,
    `TXID: ${tx.txid}`,
    `Trạng thái: ${tx.status?.confirmed ? 'Đã xác nhận' : 'Chưa xác nhận / mempool'}`,
    `Explorer: https://mempool.space/tx/${tx.txid}`
  ].join('\n');
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`Telegram gửi thất bại: ${result.description || response.status}`);
  return { sent: true };
}

export async function getWatchStatus(env) {
  const raw = await redis(env, ['GET', STATE_KEY]);
  const state = raw ? JSON.parse(raw) : null;
  const eventsRaw = await redis(env, ['LRANGE', EVENTS_KEY, '0', '19']);
  const events = (eventsRaw || []).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
  return {
    address: ADDRESS,
    initialized: !!state,
    lastCheckedAt: state?.lastCheckedAt || null,
    lastCheckResult: state?.lastCheckResult || null,
    latestTxids: state?.latestTxids || [],
    newTransactionCount: state?.newTransactionCount || 0,
    notificationConfigured: !!(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
    events
  };
}

export async function checkGenesis(env, { source = 'manual' } = {}) {
  if (source === 'manual') {
    const attempts = Number(await redis(env, ['INCR', 'dutuna:genesis-watch:v1:manual-rate']));
    if (attempts === 1) await redis(env, ['EXPIRE', 'dutuna:genesis-watch:v1:manual-rate', '60']);
    if (attempts > 3) throw new Error('Đã đạt giới hạn 3 lần kiểm tra thủ công/phút. Vui lòng thử lại sau.');
  }
  const lock = await redis(env, ['SET', 'dutuna:genesis-watch:v1:lock', `${Date.now()}`, 'NX', 'EX', '90']);
  if (lock !== 'OK') return { ok: true, skipped: true, reason: 'Một lần kiểm tra khác đang chạy.' };
  try {
    const response = await fetch(`${API}/address/${ADDRESS}/txs`, {
      headers: { Accept: 'application/json', 'User-Agent': 'DUTUNA-BITCOIN-LAB/1.1' }
    });
    if (!response.ok) throw new Error(`mempool.space HTTP ${response.status}`);
    const txs = await response.json();
    if (!Array.isArray(txs)) throw new Error('Dữ liệu giao dịch không đúng định dạng.');

    const raw = await redis(env, ['GET', STATE_KEY]);
    const previous = raw ? JSON.parse(raw) : null;
    const currentIds = [...new Set(txs.map(tx => tx.txid).filter(Boolean))];
    const previousIds = new Set(previous?.knownTxids || []);
    const isBaseline = !previous;
    const newTxs = isBaseline ? [] : txs.filter(tx => tx.txid && !previousIds.has(tx.txid));
    const eventResults = [];

    for (const tx of newTxs) {
      let notification = { sent: false, reason: 'Chưa gửi thông báo.' };
      try { notification = await telegram(env, tx); }
      catch (error) { notification = { sent: false, reason: error.message }; }
      const event = {
        txid: tx.txid,
        confirmed: !!tx.status?.confirmed,
        blockTime: tx.status?.block_time || null,
        firstSeenAt: new Date().toISOString(),
        notification
      };
      await redis(env, ['LPUSH', EVENTS_KEY, JSON.stringify(event)]);
      eventResults.push(event);
    }
    await redis(env, ['LTRIM', EVENTS_KEY, '0', '99']);

    const merged = [...new Set([...(previous?.knownTxids || []), ...currentIds])].slice(0, 500);
    const state = {
      address: ADDRESS,
      lastCheckedAt: new Date().toISOString(),
      lastCheckResult: isBaseline ? 'baseline_created' : (newTxs.length ? 'new_transactions' : 'no_change'),
      latestTxids: currentIds.slice(0, 25),
      knownTxids: merged,
      newTransactionCount: (previous?.newTransactionCount || 0) + newTxs.length,
      source
    };
    await redis(env, ['SET', STATE_KEY, JSON.stringify(state)]);
    return {
      ok: true,
      baselineCreated: isBaseline,
      checked: txs.length,
      newTransactions: eventResults,
      newCount: newTxs.length,
      notificationConfigured: !!(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
      state: { lastCheckedAt: state.lastCheckedAt, lastCheckResult: state.lastCheckResult, newTransactionCount: state.newTransactionCount }
    };
  } finally {
    await redis(env, ['DEL', 'dutuna:genesis-watch:v1:lock']).catch(() => {});
  }
}
