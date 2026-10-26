'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="empty flex flex-col items-center justify-center text-center"><h1>เกิดข้อผิดพลาด</h1><p>กรุณาลองโหลดหน้าอีกครั้ง</p><button onClick={reset}>ลองใหม่</button></main>;}
