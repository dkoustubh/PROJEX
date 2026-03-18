import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: { department: true }
  });
  
  const depts: Record<string, number> = {};
  users.forEach(u => {
    const d = u.department || "NULL";
    depts[d] = (depts[d] || 0) + 1;
  });
  
  console.log("Current Department Distribution:");
  console.log(JSON.stringify(depts, null, 2));

  // Update HR to HR Admin
  const res = await prisma.user.updateMany({
    where: { department: "HR" },
    data: { department: "HR Admin" }
  });
  console.log(`Migrated ${res.count} users from HR to HR Admin`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
