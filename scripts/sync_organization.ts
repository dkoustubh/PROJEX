const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const NEW_DEPTS = [
  "IT", 
  "Mechanical Design", 
  "R&D", 
  "Electrical Design", 
  "HR Admin", 
  "Purchase", 
  "Sales", 
  "Controlls", 
  "Mechanical Workshop", 
  "Electrical Workshop", 
  "Walter", 
  "Installation & Commissioning", 
  "Finance"
];

async function sync() {
  console.log("🚀 Starting Organization Sync...");

  // 1. Migrate Users from legacy departments
  console.log("Step 1: Migrating Users...");
  
  // R&D – IT -> Split or move to IT (defaulting to IT for now, users can adjust)
  const rdItUsers = await prisma.user.updateMany({
    where: { department: "R&D – IT" },
    data: { department: "IT" }
  });
  console.log(`- Moved ${rdItUsers.count} users from 'R&D – IT' to 'IT'`);

  // HR -> HR Admin
  const hrUsers = await prisma.user.updateMany({
    where: { department: "HR" },
    data: { department: "HR Admin" }
  });
  console.log(`- Moved ${hrUsers.count} users from 'HR' to 'HR Admin'`);

  // 2. Sync DepartmentSettings table
  console.log("Step 2: Syncing DepartmentSettings...");
  for (const dept of NEW_DEPTS) {
    await prisma.departmentSetting.upsert({
      where: { department: dept },
      update: {}, // No change if exists
      create: {
        department: dept,
        reminderEnabled: true,
        reminderTime: "17:00",
        lastCronSuccess: new Date()
      }
    });
  }
  
  // Remove old departments from settings if they don't match the new list
  const allSettings = await prisma.departmentSetting.findMany();
  for (const setting of allSettings) {
    if (!NEW_DEPTS.includes(setting.department)) {
      console.log(`- Removing legacy setting for: ${setting.department}`);
      await prisma.departmentSetting.delete({ where: { department: setting.department } });
    }
  }

  // 3. Sync Archive Directories (Optional but good for structure)
  console.log("Step 3: Organization Sync Complete.");
}

sync()
  .catch(e => console.error("❌ Sync Failed:", e))
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
