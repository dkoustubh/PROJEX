const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    try {
        const userCount = await prisma.user.count();
        // Check if project table exists
        const count = await prisma.$queryRawUnsafe(`SELECT COUNT(*) FROM User`);
        console.log(`User DB Row Count: ${JSON.stringify(count)}`);
    } catch (e) {
        console.log("Error checking counts:", e.message);
    }
    await prisma.$disconnect();
}

check();
