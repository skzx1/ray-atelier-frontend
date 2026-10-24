import {CalendarDays,PackageCheck,Fish,Waves} from 'lucide-react';

export default function LoginScene(){return <section className="account-story login-story">
 <div className="eyebrow flex items-center gap-2.5"><Waves size={19} aria-hidden="true"/>YOUR WORLD, UNDERWATER</div>
 <h1>กลับมาสู่โลก<br/><em>ของกระเบนตัวโปรด</em></h1>
 <p>จากปลาตัวที่ถูกใจ สู่ทุกขั้นตอนที่คุณติดตามได้<br className="login-desktop-break"/>เริ่มต้นได้ในบัญชีเดียว</p>
 <div className="login-art relative isolate" aria-label="ภาพประกอบกระเบน Black Diamond ในฉากใต้น้ำ">
  <div className="login-orbit" aria-hidden="true"/><div className="login-orbit login-orbit-inner" aria-hidden="true"/>
  <img className="login-ray" src="/theme/login-ray.svg" alt="ภาพประกอบปลากระเบน Black Diamond"/>
 </div>
 <div className="login-journey flex gap-[22px]"><span><Fish size={19} aria-hidden="true"/>เลือกปลารายตัว</span><span><CalendarDays size={19} aria-hidden="true"/>จองวันรับ</span><span><PackageCheck size={19} aria-hidden="true"/>ติดตามคำสั่งซื้อ</span></div>
</section>;}
