'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,ArrowLeft,ArrowRight,Search,Package,RefreshCw,Download} from 'lucide-react';
import {dateOnly,methodLabels,money,statusLabels,today,type OrderScope,type OrdersPage} from '@/lib/types';
const code=(id:number)=>'RAY-'+String(id).padStart(5,'0');
export async function downloadOrdersCSV(params=new URLSearchParams()){
 const response=await fetch('/api/orders/export?'+params.toString(),{cache:'no-store'});
 if(!response.ok){const e=await response.json();throw new Error(e.error||'ดาวน์โหลดไม่สำเร็จ');}
 const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download='ray-orders-'+today()+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function OrderList({scope,seller,revision,onOpen,disabled=false}:{scope:OrderScope;seller:boolean;revision:unknown;onOpen:(id:number)=>void;disabled?:boolean}){
 const [query,setQuery]=useState(''),[delayedQuery,setDelayedQuery]=useState(''),[status,setStatus]=useState('all'),[page,setPage]=useState(1),[result,setResult]=useState<OrdersPage|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0),[exporting,setExporting]=useState(false);
 useEffect(()=>{const timer=setTimeout(()=>{setDelayedQuery(query);setPage(1);},300);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');
  const params=new URLSearchParams({scope,status,q:delayedQuery,page:String(page)});
  void(async()=>{try{const response=await fetch('/api/orders?'+params,{cache:'no-store',signal:controller.signal});const value=await response.json();if(!response.ok)throw new Error(value.error||'โหลดข้อมูลไม่สำเร็จ');if(controller.signal.aborted)return;setResult(value);if(value.page!==page)setPage(value.page);}catch(e){if(!controller.signal.aborted)setError((e as Error).message);}finally{if(!controller.signal.aborted)setLoading(false);}})();
  return()=>controller.abort();
 },[scope,status,delayedQuery,page,revision,retry]);
 async function download(){setExporting(true);try{await downloadOrdersCSV(new URLSearchParams({scope,status,q:delayedQuery}));}catch(e){setError((e as Error).message);}finally{setExporting(false);}}
 const statuses=scope==='refunds'?['all','pending','completed']:['all','pending_payment','paid','packing','ready','shipping','delivered','completed','cancelled'];
 const first=result?.total?(result.page-1)*result.page_size+1:0,last=result?Math.min(result.page*result.page_size,result.total):0;
 return <section className="panel overflow-hidden bg-white order-list" aria-label="รายการคำสั่งซื้อ" aria-busy={loading}>
  {scope!=='payments'&&<div className="tab-row">{statuses.map(s=><button className={status===s?'active':''} aria-pressed={status===s} key={s} onClick={()=>{setStatus(s);setPage(1);}}>{s==='all'?'ทั้งหมด':scope==='refunds'&&s==='pending'?'รอคืนเงิน':scope==='refunds'&&s==='completed'?'คืนแล้ว':statusLabels[s]}</button>)}</div>}
  <div className="order-toolbar"><label className="search flex items-center gap-3"><Search size={18}/><input aria-label="ค้นหาคำสั่งซื้อ" value={query} maxLength={80} onChange={e=>setQuery(e.target.value)} placeholder="หมายเลขคำสั่งซื้อ ชื่อลูกค้า หรือเบอร์โทร"/></label>{seller&&<button className="secondary inline-flex items-center justify-center gap-2.5 compact" disabled={loading||exporting||disabled||query!==delayedQuery} onClick={download}><Download size={16}/>{exporting?'กำลังดาวน์โหลด…':'ส่งออกผลค้นหา'}</button>}</div>
  {error?<div className="order-list-error" role="alert"><p>{error}</p><button className="secondary inline-flex items-center justify-center gap-2.5 compact" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={16}/>ลองใหม่</button></div>:loading?<div className="order-list-loading" role="status"><RefreshCw size={20}/>กำลังโหลดคำสั่งซื้อ…</div>:result?.orders.length?<>
   <div className="table-wrap w-full overflow-auto"><table><thead><tr><th>คำสั่งซื้อ</th><th>{seller?'ผู้ซื้อ':'รายการปลา'}</th><th>นัดรับ</th><th>ยอดรวม</th><th>สถานะ</th><th/></tr></thead><tbody>{result.orders.map(o=><tr key={o.order_id}><td><strong>{code(o.order_id)}</strong><small>{dateOnly(o.order_date)}</small></td><td>{seller?o.full_name:o.items.map(i=>i.species_name).join(', ')}<small>{seller?o.phone:o.items.length+' ตัว'}</small></td><td>{methodLabels[o.receiving_method]}<small>{dateOnly(o.requested_date)}</small></td><td><strong>{money(o.total_satang)}</strong></td><td>{scope==='refunds'?<span className={'badge '+o.refund!.refund_status}>{o.refund!.refund_status==='pending'?'รอคืนเงิน':'คืนแล้ว'}</span>:<span className={'badge '+o.order_status}>{statusLabels[o.order_status]}</span>}</td><td><button className="icon-button inline-flex shrink-0 items-center justify-center" disabled={disabled} title={'ดู '+code(o.order_id)} onClick={()=>onOpen(o.order_id)}><ArrowUpRight size={20}/></button></td></tr>)}</tbody></table></div>
   <div className="pagination flex items-center justify-between gap-[18px]"><span role="status">แสดง {first}–{last} จาก {result.total} รายการ</span><div><button className="secondary inline-flex items-center justify-center gap-2.5 compact" aria-label="หน้าก่อนหน้า" disabled={loading||page<=1} onClick={()=>setPage(p=>p-1)}><ArrowLeft size={16}/></button><span>หน้า {result.page} / {result.pages}</span><button className="secondary inline-flex items-center justify-center gap-2.5 compact" aria-label="หน้าถัดไป" disabled={loading||page>=result.pages} onClick={()=>setPage(p=>p+1)}><ArrowRight size={16}/></button></div></div>
  </>:<div className="empty flex flex-col items-center justify-center text-center"><Package size={36}/><h3>ไม่พบคำสั่งซื้อในรายการนี้</h3><p>{query||status!=='all'?'ลองเปลี่ยนคำค้นหาหรือสถานะ':'รายการใหม่จะแสดงที่นี่เมื่อมีการสั่งซื้อ'}</p></div>}
 </section>;
}
