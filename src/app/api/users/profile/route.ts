import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const { email, phone } = await req.json();

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        email: email || null,
        phone: phone || null
      }
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    return new NextResponse("Failed to update profile", { status: 500 });
  }
}
