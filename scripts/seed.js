/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  // Create primary admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@projex.local' },
    update: {
      employeeId: 'ADMIN',
      department: 'R&D - IT',
      approvalStatus: 'APPROVED',
    },
    create: {
      email: 'admin@projex.local',
      employeeId: 'ADMIN',
      name: 'Koustubh Deodhar',
      password: adminPassword,
      role: 'ADMIN',
      department: 'R&D - IT',
      approvalStatus: 'APPROVED',
      status: 'ONLINE'
    },
  });

  // Create test user
  const user = await prisma.user.upsert({
    where: { email: 'dev@projex.local' },
    update: {
      employeeId: 'E001',
      department: 'R&D - IT',
      approvalStatus: 'APPROVED',
    },
    create: {
      email: 'dev@projex.local',
      employeeId: 'E001',
      name: 'Rahul Sharma',
      password: userPassword,
      role: 'USER',
      department: 'R&D - IT',
      approvalStatus: 'APPROVED',
      status: 'OFFLINE'
    },
  });

  console.log('Created Users:', { admin: admin.email, user: user.email });

  // Create repository
  const repo = await prisma.repository.upsert({
    where: { 
      ownerId_name: {
          ownerId: admin.id,
          name: 'projex-core'
      }
    },
    update: {},
    create: {
      name: 'projex-core',
      description: 'The core backend infrastructure for the Projex System',
      isPrivate: true,
      ownerId: admin.id
    }
  });

  console.log('Created Repository:', repo.name);

  // Clear existing to avoid duplicates if re-seeding
  await prisma.task.deleteMany({});
  await prisma.project.deleteMany({});

  const project = await prisma.project.create({
    data: {
      name: 'Design & Planning',
      description: 'Main project tracking for the PROJEX system launch',
      ownerId: admin.id,
      tasks: {
        create: [
          {
            title: 'Ensure Functioning of Software Platforms',
            description: 'Please check all functions to run smoothly',
            status: 'TODO',
            tags: 'DevOps',
            authorId: admin.id,
            assignees: { connect: [{ id: admin.id }] }
          },
          {
            title: 'Implement Basic Security Measures',
            description: 'Enhance the security by implementing SSL and next-auth',
            status: 'IN_PROGRESS',
            tags: 'Cyber Security',
            authorId: admin.id,
            assignees: { connect: [{ id: user.id }] }
          },
          {
            title: 'Component for Apps - Management UI/UX',
            description: 'Design the Figma board layout',
            status: 'UNDER_REVIEW',
            tags: 'Designer',
            authorId: user.id,
            assignees: { connect: [{ id: admin.id }, { id: user.id }] }
          },
          {
            title: 'Performance Testing',
            description: 'Load test the Next.js frontend',
            status: 'STAGING',
            tags: 'Developer,DevOps',
            authorId: admin.id,
            assignees: { connect: [{ id: admin.id }, { id: user.id }] }
          }
        ]
      }
    }
  });

  console.log('Created Project:', project.name, 'with 4 sample tasks');

  console.log('Database seeding completed successfully ✅');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
