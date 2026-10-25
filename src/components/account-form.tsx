'use client';
import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import ThemeCredit from './theme-credit';
import OceanAtmosphere from './ocean-atmosphere';
import OceanCurrent from './ocean-current';
import LoginScene from './login-scene';
import {useRouter} from 'next/navigation';
import {ArrowLeft,ArrowRight,ShieldCheck,AlertCircle,UserRound,ContactRound,Phone,LockKeyhole,LogIn,UserPlus,Waves,Eye,EyeOff} from 'lucide-react';
import type {Data} from '@/lib/types';

export default function AccountForm({register=false}:{register?:boolean}){
 const router=useRouter();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[demo,setDemo]=useState(false);
 const [showPassword,setShowPassword]=useState(false);
 useEffect(()=>{let active=true;fetch('/api/store',{cache:'no-store'}).then(r=>r.ok?r.json():null).then((d:Data|null)=>{if(active)setDemo(!!d?.settings.demo_mode||!!d?.local_demo);}).catch(()=>{});return()=>{active=false;};},[]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;setBusy(true);setError('');
  try{
   const data=Object.fromEntries(new FormData(e.currentTarget).entries());
   const response=await fetch('/api/store',{method:'POST',headers:{'Content-Type':'application/json','X-Ray-Request':'1'},body:JSON.stringify({action:register?'register':'login',data})});
   const result=await response.json();if(!response.ok)throw new Error(result.error||'ทำรายการไม่สำเร็จ กรุณาลองใหม่');
   router.replace('/');
  }catch(e){setError((e as Error).message);setBusy(false);}
 }
 return <div className={'account-page'+(register?'':' login-ocean')}>
  {register?<OceanAtmosphere/>:<><div className="login-backdrop" aria-hidden="true"/><OceanCurrent/></>}
  <header className="account-header flex items-center justify-between gap-5"><Link href="/" className="brand flex items-center gap-3"><img src="/icon.svg" alt=""/><span>Ray Atelier<small>STINGRAY SELECTED</small></span></Link><Link href="/" className="text-button"><ArrowLeft size={16}/>กลับหน้าร้าน</Link></header>
  {demo&&<div className="demo-banner">ระบบสาธิต · ห้ามโอนเงินจริงและกรอกข้อมูลส่วนตัวจริง</div>}
  <main className="account-layout grid items-center">
   {register?<section className="account-story"><div className="eyebrow flex items-center gap-2.5"><Waves size={18} aria-hidden="true"/>SELECTED WITH CARE</div><h1>พบกระเบนตัวที่ใช่<br/><em>ดูแลทุกขั้นตอน</em></h1><p>เลือกปลารายตัว นัดรับ และติดตามคำสั่งซื้อได้ในบัญชีของคุณ</p><div className="account-art"><img src="/theme/ocean-scene.svg" alt="ภาพประกอบปลากระเบนในธีมใต้น้ำ"/><small>ภาพประกอบสายพันธุ์</small></div><p className="account-assurance"><ShieldCheck size={19}/>เลือกรายตัว · ติดตามการส่งมอบได้ในที่เดียว</p></section>:<LoginScene/>}
   <section className="account-card" aria-labelledby="account-title"><div className="account-symbol">{register?<UserPlus size={29} aria-hidden="true"/>:<LogIn size={29} aria-hidden="true"/>}</div><div className="eyebrow flex items-center gap-2.5">{register?'CREATE YOUR ACCOUNT':'WELCOME BACK'}</div><h2 id="account-title">{register?'สร้างบัญชีของคุณ':'ยินดีต้อนรับกลับ'}</h2><p>{register?'สมัครเพื่อเลือกปลา จองวันรับ และติดตามทุกขั้นตอน':'เข้าสู่ระบบเพื่อดูคำสั่งซื้อ หรือจัดการร้านค้า'}</p>
    {error&&<div className="account-error flex items-start gap-2.5" role="alert"><AlertCircle size={18}/><span>{error}</span></div>}
    <form onSubmit={submit} aria-label={register?'สมัครสมาชิก':'เข้าสู่ระบบ'}>
     {register&&demo&&<p className="hint">ใช้ชื่อและเบอร์โทรสมมติสำหรับทดลองระบบ</p>}
     <label className="field block mb-[18px]"><span><UserRound size={17} aria-hidden="true"/>ชื่อผู้ใช้ <i>*</i></span><input name="username" required maxLength={40} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="ชื่อผู้ใช้ของคุณ" disabled={busy}/></label>
     {register&&<><label className="field block mb-[18px]"><span><ContactRound size={17} aria-hidden="true"/>ชื่อและนามสกุล <i>*</i></span><input name="full_name" required maxLength={100} autoComplete="name" disabled={busy}/></label><label className="field block mb-[18px]"><span><Phone size={17} aria-hidden="true"/>เบอร์โทรศัพท์ <i>*</i></span><input name="phone" type="tel" required pattern="0[0-9]{8,9}" autoComplete="tel" placeholder="08xxxxxxxx" disabled={busy}/></label></>}
     <label className="field block mb-[18px]"><span id="account-password-label"><LockKeyhole size={17} aria-hidden="true"/>รหัสผ่าน <i>*</i></span><div className="account-password relative"><input aria-labelledby="account-password-label" name="password" type={showPassword?'text':'password'} required minLength={register?10:undefined} maxLength={128} autoComplete={register?'new-password':'current-password'} placeholder={register?'อย่างน้อย 10 ตัวอักษร':'รหัสผ่านของคุณ'} disabled={busy}/>{!register&&<button type="button" className="password-toggle absolute grid place-items-center" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?'ซ่อนรหัสผ่าน':'แสดงรหัสผ่าน'} aria-pressed={showPassword} disabled={busy}>{showPassword?<EyeOff size={19} aria-hidden="true"/>:<Eye size={19} aria-hidden="true"/>}</button>}</div></label>
     <button className="primary inline-flex items-center justify-center gap-2.5 wide" disabled={busy}>{busy?'กำลังดำเนินการ…':register?'สมัครสมาชิก':'เข้าสู่ระบบ'}<ArrowRight size={17}/></button>
    </form>
    <p className="switch">{register?'มีบัญชีแล้ว?':'ยังไม่มีบัญชี?'} <Link className="text-button" href={register?'/login':'/register'}>{register?<LogIn size={17} aria-hidden="true"/>:<UserPlus size={17} aria-hidden="true"/>}{register?'เข้าสู่ระบบ':'สมัครสมาชิก'}</Link></p>
    {!register&&<div className="login-card-note flex items-center justify-center gap-2"><ShieldCheck size={17} aria-hidden="true"/><span>บัญชีเดียวสำหรับลูกค้าและเจ้าของร้าน</span></div>}
   </section>
  </main>
  <ThemeCredit/>
 </div>;
}

