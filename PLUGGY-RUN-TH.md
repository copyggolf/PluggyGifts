# Pluggy Run – Mission 04
- ใช้ระบบ analytics, nickname, result, coupon claim, leaderboard และ admin เดิม
- 35 วินาที, มี 3 โหมด, เก็บสินค้า +50, APP +150, คอมโบ +50, Power Rush x2, กระโดด +50
- พลังหมดจะชาร์จใหม่และเสียคะแนน 100; เล่นครบ 35 วินาทีเพื่อให้สิทธิ์คูปองใช้เวลาเดียวกัน
- ก่อน deploy: สำรองฐานข้อมูลและรัน backend/upgrade-pluggy-run.sql ใน Supabase SQL Editor
- เกมจะไม่ปรากฏแก่ผู้เล่นจนกว่า RPC pluggy_run_ready จะคืน true (กันระบบคะแนนค้างเมื่อ DB ยังไม่พร้อม)
- ไม่ตั้งค่าหรือเปิดคูปองใหม่ ระบบใช้ pool ที่มีอยู่
- ทดสอบโดยใช้ฐานทดสอบหรือ transaction rollback; ไม่ใช้คูปองจริง
