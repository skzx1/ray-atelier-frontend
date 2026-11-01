# Deploy Ray Atelier บน Render ด้วย Docker

ไฟล์ `render.yaml` เตรียม Web Service แบบ Docker สองตัว แยก repo Frontend และ Backend โดยใช้แผน Free อย่างชัดเจน ฐานข้อมูลต้องเป็น PostgreSQL ภายนอกที่เก็บข้อมูลถาวร เช่นฐานข้อมูลร้านเดิม ห้ามใช้ PGlite หรือ filesystem ของ Free Web Service เก็บข้อมูลจริง

การเปิดแบบนี้ให้ URL สาธารณะ HTTPS จาก Render และไม่ต้องเปิดคอมพิวเตอร์เครื่องพัฒนาไว้

## การตั้งค่าบริการ

| รายการ | Backend | Frontend |
| --- | --- | --- |
| Repository | skzx1/ray-atelier-backend | skzx1/ray-atelier-frontend |
| Branch | deploy/render-docker | deploy/render-docker |
| Runtime | Docker | Docker |
| Dockerfile | ./Dockerfile | ./Dockerfile |
| Plan | Free | Free |
| Region | Singapore | Singapore |
| PORT | 10000 | 10000 |
| Health Check | /api/health | / |

Render กำหนด PORT ตอนรัน Container; server ของทั้งสอง image รับที่ 0.0.0.0 อยู่แล้ว ไม่ใช้ Docker Compose ของเครื่อง local บน Render

## ลำดับ Deploy ที่หลีกเลี่ยง URL วนกัน

1. ลงชื่อเข้าใช้ Render และอนุญาตให้บริการเข้าถึงสอง repo ที่เกี่ยวข้อง
2. สร้าง Backend ก่อน ใส่ `DATABASE_URL` ของ PostgreSQL ที่เตรียม schema แล้วเป็น secret runtime ส่วน `APP_URL` ระหว่างตั้งค่าใช้ `https://unconfigured.invalid` เพื่อปฏิเสธคำขอเขียนทั้งหมดจนทราบ URL Frontend
3. รอ Backend deploy สำเร็จ และจด URL HTTPS ที่ Render ส่งกลับจริง ไม่เดาหรือแต่ง URL ล่วงหน้า
4. สร้าง Frontend โดยตั้ง `BACKEND_URL` เป็น URL HTTPS ของ Backend จากข้อ 3 ก่อน Build; Render ส่งตัวแปรนี้เข้า Docker build argument ให้ Next.js บันทึก API proxy ที่ถูกต้อง
5. เมื่อทราบ URL HTTPS ของ Frontend ให้แก้ `APP_URL` ของ Backend เป็น URL นี้ แล้ว redeploy Backend
6. ทดสอบ `/api/health` ผ่าน URL Frontend ให้ตอบ `status: ok` แล้วทดสอบเข้าสู่ระบบ แสดงปลา สั่งซื้อ ส่งหลักฐาน ตรวจชำระ และหน้าจอมือถือ

ถ้าใช้ Blueprint ต้องกรอกค่าที่ `sync: false` ผ่าน Render เท่านั้น ห้ามใส่ connection string ลง Git ให้ใช้ URL Bootstrap ที่ตรวจรูปแบบได้ขณะตั้งค่า แล้วเปลี่ยนเป็น URL ที่ Render สร้างให้จริงตามลำดับข้างต้น

สำหรับฐานข้อมูลร้านเดิมที่มี schema 001 แล้ว ไม่ต้อง reset หรือ seed ข้อมูลซ้ำ ถ้าเป็นฐานข้อมูลใหม่ ให้ใช้ image target `tools` รัน migration และข้อมูลอ้างอิงก่อนเปิด Backend โดยส่ง DATABASE_URL เป็น environment runtime จากไฟล์ลับที่อยู่นอก Git ห้ามฝังใน Dockerfile หรือ build arguments

## การเก็บข้อมูลและ HTTPS

รูปแนบและ session ของระบบเก็บใน PostgreSQL ผ่าน API จึงคงอยู่แม้ Render สร้าง Container ใหม่ สำหรับโดเมนออนไลน์ต้องใช้ HTTPS และ `APP_URL` ต้องตรงกับ origin ของ Frontend เพื่อให้ SameSite/HttpOnly/Secure cookie และการตรวจ Origin ทำงาน

Free Web Service ไม่รับ private-network inbound จึงให้ Frontend proxy ไป URL HTTPS สาธารณะของ Backend ไม่ใช้ host `backend:4000` จาก Compose และไม่ส่ง DATABASE_URL ไป Frontend

## ค่าใช้จ่ายและข้อจำกัด

ตาม Render Free: Web Service พักเมื่อไม่มี traffic 15 นาที อาจรอประมาณหนึ่งนาทีเมื่อตื่น และ Free instance hours รวม 750 ชั่วโมงต่อ workspace ต่อเดือน (นับทั้งสองบริการ) ไม่ได้มีโควตาแยก 750 ชั่วโมงต่อบริการ จึงเหมาะกับเว็บสาธิตโครงงาน

Render PostgreSQL ฟรีหมดอายุหลัง 30 วัน จึงไม่ได้สร้างฐานข้อมูลชนิดนั้นใน Blueprint นี้ หากต้องเปิด 24 ชั่วโมงหรือให้บริการเชิงพาณิชย์ ให้เลือกแผนเสียเงินหลังตกลงงบประมาณและกำหนดสำรองข้อมูลแล้ว

อ้างอิง: https://render.com/docs/docker และ https://render.com/docs/free
