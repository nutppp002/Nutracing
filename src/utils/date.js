// วันที่ปัจจุบันตามเวลาเครื่อง (เวลาไทย) ในรูปแบบ YYYY-MM-DD
// ใช้แทน new Date().toISOString() ซึ่งเป็นเวลา UTC และจะได้วันที่ของเมื่อวานก่อน 07:00 น.
export const localToday = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
