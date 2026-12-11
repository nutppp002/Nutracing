// Netlify Scheduled Function: ส่งสรุปยอดใบเสร็จประจำวันเข้ากลุ่ม LINE วันละครั้ง
// เวลา 21:00 น. (เวลาไทย) = 14:00 UTC
import { buildDailySummary } from '../../src/utils/dailySummary.js';

const FIRESTORE = 'https://firestore.googleapis.com/v1/projects/ohomotor-6ef76/databases/(default)/documents/appData/';

// แปลงค่าจากรูปแบบ Firestore REST เป็น JavaScript ปกติ
function fromFirestore(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestore);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = fromFirestore(val);
    return out;
  }
  return undefined;
}

async function readAppData(key) {
  const res = await fetch(FIRESTORE + key);
  if (!res.ok) throw new Error(`Firestore ${key}: HTTP ${res.status}`);
  const doc = await res.json();
  return fromFirestore(doc.fields?.value);
}

// วันที่ปัจจุบันตามเวลาไทย (UTC+7) ในรูปแบบ YYYY-MM-DD
const thaiToday = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default async () => {
  try {
    const [invoices, settings] = await Promise.all([
      readAppData('motofix_invoices'),
      readAppData('motofix_settings'),
    ]);

    const channelToken = process.env.LINE_CHANNEL_TOKEN || settings?.lineChannelToken;
    const targetId = process.env.LINE_TARGET_ID || settings?.lineTargetId;
    if (!channelToken || !targetId) {
      console.log('daily-summary: LINE token / target not configured, skipped');
      return new Response('not configured', { status: 200 });
    }

    const date = thaiToday();
    const { message, count } = buildDailySummary(invoices, date);
    if (count === 0) {
      // ไม่มีใบเสร็จวันนี้: ไม่ส่ง เพื่อประหยัดโควต้า LINE
      console.log(`daily-summary: no receipts on ${date}, skipped`);
      return new Response('no receipts', { status: 200 });
    }

    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${channelToken}` },
      body: JSON.stringify({ to: targetId, messages: [{ type: 'text', text: message }] }),
    });
    const body = await res.text();
    console.log(`daily-summary: ${date} receipts=${count} LINE ${res.status} ${body}`);
    return new Response(body, { status: res.status });
  } catch (err) {
    console.error('daily-summary failed:', err);
    return new Response(String(err), { status: 500 });
  }
};

export const config = {
  schedule: '0 14 * * *',
};
