# Ray Atelier Frontend

หน้าเว็บระบบซื้อขายปลากระเบน Ray Atelier สร้างด้วย Next.js, React, TypeScript และ Tailwind CSS v4

## รันด้วย Docker

วาง repo Backend ไว้ข้าง repo นี้ เปิด Docker Desktop แล้วเรียก `./scripts/start-docker.ps1` หรือเพิ่ม `-Demo` เพื่อสร้างร้านสาธิตในฐานข้อมูล Docker ที่ว่าง เปิดเว็บที่ `http://127.0.0.1:3100` ดูรายละเอียดและคำสั่งดูแลระบบใน [DOCKER.md](DOCKER.md)

เว็บ Production: https://ray-atelier-lake.vercel.app

API Production: https://ray-atelier-backend.vercel.app

Repository คู่กัน: https://github.com/skzx1/ray-atelier-backend

## เริ่มใช้งาน

ใช้ Node.js 22 ขึ้นไป เปิด backend ที่พอร์ต 4000 ก่อน แล้วรัน:

```sh
npm ci
```

คัดลอก `.env.example` เป็น `.env.local` โดยตั้ง `BACKEND_URL=http://127.0.0.1:4000` แล้วรัน `npm run dev`

เปิด http://127.0.0.1:3000 มีหน้าร้าน `/` หน้าเข้าสู่ระบบ `/login` และสมัครสมาชิก `/register`

Browser เรียก `/api/*` บนโดเมน frontend และ Next.js proxy ไป backend ตาม `BACKEND_URL` โดยคง cookie session และไฟล์ที่ได้รับผ่าน API ให้ตั้ง `APP_URL` ฝั่ง backend เป็น origin ของ frontend ให้ตรงกัน ไม่ต้องเปิด CORS กว้างและไม่ต้องใส่ database connection string ใน frontend

## ตรวจโค้ดและ build

```sh
npm run typecheck
npm run build
```

`BACKEND_URL` ต้องกำหนดก่อน build และต้อง build ใหม่เมื่อเปลี่ยนปลายทาง backend ค่าตัวแปรนี้ใช้บนเซิร์ฟเวอร์ ไม่ใช่ `NEXT_PUBLIC_*`

## ทดสอบผ่านเบราว์เซอร์

เปิด backend ด้วย `npm run demo` และ frontend ด้วย `npm run dev` ก่อน ตั้ง `TEST_SELLER_PASSWORD` เป็นรหัสคนขายจากไฟล์ `.local-data/demo-seller-access.txt` ที่ backend สร้างให้ (ห้ามนำไฟล์นี้เข้า Git) กำหนด `TEST_SELLER_USERNAME` ได้ถ้าไม่ได้ใช้ `owner`

```sh
npx playwright install chromium
npm run test:e2e
```

สำหรับบัญชีสาธิตสาธารณะ ให้เปิด backend ด้วย `npm run demo:public` แทน แล้วรัน `npm run test:demo` ทั้งสองโหมดใช้ข้อมูล local เท่านั้น ตั้ง `PLAYWRIGHT_BASE_URL` ได้เมื่อเปลี่ยนพอร์ต frontend

## Deploy

สร้าง frontend project แยกจาก backend กำหนด `BACKEND_URL=https://your-backend.example` ใน build environment ของ frontend และตั้ง `APP_URL=https://your-frontend.example` ใน backend session cookie เป็น HttpOnly และถูกส่งผ่าน `/api` ของ frontend

โปรเจกต์ Vercel ปัจจุบันของ frontend คือ `big-d2/ray-atelier` โดยตั้ง `BACKEND_URL=https://ray-atelier-backend.vercel.app` ส่วน `.vercelignore` กรองข้อมูล local, env, dependencies และผลทดสอบออกจากไฟล์ deploy

## โครงสร้าง

- `src/app/` หน้าและ CSS
- `src/components/` หน้าร้าน บัญชี คำสั่งซื้อ และฉากใต้น้ำ
- `src/components/ui/` UI ที่ใช้ซ้ำ ตามโครงสร้าง shadcn และ alias `@/components/ui`
- `src/lib/types.ts` รูปแบบข้อมูล API และตัวช่วยแสดงผล
- `src/lib/demo.ts` บัญชีสาธิตที่ตั้งใจแสดงสาธารณะ
- `public/` ภาพประกอบและทรัพยากรที่หน้าเว็บใช้
- `tests/` ชุดทดสอบ UI

`types.ts` และ `demo.ts` เป็นสัญญาข้อมูลที่ใช้ร่วมกับ backend หากเปลี่ยนต้องปรับทั้งสอง repository ให้ตรงกัน

ภาพธีมเป็นภาพประกอบ ลิงก์เครดิตอยู่ในส่วนท้ายเว็บ ไม่มีไฟล์รายงาน SA แผนภาพ สำรอง ฐานข้อมูลจริง หรือข้อมูลเข้าสู่ระบบส่วนตัวใน repository นี้

## หน้าจอและขั้นตอนสั่งซื้อ

หน้าเข้าสู่ระบบ `/login` และสมัครสมาชิก `/register` เป็นคนละหน้า การสมัครสมาชิกไม่มีฟอร์มตะกร้าหรือการสั่งซื้ออยู่ด้วย

ลูกค้าเปิดตะกร้าที่ `/cart` แล้วไปกรอกวิธีรับ วันนัด และที่อยู่ที่ `/checkout` ปุ่มตรวจทานเปิดสรุปข้อมูลให้ยืนยันอีกครั้งก่อนสร้างคำสั่งซื้อ การกดกลับจากสรุปยังไม่จองปลาและไม่ล้างข้อมูลที่กรอก เมื่อจองสำเร็จจึงไป `/orders`

เมนูอื่นมี URL แยก เช่น `/notifications`, `/dashboard`, `/inventory`, `/payments`, `/refunds`, `/schedule`, `/species`, `/reports`, `/settings` และ `/audit` เพื่อรองรับการรีเฟรชและประวัติการนำทาง หน้าที่ไม่ตรงกับประเภทบัญชีแสดงข้อความไม่มีสิทธิ์ ส่วนการตรวจสิทธิ์ข้อมูลและธุรกรรมยังทำที่ backend

## Interactive Water Landing

หน้าแรก `/` ใช้ฉากน้ำเต็มพื้นที่เหนือคอลเลกชัน เลื่อนเมาส์เพื่อทิ้งระลอก หรือคลิก/แตะเพื่อสร้างวงกระเพื่อม มีปุ่มเข้าชมคอลเลกชันและปุ่มพักเอฟเฟกต์ของเว็บไซต์ ไม่มีแผงตั้งค่า สไลเดอร์ หรือการเลือกไฟล์ เส้นทางเก่า `/water-ripple` เปลี่ยนทางมายังหน้าแรก

`src/components/ui/water-ripple-image.tsx` เป็น Client Component ใช้ซ้ำได้ ให้ parent กำหนดความสูงเอง โดย canvas จะพอดีกับ container ตั้งภาพและค่าสี/แสงผ่าน props ในโค้ด เปิด/ปิด pointer interaction ด้วย `interactive` และซ่อนป้ายสถานะที่มองเห็นด้วย `showStatus={false}` โดยยังมีสถานะสำหรับ screen reader ฉากหน้าแรกอยู่ใน `src/components/water-landing-hero.tsx` และสไตล์ที่ `src/styles/water-landing.css` ไม่ต้องเพิ่ม context provider หรือ dependency

โครงการมี TypeScript และ Tailwind v4 พร้อมแล้ว ใช้วิธีคัดลอก UI เข้ามาจึงไม่จำเป็นต้องรัน shadcn CLI หรือเพิ่ม `components.json` ([เอกสาร shadcn](https://ui.shadcn.com/docs/components-json)) โฟลเดอร์ `ui` ช่วยแยก component ที่ใช้ซ้ำออกจากหน้าร้านและทำให้ path ตรงกับ component ที่นำเข้าจาก shadcn ส่วน CSS หลักยังอยู่ที่ `src/app/globals.css`

เริ่มต้นตาม reduced motion ผู้ใช้คลิก/แตะผิวน้ำหรือกด “เล่นเอฟเฟกต์น้ำ” เพื่อเริ่มเฉพาะฉากนี้ได้ โดยไม่เปลี่ยนค่าของเครื่อง ปุ่มพักเอฟเฟกต์ทั้งเว็บยังมีผลเสมอ หยุดวาดเมื่ออยู่นอกหน้าจอหรือแท็บถูกซ่อน และแสดงภาพนิ่งเมื่อ WebGL ใช้งานไม่ได้ Pointer events เป็น passive และใช้ touch pan-y จึงเลื่อนหน้าบนมือถือได้ ความละเอียด canvas มีเพดานพิกเซลสำหรับฉากเต็มจอ ภาพใช้ทรัพยากรใน `public/theme` จึงไม่ต้องพึ่งภาพภายนอก

ทดสอบเฉพาะฟีเจอร์นี้หลังเปิด frontend (ไม่ต้องเปิด backend):

```sh
npm run test:demo -- water-landing.spec.ts
```

## การจัดสไตล์ด้วย Tailwind

ใช้ Tailwind CSS v4 ผ่าน `@tailwindcss/postcss` และ `postcss.config.mjs` จุดนำเข้าเดียวคือ `src/app/globals.css` ซึ่งกำหนดสี `brand`, `ink`, `muted`, `line`, `paper`, `mint`, `gold`, `danger` และฟอนต์ `sans` ด้วย `@theme inline`

โครงสร้าง component ใช้ utility classes ใน JSX เช่น `flex`, `grid`, `items-center`, `gap-3` และ `overflow-hidden` สไตล์ร่วมและ scoped variants สำหรับปุ่ม ฟอร์ม ตาราง การ์ด และหน้า login อยู่ใน `src/styles/` โดยใช้ `@apply` ส่วน keyframes, gradients และการเคลื่อนฉากรายเฟรมใช้ CSS/ค่าตัวแปรเฉพาะของฉาก

ยังคง reset ของเว็บเดิมไว้แทน Preflight เพื่อรักษารูปแบบของ form, dialog และ typography คลาสชื่อเดิมบางส่วนเป็น hooks ของ animation, scoped variants และ UI tests จึงต้องคงไว้เมื่อปรับ utility classes

เมื่อต้องการแก้หน้า ให้แก้ layout ที่ JSX และแก้รูปแบบ component ที่ใช้ซ้ำใน `src/styles/` ตรวจจอ desktop/mobile ด้วย `npm run build` และ `npm run test:demo` หลังเปิด backend และ frontend ตามคำแนะนำด้านบน
