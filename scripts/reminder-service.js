const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { exec } = require('child_process');

const DEPARTMENTS = [
  "IT", "Mechanical Design", "R&D", "Electrical Design", "HR Admin", 
  "Purchase", "Sales", "Controlls", "Mechanical Workshop", 
  "Electrical Workshop", "Walter", "Installation & Commissioning", "Finance"
];

/**
 * PROJEX DAILY TRACKER REMINDER SERVICE
 * Runs in background and sends reminders at a specific time (default 17:00).
 */

const lastRunMap = new Map(); // Map<deptId, lastDateRun>

async function checkTimeAndRun() {
    try {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        const todayDate = now.toDateString();

        const activeDepts = await prisma.departmentSetting.findMany({
            where: { reminderEnabled: true }
        });

        for (const dept of activeDepts) {
            if (dept.reminderTime === timeStr && lastRunMap.get(dept.id) !== todayDate) {
                lastRunMap.set(dept.id, todayDate);
                await sendReminders(dept);
            }
        }
    } catch (e) {
        console.error(`[REMINDER SERVICE] Loop Error:`, e);
    }
}

async function sendReminders(dept) {
    console.log(`[REMINDER SERVICE] Running check for ${dept.department} at ${dept.reminderTime}...`);

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = today.toISOString().slice(0, 10);

        // Find all users in this department
        const users = await prisma.user.findMany({
            where: {
                department: dept.department,
                approvalStatus: "APPROVED"
            },
            select: { id: true, name: true }
        });

        for (const user of users) {
            const filled = await prisma.dailyTracker.findFirst({
                where: {
                    userId: user.id,
                    date: { gte: today, lt: tomorrow }
                }
            });

            if (!filled) {
                console.log(`[REMINDER SERVICE] Sending reminder to ${user.name} (${dept.department})...`);
                await prisma.notification.create({
                    data: {
                        userId: user.id,
                        type: "REMINDER",
                        message: `🔔 Reminder: Please fill your Daily Tracker for ${dateStr}.`,
                        link: `/tracker?date=${dateStr}`,
                        read: false
                    }
                });
            }
        }
    } catch (error) {
        console.error(`[REMINDER SERVICE] Error in department ${dept.department}:`, error);
    }
}

// Check every minute
setInterval(checkTimeAndRun, 60000);
checkTimeAndRun();
