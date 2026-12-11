// สร้างข้อความสรุปยอดใบเสร็จประจำวันสำหรับส่งเข้า LINE
// ใช้ร่วมกันทั้งหน้าเว็บ (ปุ่มส่งเอง) และ Netlify Scheduled Function (ส่งอัตโนมัติ)

const itemsTotal = (items = []) =>
  items.reduce((sum, i) => sum + Number(i.qty) * Number(i.unitPrice), 0);

const baht = (n) => `฿${n.toLocaleString('en-US')}`;

export function buildDailySummary(invoices, date) {
  const receipts = (invoices || []).filter(i => i.type === 'receipt' && i.date === date);
  const sum = (list) => list.reduce((s, i) => s + itemsTotal(i.items), 0);

  const cash = sum(receipts.filter(i => (i.paymentMethod || 'เงินสด') === 'เงินสด'));
  const transfer = sum(receipts.filter(i => i.paymentMethod === 'โอนเงิน'));
  const card = sum(receipts.filter(i => i.paymentMethod === 'บัตรเครดิต'));
  const total = sum(receipts);

  const message = [
    `[สรุปยอดประจำวัน ${date}]`,
    `ใบเสร็จ: ${receipts.length} ใบ`,
    '',
    `เงินสด: ${baht(cash)}`,
    `เงินโอน: ${baht(transfer)}`,
    ...(card > 0 ? [`บัตรเครดิต: ${baht(card)}`] : []),
    '--------------------',
    `รวมทั้งหมด: ${baht(total)}`,
  ].join('\n');

  return { message, count: receipts.length, cash, transfer, card, total };
}
