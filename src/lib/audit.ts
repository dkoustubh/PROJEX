import prisma from "./prisma";

export async function createAuditLog({
  userId,
  action,
  details,
  entityType,
  entityId,
  ipAddress,
}: {
  userId: string;
  action: string;
  details?: string;
  entityType?: string;
  entityId?: string;
  ipAddress?: string;
}) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId,
        action,
        details,
        entityType,
        entityId,
        ipAddress,
      },
    });
  } catch (error) {
    console.error("[AUDIT_LOG_ERROR]", error);
  }
}
