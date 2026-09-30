import type { Metadata } from 'next';
import './globals.css';
import './theme.css';
import './motion.css';
import './cinematic.css';
import './login.css';
import './store-header.css';
import MotionEffects from '@/components/motion-effects';
export const metadata:Metadata={title:'Ray Atelier · ปลากระเบนออนไลน์',description:'เลือกปลากระเบนรายตัว นัดรับ ติดตามคำสั่งซื้อ และจัดการร้านค้าในที่เดียว'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="th"><body>{children}<MotionEffects/></body></html>;}
