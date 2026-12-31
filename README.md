# FieldOps Control System

**نظام إدارة ومراقبة الموظفين والعاملين في الميدان**

## 📦 نظرة عامة

FieldOps هو نظام متكامل لإدارة وتتبع الموظفين والعاملين في الميدان (VENDEUR, LIVREUR, CHAUFFEUR, CREATOR) مع:

- ✅ **Dashboard** - لوحة تحكم (Next.js + NextAuth)
- ✅ **Agent App** - تطبيق الموظفين (React Native)
- ✅ **Microservices** - 7 خدمات متخصصة
- ✅ **Real-time Monitoring** - GPS, WhatsApp, MDM, Alerts

## 🏗️ البنية

```
apps/
  ├── dashboard/    (Next.js - Port 3000)
  └── agent/        (React Native)
  
services/
  ├── api/          (Port 4000)
  ├── whatsapp-logger/    (Port 4001)
  ├── content-guard/      (Port 4002)
  ├── evidence-vault/     (Port 4003)
  ├── gps-engine/         (Port 4004)
  ├── mdm-service/        (Port 4005)
  ├── alert-engine/       (Port 4006)
  └── creator-module/     (Port 4007)

packages/
  ├── db/     (Prisma + PostgreSQL)
  └── shared/ (Types & Utils)
```

## 🚀 التشغيل السريع

### المتطلبات
- Node.js >= 20.12
- pnpm 9 (`npm install -g pnpm@9`)
- Docker Desktop (على Windows يحتاج WSL 2)
- Git

### الخطوات

نفس الأوامر على Windows (PowerShell) و macOS و Linux:

```bash
# 1. تثبيت المكتبات
pnpm install

# 2. إنشاء .env و .env.local بمفاتيح جديدة (لا يستبدل الملفات الموجودة)
pnpm env:setup

# 3. تشغيل PostgreSQL و Redis وتخزين الملفات
pnpm infra:up

# 4. إنشاء الجداول والبيانات التجريبية
pnpm db:migrate:prod
pnpm db:seed

# 5. تشغيل لوحة التحكم وجميع الخدمات
pnpm dev
```

### الدخول الأول

- الهاتف: `+212600000001`
- كلمة السر: قيمة `ADMIN_PASSWORD` في ملف `.env.local`

الموظف لا يستطيع الدخول حتى يحدد له المدير كلمة سر عبر `PUT /api/v1/employees/:id/password`.

### قاعدة بيانات موجودة من قبل

إذا كانت الجداول موجودة بدون سجل migrations، خذ نسخة احتياطية، وتأكد أن الجداول مطابقة، ثم نفّذ مرة واحدة قبل `pnpm db:migrate:prod`:

```bash
node scripts/with-env.mjs pnpm --filter @field-ops/db exec prisma migrate resolve --applied 20260601000000_init
```

## 🌐 الروابط

- Dashboard: http://localhost:3000
- API: http://localhost:4000
- تخزين الملفات (VersityGW، متوافق مع S3): http://localhost:9000
- Prisma Studio: http://localhost:5555

## 🔐 متغيرات البيئة

ينشئها الأمر `pnpm env:setup`:

- `.env` تستعمله حاويات Docker
- `.env.local` تستعمله أوامر `pnpm dev` و `pnpm db:*`

أكمل يدويا بيانات WhatsApp و SMTP والدومين عند الحاجة.

### ربط WhatsApp

خدمة `whatsapp-logger` ترفض أي رسالة بدون `WHATSAPP_WEBHOOK_SECRET`. في إعدادات webhook الخاصة بـ Evolution API أضف الـ header التالي:

```
Authorization: Bearer <WHATSAPP_WEBHOOK_SECRET>
```

### الخدمات الداخلية

خدمات `creator-module` و `content-guard` و `evidence-vault` لا تقبل إلا الطلبات التي تحمل `x-internal-secret` (قيمة `INTERNAL_SERVICE_SECRET`).

## 📋 الأوامر المتاحة

```bash
# التطوير
pnpm dev           # شغّل جميع الخدمات
pnpm build         # بناء للإنتاج
pnpm lint          # فحص الأخطاء
pnpm typecheck     # تحقق من الأنواع

# قاعدة البيانات
pnpm db:migrate    # تطبيق الهجرات
pnpm db:seed       # ملء البيانات
pnpm db:studio     # Prisma Studio
```

## 🐳 Docker Deployment

```bash
# بناء كل الخدمات وتشغيلها على جهازك (بدون pnpm dev)
docker compose up -d --build

# إنشاء حساب المدير أول مرة (كلمة السر: ADMIN_PASSWORD في .env)
docker compose run --rm db-migrate pnpm --filter @field-ops/db seed
```

للنشر على خادم، اقرأ [DEPLOYMENT.md](DEPLOYMENT.md).

## 📚 التوثيق

- [نموذج المنظومة](docs/superpowers/specs/2026-06-02-fieldops-complete-system-design.md)
- [خطة التطوير](docs/superpowers/plans/2026-06-02-plan-01-foundation.md)

## 🤝 المساهمة

```bash
git checkout -b feature/your-feature
# اعمل على الميزة
git commit -m "feat: description"
git push origin feature/your-feature
```

## 📝 الترخيص

جميع الحقوق محفوظة © 2026 FieldOps Control System

---

**Contact**: canadi205@gmail.com
