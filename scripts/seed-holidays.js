const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const holidays = [
  { date: '2026-01-26', title: 'Republic Day' },
  { date: '2026-03-03', title: 'Holi' },
  { date: '2026-03-19', title: 'Gudi Padwa' },
  { date: '2026-05-01', title: 'Maharashtra Day / Labour Day' },
  { date: '2026-08-28', title: 'Raksha Bandhan' },
  { date: '2026-09-14', title: 'Ganesh Chaturthi' },
  { date: '2026-10-20', title: 'Dussehra' },
  { date: '2026-11-09', title: 'Laxmipujan' },
  { date: '2026-11-10', title: 'Diwali Padwa' },
  { date: '2026-11-11', title: 'Bhaubeej' },
  { date: '2026-12-25', title: 'Christmas' },
];

async function main() {
  for (const h of holidays) {
    const d = new Date(`${h.date}T00:00:00.000Z`);
    await prisma.holiday.upsert({
      where: { date: d },
      update: { title: h.title, type: 'PAID' },
      create: { date: d, title: h.title, type: 'PAID' },
    });
  }
  console.log('Holidays seeded successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());
