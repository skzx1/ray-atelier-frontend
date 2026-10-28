'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, MousePointer2, Play, ShieldCheck, Waves } from 'lucide-react';
import WaterRippleImage from '@/components/ui/water-ripple-image';

export default function WaterLandingHero({ description }: { description: string }) {
  const [motionOptIn, setMotionOptIn] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [sitePaused, setSitePaused] = useState(false);
  const play = useCallback(() => setMotionOptIn(true), []);
  useEffect(() => {
    const sync = () => setSitePaused(document.documentElement.classList.contains('motion-paused'));
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    sync(); return () => observer.disconnect();
  }, []);

  return <section className="water-landing" aria-label="สำรวจโลกปลากระเบน">
    <div className="water-landing__surface">
      <WaterRippleImage src="/theme/ocean-scene.svg" alt="ปลากระเบนใต้ผิวน้ำที่ตอบสนองต่อเมาส์และการสัมผัส"
        blueish={.4} illumination={.15} surfaceDistortion={.025} waterDistortion={.015}
        respectReducedMotion={!motionOptIn} onAnimationChange={setAnimating} onInteract={play} showStatus={false} />
    </div>
    <div className="water-landing__shade" aria-hidden="true" />
    <div className="water-landing__content">
      <div className="water-landing__copy">
        <p className="water-landing__eyebrow"><Waves size={20} aria-hidden="true" /> RAY ATELIER · STINGRAY SELECTED</p>
        <h1>ปลากระเบนตัวที่ใช่<br /><em>เริ่มต้นที่นี่</em></h1>
        <p className="water-landing__description">{description}</p>
        <a className="water-landing__action" href="#collection">เลือกชมปลาของเรา<ArrowRight size={18} aria-hidden="true" /></a>
        <p className="water-landing__assurance"><ShieldCheck size={19} aria-hidden="true" />เลือกรายตัว · ดูแลทุกขั้นตอนจนถึงมือคุณ</p>
      </div>
    </div>
    <div className="water-landing__caption" aria-hidden="true"><span>BELOW THE SURFACE</span><strong>อีกโลกหนึ่ง<br />ใต้ผิวน้ำ</strong><small>ภาพประกอบปลากระเบน</small></div>
    <div className="water-landing__bottom">
      <p className="water-landing__hint"><MousePointer2 size={16} aria-hidden="true" /><span className="hidden sm:inline">ขยับเมาส์ หรือคลิกเพื่อสร้างระลอกน้ำ</span><span className="sm:hidden">แตะผิวน้ำเพื่อสร้างระลอก</span></p>
      {!animating && !sitePaused && <button type="button" className="water-landing__play" onClick={play}><Play size={15} aria-hidden="true" />เล่นเอฟเฟกต์น้ำ</button>}
      {sitePaused && <span className="water-landing__hint">พักเอฟเฟกต์อยู่</span>}
    </div>
    <svg className="water-landing__wave" viewBox="0 0 1600 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52Q430 105 860 63T1600 40V100H0Z" fill="#fff" /></svg>
  </section>;
}
