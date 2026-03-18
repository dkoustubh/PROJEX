import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    // In a real environment, this would verify a secret key to prevent direct calls
    // But for demonstration, we'll iterate through users whose birthday is today.
    
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();

    // Query users with birthday today (simplified for SQLite/Prisma)
    const allUsers = await prisma.user.findMany({
      where: { approvalStatus: "APPROVED" },
      select: { id: true, name: true, dateOfBirth: true, department: true }
    });

    const birthdayUsers = allUsers.filter(user => {
      if (!user.dateOfBirth) return false;
      const dob = new Date(user.dateOfBirth);
      return dob.getMonth() + 1 === month && dob.getDate() === day;
    });

    for (const bUser of birthdayUsers) {
      // Find all members of the same department
      const deptMembers = await prisma.user.findMany({
        where: { department: bUser.department! },
        select: { id: true }
      });

      // Create notifications for all department members
      await prisma.notification.createMany({
        data: deptMembers.map(member => ({
          userId: member.id,
          type: "REMINDER", // We'll use a special flag in message for birthday
          message: `🎉 Birthday Alert – Today is ${bUser.name}'s Birthday! Wish them a great year ahead. [BIRTHDAY]`,
        }))
      });
    }

    return NextResponse.json({ success: true, processed: birthdayUsers.length });
  } catch (error) {
    console.error("[CRON_BIRTHDAYS]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
