import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "E-posta adresi gereklidir")
    .email("Geçerli bir e-posta adresi giriniz"),
  password: z
    .string()
    .min(6, "Şifre en az 6 karakter olmalıdır"),
});

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, "İsim en az 2 karakter olmalıdır"),
  email: z
    .string()
    .min(1, "E-posta adresi gereklidir")
    .email("Geçerli bir e-posta adresi giriniz"),
  password: z
    .string()
    .min(6, "Şifre en az 6 karakter olmalıdır"),
  role: z
    .enum(["STUDENT", "TEACHER", "ADMIN"], {
      errorMap: () => ({ message: "Geçersiz rol seçimi" }),
    })
    .optional()
    .default("STUDENT"),
});

export const courseSchema = z.object({
  title: z
    .string()
    .min(2, "Ders başlığı en az 2 karakter olmalıdır"),
  shortDescription: z
    .string()
    .optional(),
  content: z
    .string()
    .optional(),
  description: z
    .string()
    .optional(),
  published: z
    .boolean()
    .optional()
    .default(true),
});

export const lessonSchema = z.object({
  title: z
    .string()
    .min(2, "Ders konusu başlığı en az 2 karakter olmalıdır"),
  content: z
    .string()
    .optional(),
  order: z
    .number()
    .int("Sıra numarası tam sayı olmalıdır")
    .min(0, "Sıra numarası 0 veya daha büyük olmalıdır")
    .optional()
    .default(0),
});

export const assignmentSchema = z.object({
  title: z
    .string()
    .min(2, "Ödev başlığı en az 2 karakter olmalıdır"),
  description: z
    .string()
    .optional(),
  dueDate: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Geçerli bir tarih formatı giriniz" }
    ),
  maxGrade: z.coerce
    .number()
    .int("Maksimum puan tam sayı olmalıdır")
    .min(1, "Maksimum puan en az 1 olmalıdır")
    .max(1000, "Maksimum puan en fazla 1000 olabilir")
    .optional()
    .default(100),
  courseId: z
    .string()
    .min(1, "Ders seçimi gereklidir"),
});

export const submissionSchema = z.object({
  content: z
    .string()
    .min(1, "İçerik boş olamaz"),
  assignmentId: z
    .string()
    .min(1, "Ödev seçimi gereklidir"),
});

export const announcementSchema = z.object({
  title: z
    .string()
    .min(2, "Duyuru başlığı en az 2 karakter olmalıdır"),
  content: z
    .string()
    .min(1, "Duyuru içeriği boş olamaz"),
  courseId: z
    .string()
    .min(1, "Ders seçimi gereklidir"),
});

export const profileSchema = z.object({
  name: z
    .string()
    .min(2, "İsim en az 2 karakter olmalıdır"),
  about: z
    .string()
    .optional(),
});

export const userUpdateSchema = z.object({
  name: z
    .string()
    .min(2, "İsim en az 2 karakter olmalıdır"),
  email: z
    .string()
    .min(1, "E-posta adresi gereklidir")
    .email("Geçerli bir e-posta adresi giriniz"),
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"], {
    errorMap: () => ({ message: "Geçersiz rol seçimi" }),
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CourseInput = z.infer<typeof courseSchema>;
export type LessonInput = z.infer<typeof lessonSchema>;
export type AssignmentInput = z.infer<typeof assignmentSchema>;
export type SubmissionInput = z.infer<typeof submissionSchema>;
export type AnnouncementInput = z.infer<typeof announcementSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
