'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Check, ImagePlus, Pause, Play, RotateCcw, SlidersHorizontal, Waves } from 'lucide-react';
import WaterRippleImage from '@/components/ui/water-ripple-image';

const defaults = { blueish: .4, scale: 7, illumination: .15, surfaceDistortion: .03, waterDistortion: .02 };
const presets = [
  { name: 'Ocean', label: 'โลกใต้น้ำ', src: '/theme/ocean-scene.svg' },
  { name: 'Pearl', label: 'ลายมุก', src: '/theme/ocean-ray-pearl.svg' },
  { name: 'Motoro', label: 'ลายวงกลม', src: '/theme/ocean-ray-motoro.svg' },
];
const sliders = [
  { key: 'blueish', label: 'โทนสีฟ้า', max: 1, min: 0, step: .01 },
  { key: 'scale', label: 'ความถี่ของคลื่น', max: 15, min: 1, step: .1 },
  { key: 'illumination', label: 'แสงสะท้อน', max: .5, min: 0, step: .01 },
  { key: 'surfaceDistortion', label: 'ระลอกบนผิวน้ำ', max: .15, min: 0, step: .005 },
  { key: 'waterDistortion', label: 'การบิดภาพใต้น้ำ', max: .1, min: 0, step: .005 },
] as const;

export default function WaterRippleDemo() {
  const [params, setParams] = useState(defaults);
  const [source, setSource] = useState(presets[0]);
  const [paused, setPaused] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [motionOptIn, setMotionOptIn] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadUrl = useRef<string | null>(null);
  const id = useId();

  useEffect(() => () => { if (uploadUrl.current) URL.revokeObjectURL(uploadUrl.current); }, []);
  function releaseUpload() {
    if (uploadUrl.current) URL.revokeObjectURL(uploadUrl.current);
    uploadUrl.current = null;
  }
  function selectPreset(preset: typeof presets[number]) {
    releaseUpload(); setSource(preset); setError('');
    if (fileRef.current) fileRef.current.value = '';
  }
  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('เลือกไฟล์ JPG, PNG หรือ WebP เท่านั้น'); event.currentTarget.value = ''; return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('ภาพต้องมีขนาดไม่เกิน 10 MB'); event.currentTarget.value = ''; return;
    }
    releaseUpload();
    uploadUrl.current = URL.createObjectURL(file);
    setSource({ name: 'Your image', label: file.name, src: uploadUrl.current }); setError('');
  }
  function reset() {
    setParams(defaults); setPaused(false); setMotionOptIn(false); selectPreset(presets[0]);
  }

  return <div className="min-h-screen bg-paper pb-20 text-ink">
    <header className="border-b border-line bg-white/90">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-5 lg:px-10">
        <Link href="/" className="flex items-center gap-3 text-ink no-underline" aria-label="Ray Atelier กลับหน้าร้าน">
          <img src="/icon.svg" alt="" className="h-10 w-10" /><span className="font-semibold tracking-tight">Ray Atelier<small className="mt-0.5 block text-[9px] tracking-[.24em] text-muted">WATER STUDIO</small></span>
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm text-ink no-underline hover:bg-mint"><ArrowLeft size={16} aria-hidden="true" />กลับหน้าร้าน</Link>
      </div>
    </header>
    <main className="mx-auto max-w-[1320px] px-5 pt-10 lg:px-10 lg:pt-14">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-[680px]">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[.18em] text-brand"><Waves size={18} aria-hidden="true" /> WATER RIPPLE EXPERIENCE</p>
          <h1 className="m-0 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">ลองมองผ่าน<span className="text-brand">ผิวน้ำ</span></h1>
          <p className="mb-0 mt-4 max-w-[600px] text-sm leading-7 text-muted sm:text-base">เลือกภาพที่ชอบ แล้วเล่นกับแสงและระลอกน้ำในแบบของคุณ ลองใช้ภาพตัวอย่างหรือภาพจากเครื่องได้ทันที</p>
        </div>
        <span className="rounded-full border border-[#dce2fc] bg-[#edf0ff] px-4 py-2 text-xs font-medium text-brand">ภาพตัวอย่างสำหรับทดลองเอฟเฟกต์</span>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0" aria-label="ภาพตัวอย่างระลอกน้ำ">
          <div className="overflow-hidden rounded-[28px] border border-[#dce0f1] bg-white p-2 shadow-[0_20px_65px_-35px_#30345b55]">
            <div className="relative h-[390px] overflow-hidden rounded-[22px] sm:h-[540px]">
              <WaterRippleImage src={source.src} alt={'ภาพระลอกน้ำ '+source.label} {...params} paused={paused} respectReducedMotion={!motionOptIn} onAnimationChange={setAnimating} />
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 bg-gradient-to-b from-[#0b1532]/75 to-transparent p-6 pb-12 text-white">
                <div><p className="m-0 text-[10px] tracking-[.2em] text-[#c5d6ff]">NOW EXPLORING</p><h2 className="mb-1 mt-2 text-2xl font-medium">{source.name}</h2><p className="m-0 max-w-[230px] truncate text-xs text-[#d0ddf9]">{source.label}</p></div>
                <Waves size={27} strokeWidth={1.4} aria-hidden="true" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 sm:px-4">
              <p className="m-0 text-xs text-muted">ปรับภาพได้โดยไม่เปลี่ยนข้อมูลสินค้าในร้าน</p>
              <button type="button" onClick={() => { if (animating) setPaused(true); else { setPaused(false); setMotionOptIn(true); } }} aria-pressed={animating} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                {animating ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{animating ? 'หยุดภาพ' : paused ? 'เล่นต่อ' : 'เล่นเอฟเฟกต์'}
              </button>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3" role="group" aria-label="เลือกภาพตัวอย่าง">
            {presets.map(preset => <button type="button" key={preset.name} onClick={() => selectPreset(preset)} aria-pressed={source.src === preset.src} className={`relative overflow-hidden rounded-2xl border bg-white p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${source.src === preset.src ? 'border-brand ring-1 ring-brand' : 'border-line hover:border-[#a5a8d4]'}`}>
              <div className="relative h-20 overflow-hidden rounded-xl bg-[#17233e] sm:h-24"><img src={preset.src} alt="" className="h-full w-full object-cover" />{source.src === preset.src && <span className="absolute right-2 top-2 rounded-full bg-white p-1 text-brand"><Check size={12} aria-hidden="true" /></span>}</div>
              <span className="mb-1 mt-2 block px-1 text-xs font-medium sm:text-sm">{preset.name}</span>
            </button>)}
          </div>
        </section>
        <aside className="rounded-[28px] border border-line bg-white p-6" aria-labelledby="ripple-controls-title">
          <div className="mb-7 flex items-center justify-between gap-3"><h2 id="ripple-controls-title" className="m-0 flex items-center gap-2 text-base font-semibold"><SlidersHorizontal size={18} aria-hidden="true" />ปรับผิวน้ำ</h2><span className="text-[10px] tracking-[.13em] text-muted">LIVE PREVIEW</span></div>
          <div className="space-y-6">
            {sliders.map(slider => <div key={slider.key}>
              <div className="mb-3 flex items-center justify-between gap-3"><label htmlFor={id + slider.key} className="text-sm font-medium">{slider.label}</label><output htmlFor={id + slider.key} className="min-w-12 rounded-md bg-paper px-2 py-1 text-right text-xs tabular-nums text-muted">{params[slider.key].toFixed(slider.key === 'scale' ? 1 : 3)}</output></div>
              <input id={id + slider.key} type="range" min={slider.min} max={slider.max} step={slider.step} value={params[slider.key]} onChange={event => setParams(current => ({ ...current, [slider.key]: Number(event.target.value) }))} className="m-0 block h-6 w-full cursor-pointer accent-brand" />
            </div>)}
          </div>
          <div className="my-7 border-t border-line" />
          <label htmlFor={id + 'image'} className="mb-3 block text-sm font-medium">ลองภาพของคุณ</label>
          <input ref={fileRef} id={id + 'image'} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="sr-only" aria-describedby={id + 'upload-hint'} />
          <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#b1b6dd] bg-paper px-3 text-sm font-medium text-brand hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"><ImagePlus size={18} aria-hidden="true" />เลือกภาพจากเครื่อง</button>
          <p id={id + 'upload-hint'} className="mb-0 mt-3 text-xs leading-6 text-muted">JPG, PNG หรือ WebP ไม่เกิน 10 MB<br />ภาพอยู่ในเบราว์เซอร์ ไม่ส่งไปยังเซิร์ฟเวอร์</p>
          {error && <p role="alert" className="mt-3 text-xs leading-6 text-danger">{error}</p>}
          <button type="button" onClick={reset} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm text-ink hover:bg-paper"><RotateCcw size={15} aria-hidden="true" />คืนค่าเริ่มต้น</button>
          <p className="mb-0 mt-5 text-[11px] leading-6 text-muted">เริ่มต้นตามการตั้งค่าลดการเคลื่อนไหวของอุปกรณ์ กดเล่นเอฟเฟกต์เพื่อเปิดเฉพาะภาพนี้ได้ ปุ่มพักเอฟเฟกต์ของเว็บไซต์ยังมีผลเสมอ</p>
        </aside>
      </div>
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-muted"><p className="m-0">RAY ATELIER · ภาพประกอบสำหรับทดลอง ไม่ใช้ตัดสินสีหรือลวดลายของปลาจริง</p><Link href="/#collection" className="inline-flex min-h-11 items-center gap-2 font-medium text-brand no-underline">เลือกชมปลาของเรา<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    </main>
  </div>;
}
