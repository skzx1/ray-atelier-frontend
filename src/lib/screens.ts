export const screenTitles = {
  cart: 'ตะกร้าของคุณ',
  checkout: 'นัดรับและสั่งซื้อ',
  orders: 'คำสั่งซื้อ',
  notifications: 'การแจ้งเตือน',
  dashboard: 'ภาพรวมร้านค้า',
  inventory: 'คลังปลารายตัว',
  payments: 'ตรวจสอบการชำระเงิน',
  refunds: 'คืนเงิน',
  schedule: 'ตารางนัดจัดส่ง',
  species: 'จัดการสายพันธุ์',
  reports: 'รายงานยอดเงินและสต็อก',
  settings: 'ตั้งค่าร้านค้า',
  audit: 'ประวัติการทำรายการ',
} as const;

export type Screen = keyof typeof screenTitles;
export function isScreen(value: string): value is Screen {
  return Object.hasOwn(screenTitles, value);
}

export function screenPath(screen: string) {
  return isScreen(screen) ? `/${screen}` : '/';
}
