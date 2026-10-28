import type { Metadata } from 'next';
import WaterRippleDemo from '@/components/water-ripple-demo';

export const metadata: Metadata = {
  title: 'Water Studio · Ray Atelier',
  description: 'ทดลองภาพระลอกน้ำ ปรับแสง สี และภาพจากเครื่องของคุณ',
};

export default function WaterRipplePage() {
  return <WaterRippleDemo />;
}
