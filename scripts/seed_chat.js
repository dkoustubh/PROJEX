const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const general = await prisma.channel.upsert({
    where: { name: 'General' },
    update: {},
    create: {
      name: 'General',
      description: 'Global team chat for all departments'
    }
  });

  const it = await prisma.channel.upsert({
    where: { name: 'IT Department' },
    update: {},
    create: {
      name: 'IT Department',
      description: 'Discussion for R&D - IT team',
      department: 'R&D - IT'
    }
  });

  console.log('Channels seeded:', { general: general.name, it: it.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
