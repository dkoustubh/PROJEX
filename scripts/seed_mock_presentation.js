/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Comprehensive Mock Data for Presentation...');
  
  const password = await bcrypt.hash('admin123', 10);

  // 0. Clear all data for a clean mockup
  console.log('Cleaning existing data...');
  try {
    await prisma.notification.deleteMany({});
    await prisma.chatMessageAttachment.deleteMany({});
    await prisma.chatMessage.deleteMany({});
    await prisma.channel.deleteMany({});
    await prisma.dailyTracker.deleteMany({});
    await prisma.comment.deleteMany({});
    await prisma.issue.deleteMany({});
    await prisma.pullRequest.deleteMany({});
    await prisma.task.deleteMany({});
    await prisma.project.deleteMany({});
    await prisma.repository.deleteMany({});
    await prisma.microTeam.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.account.deleteMany({});
    await prisma.trackerProject.deleteMany({});
    await prisma.user.deleteMany({});
  } catch (e) {
    console.error('Error during cleanup:', e.message);
  }

  // 1. Create Users across all departments
  const users = [
    { name: 'Koustubh Deodhar', email: 'koustubh@projex.local', employeeId: 'ADMIN', role: 'ADMIN', dept: 'R&D - IT' },
    { name: 'Rahul Sharma', email: 'rahul@projex.local', employeeId: 'E101', role: 'USER', dept: 'R&D - IT' },
    { name: 'Sneha Patil', email: 'sneha@projex.local', employeeId: 'E102', role: 'HOD', dept: 'Mechanical Design' },
    { name: 'Amit Verma', email: 'amit@projex.local', employeeId: 'E103', role: 'USER', dept: 'Mechanical Design' },
    { name: 'Priya Iyer', email: 'priya@projex.local', employeeId: 'E104', role: 'HOD', dept: 'Electrical Design' },
    { name: 'Vikram Singh', email: 'vikram@projex.local', employeeId: 'E105', role: 'USER', dept: 'Electrical Design' },
    { name: 'Anjali Gupta', email: 'anjali@projex.local', employeeId: 'E106', role: 'USER', dept: 'Finance' },
    { name: 'Suresh Menon', email: 'suresh@projex.local', employeeId: 'E107', role: 'HOD', dept: 'Finance' },
    { name: 'IT Manager', email: 'itmanager@projex.local', employeeId: 'HOD_IT', role: 'HOD', dept: 'R&D - IT' },
  ];

  const createdUsers = [];
  for (const u of users) {
    const user = await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        employeeId: u.employeeId,
        password: password,
        role: u.role,
        department: u.dept,
        approvalStatus: 'APPROVED',
        status: 'OFFLINE'
      }
    });
    createdUsers.push(user);
  }

  // 2. Create Projects
  const projectData = [
    { name: 'Design & Planning', desc: 'Main project tracking for the PROJEX system launch', owner: 'ADMIN' },
    { name: 'VECV: 0023A008', desc: 'Volvo Eicher Commercial Vehicles - Engine Project', owner: 'E102' },
    { name: 'TML: A024008', desc: 'Tata Motors Limited - CV Unit R&D', owner: 'E104' },
  ];

  const createdProjects = [];
  for (const p of projectData) {
    const owner = createdUsers.find(u => u.employeeId === p.owner);
    const project = await prisma.project.create({
      data: {
        name: p.name,
        description: p.desc,
        ownerId: owner.id,
      }
    });
    createdProjects.push(project);
  }

  // 3. Create Tasks
  const taskData = [
    { title: 'Setup GitHub infrastructure', status: 'IN_PROGRESS', tags: 'DevOps', projectIndex: 0, author: 'ADMIN', assignees: ['ADMIN', 'E101'] },
    { title: 'Verify SSL certificates', status: 'TODO', tags: 'Cyber Security', projectIndex: 0, author: 'ADMIN', assignees: ['E101'] },
    { title: 'CAD Model for Engine Block', status: 'UNDER_REVIEW', tags: 'Mechanical', projectIndex: 1, author: 'E102', assignees: ['E103'] },
    { title: 'Thermal Stress Analysis', status: 'TODO', tags: 'Mechanical', projectIndex: 1, author: 'E102', assignees: ['E103', 'E102'] },
    { title: 'Wiring Harness Layout', status: 'STAGING', tags: 'Electrical', projectIndex: 2, author: 'E104', assignees: ['E105'] },
    { title: 'BOM Costing Finalization', status: 'TODO', tags: 'Finance', projectIndex: 2, author: 'E107', assignees: ['E106'] },
  ];

  for (const t of taskData) {
    const project = createdProjects[t.projectIndex];
    const author = createdUsers.find(u => u.employeeId === t.author);
    const assignees = createdUsers.filter(u => t.assignees.includes(u.employeeId));
    
    await prisma.task.create({
      data: {
        title: t.title,
        status: t.status,
        tags: t.tags,
        projectId: project.id,
        authorId: author.id,
        assignees: { connect: assignees.map(a => ({ id: a.id })) }
      }
    });
  }

  // 4. Create Tracker Entries for the last 5 days
  const projectCodes = ['VECV: 0023A008', 'LUMAX: 0022A252', 'MAZAK: 0023A054', 'TML: A024008'];
  
  for (let i = 0; i < 5; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    for (const u of createdUsers) {
      if (Math.random() > 0.8 || u.approvalStatus !== 'APPROVED') continue;
      
      await prisma.dailyTracker.create({
        data: {
          userId: u.id,
          projectCode: projectCodes[Math.floor(Math.random() * projectCodes.length)],
          hours: 8,
          summary: `Worked on architectural design and implementation phase ${i+1}. Completed several core modules.`,
          workStatus: Math.random() > 0.3 ? 'COMPLETED' : 'INCOMPLETE',
          date: date
        }
      });
    }
  }

  // 5. Create Chat Channel and Messages
  const generalChannel = await prisma.channel.create({
    data: {
      name: 'general',
      description: 'General discussion for all departments'
    }
  });

  const chatMessages = [
    { from: 'ADMIN', text: 'Team, please ensure all tracker entries are filled by 5 PM today.' },
    { from: 'E101', text: '@ADMIN done, I have also updated the git repository with latest fixes.' },
    { from: 'E102', text: 'Mechanical team has finished the initial CAD layout.' },
    { from: 'E104', text: '@E101 can you check the electrical integration hooks?' },
  ];

  for (const m of chatMessages) {
    const fromUser = createdUsers.find(u => u.employeeId === m.from);
    await prisma.chatMessage.create({
      data: {
        content: m.text,
        senderId: fromUser.id,
        channelId: generalChannel.id
      }
    });
  }

  // 6. Notifications
  for (const u of createdUsers) {
    await prisma.notification.create({
      data: {
        userId: u.id,
        type: 'TRACKER_FILLED',
        message: 'Daily tracker successfully submitted for today.',
        read: false
      }
    });
  }

  // 7. Tracker Projects
  const trackerProjData = [
    { code: 'R&D', name: 'Research & Development', description: 'General R&D activities and prototyping' },
    { code: 'VECV: 0023A008', name: 'Volvo Eicher Engine Phase 1' },
    { code: 'LUMAX: 0022A252', name: 'Lumax Lighting Systems' },
    { code: 'TML: A024008', name: 'Tata Motors Commercial Vehicles' },
    { code: 'M&M: 0022A292', name: 'Mahindra EV Powertrain' },
  ];

  for (const tp of trackerProjData) {
    await prisma.trackerProject.create({ data: tp });
  }

  console.log('Mock Seeding Completed Successfully! ✅');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
