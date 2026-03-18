import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrate() {
  console.log("Starting migration: 'R&D – IT' -> 'IT'");
  const updated = await prisma.user.updateMany({
    where: { department: "R&D – IT" },
    data: { department: "IT" }
  });
  console.log(`Updated ${updated.count} users.`);
}

migrate()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
