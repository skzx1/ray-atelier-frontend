# Ray Atelier Frontend

หน้าร้านและระบบจัดการร้าน Ray Atelier ใช้ Next.js, React, TypeScript และ Tailwind CSS แยก Backend ผ่าน `BACKEND_URL`

## รันและ deploy

ตั้ง `BACKEND_URL` เป็น origin ของ Backend จากนั้นรัน `npm ci`, `npm run dev` หรือ `npm run build` และ `npm start` มี Dockerfile และ Dockerfile.vercel สำหรับ Vercel Container

หน้าเข้าสู่ระบบ `/login` และสมัครสมาชิก `/register` แยกจากตะกร้า `/cart` และสั่งซื้อ `/checkout` ลูกค้าดู `/orders` และ `/notifications` คนขายใช้ `/dashboard`, `/inventory`, `/payments`, `/refunds`, `/schedule`, `/species`, `/reports`, `/settings`, `/audit` Backend ตรวจสิทธิ์ทุกรายการ

การชำระเงินและคืนเงินต้องแนบภาพหลักฐาน ผู้ขายตรวจยอดจริงก่อนอนุมัติ หน้าเว็บไม่สร้างหลักฐานแทนผู้ใช้ และไม่มีปุ่มเข้าสู่ระบบด้วยบัญชีสาธารณะ

## รูปภาพ

`/photo-credits` ระบุผู้ถ่าย ภาพต้นทาง และลิงก์สัญญาอนุญาตของภาพจาก Wikimedia ภาพประกอบสายพันธุ์แยกจากภาพ Black Diamond ที่ผู้ดูแลส่งมา ไม่ได้สร้างข้อมูลสต็อกหรือราคาขายจากภาพประกอบ

## ตรวจงาน

รัน `npm run typecheck` และ `npm run build` การทดสอบผ่านเบราว์เซอร์ต้องใช้ Backend/ฐานข้อมูลทดสอบที่แยกจากฐานข้อมูลร้านจริง

ห้าม commit .env, รหัสผ่าน, หลักฐานชำระส่วนตัว, database dump, รายงานการเรียน หรือไฟล์ที่ไม่เกี่ยวกับเว็บ
