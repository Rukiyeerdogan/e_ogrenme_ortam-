import type {
  User as PrismaUser,
  Course as PrismaCourse,
  Lesson as PrismaLesson,
  Enrollment as PrismaEnrollment,
  Assignment as PrismaAssignment,
  Submission as PrismaSubmission,
  Announcement as PrismaAnnouncement,
} from "@prisma/client";

export type Role = "STUDENT" | "TEACHER" | "ADMIN";

export type User = PrismaUser;
export type Course = PrismaCourse;
export type Lesson = PrismaLesson;
export type Enrollment = PrismaEnrollment;
export type Assignment = PrismaAssignment;
export type Submission = PrismaSubmission;
export type Announcement = PrismaAnnouncement;

export interface UserWithRelations extends User {
  courses?: Course[];
  enrollments?: EnrollmentWithCourse[];
  submissions?: SubmissionWithAssignment[];
  announcements?: Announcement[];
}

export interface CourseWithRelations extends Course {
  teacher: Pick<User, "id" | "name" | "email" | "avatar">;
  lessons?: Lesson[];
  enrollments?: EnrollmentWithUser[];
  assignments?: AssignmentWithSubmissions[];
  announcements?: AnnouncementWithAuthor[];
  _count?: {
    enrollments: number;
    lessons: number;
    assignments: number;
  };
}

export interface LessonWithCourse extends Lesson {
  course: Pick<Course, "id" | "title">;
}

export interface EnrollmentWithCourse extends Enrollment {
  course: CourseWithRelations;
}

export interface EnrollmentWithUser extends Enrollment {
  user: Pick<User, "id" | "name" | "email" | "avatar" | "role">;
}

export interface AssignmentWithCourse extends Assignment {
  course: Pick<Course, "id" | "title">;
}

export interface AssignmentWithSubmissions extends Assignment {
  submissions?: SubmissionWithStudent[];
  _count?: {
    submissions: number;
  };
}

export interface SubmissionWithStudent extends Submission {
  student: Pick<User, "id" | "name" | "email" | "avatar">;
}

export interface SubmissionWithAssignment extends Submission {
  assignment: AssignmentWithCourse;
}

export interface AnnouncementWithAuthor extends Announcement {
  author: Pick<User, "id" | "name" | "avatar">;
}

export interface AnnouncementWithCourse extends Announcement {
  course: Pick<Course, "id" | "title">;
  author: Pick<User, "id" | "name" | "avatar">;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  image?: string | null;
}

export interface NavLink {
  label: string;
  href: string;
  icon: string;
  roles: Role[];
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = unknown> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
