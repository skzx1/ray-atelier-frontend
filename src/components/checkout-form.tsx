'use client';

import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { money, type Fish } from '@/lib/types';

export default function CheckoutForm({ cart, fields, disabled, onReview, onBack }: {
  cart: Fish[];
  fields: ReactNode;
  disabled: boolean;
  onReview: (form: FormData) => void;
  onBack: () => void;
}) {
  return <form aria-label="นัดรับและสั่งซื้อ" className="cart-layout grid" onSubmit={event => {
    event.preventDefault();
    if (!disabled) onReview(new FormData(event.currentTarget));
  }}>
    <section className="panel overflow-hidden bg-white form-panel">
      <h2>ข้อมูลนัดรับปลา</h2>
      {fields}
      <button type="button" className="text-button" disabled={disabled} onClick={onBack}>
        <ArrowLeft size={18} />กลับไปแก้ไขตะกร้า
      </button>
    </section>
    <section className="panel overflow-hidden bg-white cart-summary">
      <h2>ตรวจสอบรายการก่อนจอง</h2>
      <ul className="my-5 space-y-3">
        {cart.map(fish => <li key={fish.stingray_id} className="flex justify-between gap-3">
          <span>RAY {String(fish.stingray_id).padStart(3, '0')} · {fish.species_name}</span>
          <strong className="shrink-0">{money(fish.price_satang)}</strong>
        </li>)}
      </ul>
      <p className="hint">ปลาที่เลือก {cart.length} ตัว · ไม่มีค่าจัดส่งเพิ่มในระบบ</p>
      <div className="total"><span>ยอดรวม</span><strong>{money(cart.reduce((sum, fish) => sum + fish.price_satang, 0))}</strong></div>
      <div className="note flex items-start gap-3"><ShieldCheck size={18} />
        <span>ระบบจะจองปลาเมื่อยืนยันในขั้นตอนถัดไป กรุณาแนบหลักฐานชำระเงินภายใน 30 นาทีหลังจอง</span>
      </div>
      <button type="submit" className="primary inline-flex items-center justify-center gap-2.5 wide" disabled={disabled}>
        ตรวจทานและยืนยันรายการ<ArrowRight size={18} />
      </button>
    </section>
  </form>;
}
