# 🤖 RoboKod Atölyesi — Robotik Kodlama E-Öğrenme Platformu

6–14 yaş arası çocuklar için özel olarak tasarlanmış, robotik kodlama ve yapay zeka atölyeleri için geliştirilmiş modern, güvenli ve çocuk dostu bir e-öğrenme platformudur.

![RoboKod Platformu](https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80)

---

## 🌟 Temel Özellikler

1. **🎨 Çocuk Dostu & Çift Tema Tasarımı**
   - **Açık Tema**: Krem (`#FFF8F0`), Canlı Turuncu (`#FF8C42`), Sıcak Lila (`#9B72CF`)
   - **Koyu Tema**: Koyu Lacivert Gece Teması (`#1A1A2E`), Neon Turuncu & Lila Vurgular
   - Çocukların kolayca tıklayabilmesi için geniş butonlar, minimum 16px yazı tipi boyutu, yuvarlak köşeler ve robot emojileri.

2. **✍️ Biçimli Metin Editörü (Rich Text Editor - Tiptap)**
   - Ders içeriği, ödev açıklaması, öğrenci ödev teslimi, öğretmen geri bildirimi, duyuru içeriği ve profil "hakkında" alanlarının tamamında **Tiptap** zengin metin editörü kullanılmaktadır.
   - Araç çubuğu: **Kalın**, *İtalik*, **H1 / H2 Başlıklar**, **Madde İşaretli Liste**, **Numaralı Liste**, **Bağlantı (Link) Ekleme/Kaldırma**.

3. **🛡️ XSS ve Güvenli Gösterim**
   - Kullanıcıların girdiği tüm HTML içerikleri `DOMPurify` (`isomorphic-dompurify`) ile sanitize edilir. Zararlı script, iframe ve event handler kodları otomatik temizlenir.

4. **🔒 Sunucu Tarafı Yetki Denetimi (RBAC)**
   - Yetkiler yalnızca arayüzde gizlenmekle kalmaz; tüm sayfalarda ve API endpoint'lerinde `getServerSession` ile doğrulanır:
     - **Öğrenci (STUDENT)**: Sadece yayınlanmış dersleri görür, derse kaydolur, kendi ödevlerini teslim eder ve notlarını görür.
     - **Eğitmen (TEACHER)**: Kendi derslerini oluşturur/düzenler, ödevler tanımlar, öğrencilere not ve zengin geri bildirim verir, duyuru yayınlar.
     - **Yönetici (ADMIN)**: Tüm dersleri ve ödevleri yönetir, `/users` ekranından kullanıcıların rollerini değiştirir ve kullanıcı silebilir.

5. **🚪 Giriş Zorunluluğu (NextAuth Middleware)**
   - Giriş (`/login`) ve Kayıt (`/register`) sayfaları dışındaki tüm platform korumalıdır. Giriş yapmamış kullanıcılar otomatik olarak giriş ekranına yönlendirilir.

6. **✅ Girdi Doğrulama (Zod)**
   - Boş zorunlu alanlar, geçersiz şifre/e-posta ve hatalı tarihler Zod şemaları ile sunucuda denetlenir ve kullanıcıya anlaşılır Türkçe hata mesajları gösterilir.

7. **🗑️ İlişkili Kayıtlar & Güvenli Silme (Cascade Delete)**
   - Bir ders silindiğinde ona bağlı konular, ödevler, teslimler ve duyurular veritabanı seviyesinde `onDelete: Cascade` ile temizlenir; uygulama asla hata vermez.

8. **🔐 Gizli Anahtarlar & Ortam Değişkenleri**
   - Veritabanı ve kimlik doğrulama anahtarları kod içerisine yazılmaz; `.env.local` ve `.env` dosyalarında tutulur. `.gitignore` ile korunur.

---

## 👥 Demo Kullanıcı Hesapları (Seed)

Veritabanını tohumladığınızda (seed) hazır gelen test hesapları:

| Rol | E-Posta | Şifre | Açıklama |
|---|---|---|---|
| 👑 **Yönetici (Admin)** | `admin@robokod.com` | `Admin123!` | Tam yetkili platform yöneticisi |
| 👩‍🏫 **Eğitmen (Öğretmen)** | `ogretmen@robokod.com` | `Ogretmen123!` | Robotik Kodlama Atölye Eğitmeni |
| 👦 **Öğrenci** | `ogrenci@robokod.com` | `Ogrenci123!` | 10 yaşında meraklı robot kaşifi |

---

## 🚀 Yerel Kurulum & Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın
`.env.local` dosyasını düzenleyin:
```env
DATABASE_URL="postgresql://kullanici:sifre@host:5432/robokod?schema=public"
NEXTAUTH_SECRET="guclu-bir-gizli-anahtar"
NEXTAUTH_URL="http://localhost:3000"
```

> **İpucu:** Ücretsiz PostgreSQL için [Neon.tech](https://neon.tech) veya [Supabase](https://supabase.com) kullanabilirsiniz.

### 3. Veritabanını Senkronize Edin & Örnek Verileri Yükleyin
```bash
npx prisma db push
npm run seed
```

### 4. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresine gidin.

---

## 🌐 GitHub & Vercel'e Dağıtım (Deployment)

### Adım 1: GitHub'a Gönderin
```bash
git init
git add .
git commit -m "feat: RoboKod Atölyesi temel e-öğrenme platformu"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADINIZ/robokod-atolyesi.git
git push -u origin main
```

### Adım 2: Vercel'e Yükleyin
1. [vercel.com](https://vercel.com) adresine gidin ve GitHub deponuzu seçin.
2. **Environment Variables** bölümüne şunları ekleyin:
   - `DATABASE_URL`: (Neon/Supabase PostgreSQL bağlantı adresiniz)
   - `NEXTAUTH_SECRET`: (Rastgele 32+ karakterlik bir dize)
   - `NEXTAUTH_URL`: `https://projeniz.vercel.app`
3. **Deploy** butonuna tıklayın. Vercel otomatik olarak `postinstall` script'iyle `prisma generate` komutunu çalıştıracak ve projeyi derleyecektir.

