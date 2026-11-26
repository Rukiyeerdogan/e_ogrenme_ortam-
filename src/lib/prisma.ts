import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

let dbUrl = process.env.DATABASE_URL || "file:./dev.db";

// Vercel serverless ortamı desteği: SQLite veritabanını yazılabilir /tmp dizinine kopyala
if (process.env.VERCEL) {
  const tmpDbPath = path.join("/tmp", "dev.db");
  const sourceDbPath = path.join(process.cwd(), "prisma", "dev.db");
  try {
    if (!fs.existsSync(tmpDbPath) && fs.existsSync(sourceDbPath)) {
      fs.copyFileSync(sourceDbPath, tmpDbPath);
    }
    if (fs.existsSync(tmpDbPath)) {
      dbUrl = `file:${tmpDbPath}`;
    }
  } catch (e) {
    console.error("Vercel /tmp SQLite kopyalama hatası:", e);
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;

