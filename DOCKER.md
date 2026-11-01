# รัน Ray Atelier ด้วย Docker

เว็บออนไลน์ใช้ Vercel Container runtime ตาม [DEPLOY-VERCEL.md](DEPLOY-VERCEL.md) ส่วนคำสั่ง Compose ด้านล่างใช้สำหรับรันในเครื่อง

วางสอง repository ไว้ข้างกัน:

```text
workspace/
  ray-atelier-frontend/
  ray-atelier-backend/
```

ใช้ Docker Desktop ที่เปิด Linux Engine แล้ว จากโฟลเดอร์ `ray-atelier-frontend` เรียก:

บน Windows หากพบ `sailor-ingest.sock: The file cannot be accessed by the system` ตอนเปิดผ่านแอปช่วยพัฒนา ให้ปิด Docker ที่ค้างแล้วเปิด Docker Desktop จาก Start menu หรือ Windows Explorer ก่อนรันสคริปต์ ไม่จำเป็นต้อง Factory Reset

```powershell
./scripts/start-docker.ps1
```

สคริปต์สร้าง `.env.docker` พร้อมรหัสฐานข้อมูลสุ่มเมื่อรันครั้งแรก จากนั้น Build และเปิดระบบที่ **http://127.0.0.1:3100** หากต้องการร้านสาธิตในฐานข้อมูล Docker ที่ยังว่าง:

```powershell
./scripts/start-docker.ps1 -Demo
```

โหมด Demo ใช้บัญชีและข้อมูลสมมติสำหรับทดลองซื้อขาย มีข้อความห้ามโอนเงินจริง และจะไม่ล้างข้อมูลร้านที่มีอยู่แล้ว

บน Linux/macOS ให้คัดลอก `.env.docker.example` เป็น `.env.docker` เปลี่ยนรหัสผ่านเป็นสตริงสุ่มแบบ hexadecimal แล้วรัน:

```sh
docker compose --env-file .env.docker up -d --build --wait
```

## บริการใน Compose

| Service | หน้าที่ |
| --- | --- |
| `frontend` | Next.js standalone, React, Tailwind; เปิดพอร์ต 3100 เฉพาะเครื่องนี้ |
| `backend` | Next.js standalone API พอร์ต 4000 ในเครือข่าย Docker |
| `db` | PostgreSQL 17 พร้อม named volume เก็บข้อมูลถาวร |
| `migrate` | สร้าง schema และข้อมูลอ้างอิงเมื่อเริ่มระบบ รอให้สำเร็จก่อนเปิด Backend |
| `tools` | เครื่องมือเตรียมบัญชีคนขายและข้อมูลสาธิต เปิดผ่าน profile `tools` |

Frontend proxy `/api/*` ไป `http://backend:4000` ซึ่งเป็นชื่อ service ใน Docker ไม่ใช่ localhost ของเครื่องผู้ใช้ `BACKEND_URL` ถูกกำหนดตอน Build เพราะ Next.js บันทึก rewrites ในผล Build ส่วน `APP_URL` ฝั่ง Backend ตรงกับ URL ที่ผู้ใช้เปิดเพื่อให้การตรวจ Origin ทำงาน

Session cookie ใช้ HttpOnly และ SameSite=Lax เสมอ สำหรับ Production จะตั้ง Secure ยกเว้น `APP_URL` ที่เป็น HTTP loopback แบบระบุชัด (`localhost`, `127.0.0.1`, `[::1]`) เพื่อให้ Docker ในเครื่องใช้งานผ่าน HTTP ได้ โดเมนภายนอกยังต้องใช้ HTTPS

รัน Frontend และ Backend ด้วยผู้ใช้ `node` ไม่ใช้ root ฐานข้อมูลและ Backend ไม่เปิดพอร์ตออกสู่เครื่อง Host โดยตรง `.dockerignore` ใช้ allowlist และ Dockerfile คัดลอกเฉพาะไฟล์เว็บ จึงไม่คัดลอก `.env.local`, credentials, ฐานข้อมูลเดิม หรือรายงาน SA เข้า image

## การดูแลระบบ

จากโฟลเดอร์ Frontend:

```sh
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs --tail 100 backend frontend
docker compose --env-file .env.docker down
docker compose --env-file .env.docker up -d --wait
```

`down` ปกติเก็บ named volume ไว้ หลีกเลี่ยง `down -v` ถ้าต้องการเก็บข้อมูล

สร้างบัญชีคนขายสำหรับร้านใหม่ที่ไม่ได้เลือก Demo:

```sh
docker compose --env-file .env.docker --profile tools run --rm tools npm run db:seller
```

รหัสผ่านสุ่มถูกเก็บใน volume `private_setup` อ่านเองได้ด้วย:

```sh
docker compose --env-file .env.docker --profile tools run --rm tools cat .local-data/seller-access.txt
```

อย่าเผยแพร่ผลคำสั่งอ่านรหัสผ่านหรือ commit `.env.docker` เปลี่ยนรหัสผ่านฐานข้อมูลในไฟล์อย่างเดียวจะไม่เปลี่ยนรหัสของฐานข้อมูลที่อยู่ใน volume เดิม

เมื่อแก้โค้ด ให้เรียกสคริปต์เริ่มระบบอีกครั้งเพื่อ Build image ใหม่ การแก้พอร์ตทำได้ที่ `FRONTEND_PORT` ใน `.env.docker` และต้องเปิด URL ที่ใช้พอร์ตเดียวกัน

Docker ชุดนี้รันจริงในเครื่อง ยังไม่ได้ย้ายโดเมนออนไลน์เดิม การเปิดบนเซิร์ฟเวอร์สาธารณะต้องกำหนด HTTPS/reverse proxy และ `APP_URL` เป็นโดเมนจริง แล้ว Build Frontend ด้วยปลายทาง Backend ของเครือข่ายนั้น

การ Deploy ไป Render แบบ Docker และรับ URL HTTPS สาธารณะ เตรียมไว้ใน [DEPLOY-RENDER.md](DEPLOY-RENDER.md) และ `render.yaml`
