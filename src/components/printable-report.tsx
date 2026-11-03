'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,Printer} from 'lucide-react';
import {statusLabels,type Data,type Report,type Settings} from '@/lib/types';

type Snapshot={report:Report;settings:Settings;issuedAt:string};
const amount=(satang:number)=>new Intl.NumberFormat('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2}).format(satang/100);
const issued=(date:string)=>new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'long',timeStyle:'short'}).format(new Date(date));

export default function PrintableReport(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [error,setError]=useState('');
 const [access,setAccess]=useState<'login'|'forbidden'|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   try{
    const response=await fetch('/api/store',{cache:'no-store',signal:controller.signal});
    const data:Data&{error?:string}=await response.json();
    if(!response.ok)throw new Error(data.error||'โหลดรายงานไม่สำเร็จ');
    if(data.user?.role!=='seller'||!data.report){setAccess(data.user?'forbidden':'login');return;}
    setSnapshot({report:data.report,settings:data.settings,issuedAt:new Date().toISOString()});
   }catch(e){if(!controller.signal.aborted)setError((e as Error).message);}
  }
  void load();
  return()=>controller.abort();
 },[]);

 async function print(){await document.fonts.ready;window.print();}

 if(!snapshot)return <main className="print-report-page"><section className="print-report-sheet print-report-message">
  <h1>รายงานยอดเงินและสต็อก</h1>
  {access?<><p>{access==='login'?'กรุณาเข้าสู่ระบบด้วยบัญชีคนขายเพื่อเปิดรายงาน':'รายงานนี้เปิดได้เฉพาะบัญชีคนขาย'}</p><Link href={access==='login'?'/login':'/'}>{access==='login'?'เข้าสู่ระบบ':'กลับหน้าร้าน'}</Link></>:error?<><p role="alert">{error}</p><button onClick={()=>window.location.reload()}>ลองใหม่</button></>:<p role="status">กำลังโหลดรายงาน…</p>}
 </section></main>;

 const {report,settings,issuedAt}=snapshot;
 const available=report.inventory.filter(r=>r.status==='available').reduce((sum,r)=>sum+r.fish_count,0);
 return <main className="print-report-page">
  <nav className="print-report-toolbar" aria-label="เครื่องมือรายงาน">
   <Link href="/reports"><ArrowLeft size={17}/>กลับหน้ารายงาน</Link>
   <div><button onClick={print}><Printer size={18}/>พิมพ์ / บันทึก PDF</button><p>เลือกบันทึกเป็น PDF ได้ในหน้าต่างพิมพ์</p></div>
  </nav>
  <article className="print-report-sheet" aria-label="รายงานสำหรับพิมพ์">
   <header className="print-report-heading">
    <h1>{settings.shop_name}</h1>
    <h2>รายงานยอดเงินและสต็อก</h2>
    {settings.pickup_address&&<p>{settings.pickup_address}</p>}
    {settings.contact_phone&&<p>โทร. {settings.contact_phone}</p>}
   </header>
   <div className="print-report-meta"><p>ข้อมูลสะสมของรายการที่ยังไม่ถูกเก็บประวัติ</p><p>ออกเมื่อ <time dateTime={issuedAt}>{issued(issuedAt)}</time></p></div>
   <h3>สรุปยอดเงิน</h3>
   <table className="print-report-table">
    <thead><tr><th scope="col">รายการ</th><th scope="col">จำนวนเงิน บาท</th></tr></thead>
    <tbody>
     <tr><th scope="row">เงินรับที่ตรวจผ่าน</th><td className="print-report-number">{amount(report.received_satang)}</td></tr>
     <tr><th scope="row">เงินที่คืนแล้ว</th><td className="print-report-number">{amount(report.refunded_satang)}</td></tr>
     <tr className="print-report-total"><th scope="row">เงินสดสุทธิ</th><td className="print-report-number">{amount(report.net_cash_satang)}</td></tr>
     <tr><th scope="row">เงินคืนค้าง</th><td className="print-report-number">{amount(report.pending_refund_satang)}</td></tr>
    </tbody>
   </table>
   <p className="print-report-count">คำสั่งซื้อ {report.order_count.toLocaleString('th-TH')} รายการ</p>
   <h3>สต็อกตามสายพันธุ์และสถานะ</h3>
   <table className="print-report-table print-report-stock">
    <thead><tr><th scope="col">สายพันธุ์</th><th scope="col">สถานะ</th><th scope="col">จำนวน ตัว</th></tr></thead>
    <tbody>{report.inventory.length?report.inventory.map(r=><tr key={r.species_name+'-'+r.status}><td>{r.species_name}</td><td>{statusLabels[r.status]||r.status}</td><td className="print-report-number">{r.fish_count.toLocaleString('th-TH')}</td></tr>):<tr><td colSpan={3}>ยังไม่มีข้อมูลสต็อก</td></tr>}</tbody>
   </table>
   <p className="print-report-count">ปลาพร้อมขาย {available.toLocaleString('th-TH')} ตัว</p>
   <footer className="print-report-note">เงินสดสุทธิ = เงินรับที่ตรวจผ่าน − เงินที่คืนแล้ว รายงานนี้ไม่รวมต้นทุนปลาและค่าใช้จ่ายร้าน ส่วนเงินคืนค้างคือยอดที่ยังต้องคืนให้ลูกค้า</footer>
  </article>
 </main>;
}
