const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const vedang = await prisma.user.findFirst({
    where: { name: { contains: 'Vedang' } }
  });
  
  if (vedang) {
    console.log('Found Vedang:', vedang.name, vedang.id);
    await prisma.user.update({
      where: { id: vedang.id },
      data: {
        ipAddress: '192.168.11.22',
        macAddress: '88:D7:F6:44:2A:11'
      }
    });
    console.log('Updated Vedang stats.');
  } else {
    console.log('Vedang not found in database.');
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
