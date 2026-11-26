import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const Role = {
  STUDENT: "STUDENT",
  TEACHER: "TEACHER",
  ADMIN: "ADMIN",
} as const;

async function main() {
  console.log("🌱 Veritabanı tohumlama (seed) başlatılıyor...");

  // Mevcut verileri temizle
  await prisma.submission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();

  const hashedPasswordAdmin = await bcrypt.hash("Admin123!", 10);
  const hashedPasswordTeacher = await bcrypt.hash("Ogretmen123!", 10);
  const hashedPasswordStudent = await bcrypt.hash("Ogrenci123!", 10);
  const hashedPasswordStudent2 = await bcrypt.hash("Ogrenci123!", 10);

  // 1. Kullanıcılar
  const admin = await prisma.user.create({
    data: {
      name: "Robotik Admin",
      email: "admin@robokod.com",
      password: hashedPasswordAdmin,
      role: Role.ADMIN,
      about: "<p>RoboKod Atölyesi platform kurucusu ve yöneticisi. 🤖 Geleceğin mühendislerini yetiştiriyoruz!</p>",
    },
  });

  const teacher = await prisma.user.create({
    data: {
      name: "Ayşe Öğretmen",
      email: "ogretmen@robokod.com",
      password: hashedPasswordTeacher,
      role: Role.TEACHER,
      about: "<p>10 yıllık Robotik Kodlama ve Scratch eğitmeni. Çocuklarla kodlama ve maker projeleri üretmeyi çok seviyorum. 🚀</p>",
    },
  });

  const student = await prisma.user.create({
    data: {
      name: "Ali Kodcu",
      email: "ogrenci@robokod.com",
      password: hashedPasswordStudent,
      role: Role.STUDENT,
      about: "<p>10 yaşındayım. Robotları, Lego Spike'ı ve oyun yapmayı çok seviyorum! 🎮🕹️</p>",
    },
  });

  const student2 = await prisma.user.create({
    data: {
      name: "Zeynep Maker",
      email: "zeynep@robokod.com",
      password: hashedPasswordStudent2,
      role: Role.STUDENT,
      about: "<p>Elektronik devreler tasarlamayı ve 3D robot parçaları basmayı öğreniyorum. ✨</p>",
    },
  });

  console.log("👤 Kullanıcılar oluşturuldu:");
  console.log(`- Admin: ${admin.email} (Admin123!)`);
  console.log(`- Öğretmen: ${teacher.email} (Ogretmen123!)`);
  console.log(`- Öğrenci: ${student.email} (Ogrenci123!)`);
  console.log(`- Öğrenci 2: ${student2.email} (Ogrenci123!)`);

  // 2. Dersler
  const course1 = await prisma.course.create({
    data: {
      title: "Scratch ile Blok Tabanlı Kodlama 101",
      shortDescription: "6-10 yaş grubu için görsel bloklarla eğlenceli oyun ve animasyon geliştirme atölyesi.",
      content: "<h2>Atölye Müfredatı ve Özel İçerikler</h2><p>Bu derste Scratch 3.0 ortamında algoritma mantığını kavrayacak, ses ve hareket bloklarını kullanarak kendi labirent oyununuzu tasarlayacaksınız.</p><p><strong>Gereksinimler:</strong> Bilgisayar veya tablet, güncel bir internet tarayıcısı.</p><ul><li>Bölüm 1: Sahne ve Kuklalar</li><li>Bölüm 2: Olaylar ve Hareket</li><li>Bölüm 3: Şartlar ve Skor Tablosu</li></ul>",
      description: "6-10 yaş grubu için görsel bloklarla eğlenceli oyun ve animasyon geliştirme atölyesi.",
      published: true,
      teacherId: teacher.id,
      lessons: {
        create: [
          {
            title: "1. Bölüm: Scratch Arayüzünü Tanıyalım",
            content: "<h2>Scratch Dünyasına Hoş Geldin!</h2><p>Bugün Scratch kedisiyle tanışacağız. Sahne, kukla ve kod blokları panelini inceleyeceğiz.</p><ul><li>Sahne (Stage) nedir?</li><li>Kuklalar (Sprites) nasıl eklenir?</li><li>Blok paleti nasıl kullanılır?</li></ul>",
            order: 1,
          },
          {
            title: "2. Bölüm: İlk Hareket ve Konuşma Kodları",
            content: "<h2>Karakterini Canlandır!</h2><p>Yeşil bayrağa tıklandığında karakterimizi 10 adım ilerletelim ve 'Merhaba Dünya!' dedirtelim.</p>",
            order: 2,
          },
        ],
      },
      assignments: {
        create: [
          {
            title: "Ödev 1: Dans Eden Robot Kuklası",
            description: "<p>Scratch'te bir robot kuklası seçin veya çizin. Tuşlara basıldığında robotun kılık değiştirmesini sağlayın.</p>",
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            maxGrade: 100,
          },
        ],
      },
      announcements: {
        create: [
          {
            title: "Dersimize Hoş Geldiniz! 🎉",
            content: "<p>Sevgili öğrencilerimiz, Scratch atölyemiz başlamıştır. İyi çalışmalar dileriz!</p>",
            authorId: teacher.id,
          },
        ],
      },
    },
  });

  const course2 = await prisma.course.create({
    data: {
      title: "Arduino ve Temel Elektronik ile Akıllı Cihazlar",
      shortDescription: "10-14 yaş grubu için temel devre elemanları, sensörler ve Arduino programlama.",
      content: "<h2>Elektronik ve Mikrodenetleyici Eğitimi</h2><p>LED yakıp söndürmeden mesafe sensörlü park radarına kadar harika projeler sizi bekliyor!</p>",
      description: "10-14 yaş grubu için temel devre elemanları, sensörler ve Arduino programlama.",
      published: true,
      teacherId: teacher.id,
      lessons: {
        create: [
          {
            title: "1. Bölüm: Devre Elemanları ve Breadboard",
            content: "<h2>Elektronik Temelleri</h2><p>Direnç nedir? LED anot-katot uçları nasıl ayırt edilir? Breadboard iç bağlantıları nasıldır?</p>",
            order: 1,
          },
        ],
      },
    },
  });

  // 3. Öğrenci Kayıtları (Ali onaylı, Zeynep beklemede)
  await prisma.enrollment.create({
    data: {
      userId: student.id,
      courseId: course1.id,
      status: "APPROVED",
    },
  });

  await prisma.enrollment.create({
    data: {
      userId: student2.id,
      courseId: course1.id,
      status: "PENDING",
    },
  });

  // 4. Öğrencinin Ödev Teslimi
  const assignment1 = await prisma.assignment.findFirst({
    where: { courseId: course1.id },
  });

  if (assignment1) {
    await prisma.submission.create({
      data: {
        assignmentId: assignment1.id,
        studentId: student.id,
        content: "<p>Öğretmenim robot kuklamı yaptım! Boşluk tuşuna basınca dönüyor ve bip sesi çıkarıyor.</p>",
        grade: 95,
        feedback: "<p>Harika bir çalışma Ali! Tebrikler! 🌟🤖</p>",
        gradedAt: new Date(),
      },
    });
  }

  console.log("✅ Seed işlemi başarıyla tamamlandı!");
}

main()
  .catch((e) => {
    console.error("❌ Seed hatası:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
