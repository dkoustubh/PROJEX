import redis from "./redis";

export async function sendRealtimeNotification(userId: string | string[], notification: any) {
    try {
        const payload = {
            userId: typeof userId === 'string' ? userId : undefined,
            userIds: Array.isArray(userId) ? userId : undefined,
            notification: {
                ...notification,
                id: notification.id || `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                read: false,
                createdAt: new Date().toISOString()
            }
        };
        await redis.publish('notifications', JSON.stringify(payload));
    } catch (e) {
        console.error("[NOTIFY_HELPER_ERROR]", e);
    }
}
