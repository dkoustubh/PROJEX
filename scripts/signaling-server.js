const { createServer } = require("http");
const { Server } = require("socket.io");
const { spawn, exec } = require("child_process");
const os = require("os");
const fs = require("fs");
const path = require("path");

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingInterval: 25000,
  pingTimeout: 10000
});

// ═══════════════════════════════════════════════════
//  STATE STORES
// ═══════════════════════════════════════════════════
const users = new Map();       // userId → { socketId, name, department, status, lastActivity }
const rooms = new Map();       // roomId → Set of userIds
const typingUsers = new Map(); // channelId → Map(userId → timeout)

// Redis for cross-process notifications
const Redis = require("ioredis");
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisSub = new Redis(redisUrl);

redisSub.on('error', (err) => console.error('Redis Sub Error:', err));

redisSub.subscribe('notifications', (err, count) => {
  if (err) console.error('Failed to subscribe:', err);
  else console.log(`[REDIS] Subscribed to 'notifications' channel. Count: ${count}`);
});

redisSub.on('message', (channel, message) => {
  if (channel === 'notifications') {
    try {
      const data = JSON.parse(message);
      const { userId, userIds, notification } = data;
      
      const sendTo = (uid, notif) => {
        const target = users.get(uid);
        if (target) {
          io.to(target.socketId).emit("notification:new", notif);
          // NEW: Also send a ping/heartbeat pulse to ensure wake-lock on some devices
          io.to(target.socketId).emit("presence:pulse", { timestamp: Date.now() });
          console.log(`[REDIS-NOTIF] Sent to ${uid}: ${notif.message?.slice(0, 40)}`);
        }
      };

      if (userId) sendTo(userId, notification);
      if (Array.isArray(userIds)) userIds.forEach(id => sendTo(id, notification));
      
    } catch (e) {
      console.error('[REDIS-MSG-ERROR]', e);
    }
  }
});

// ───────── Helpers ─────────
function broadcast(event, data, excludeSocketId) {
  for (const [uid, info] of users.entries()) {
    if (info.socketId !== excludeSocketId) {
      io.to(info.socketId).emit(event, data);
    }
  }
}

function getOnlineUsers() {
  const list = [];
  for (const [uid, info] of users.entries()) {
    list.push({
      userId: uid,
      name: info.name || uid,
      department: info.department || "",
      status: info.status || "ONLINE",
      lastActivity: info.lastActivity
    });
  }
  return list;
}

function updateUserActivity(userId) {
  const user = users.get(userId);
  if (user) {
    user.lastActivity = Date.now();
    if (user.status === "IDLE") {
      user.status = "ONLINE";
      broadcast("presence:update", { userId, status: "ONLINE" });
    }
  }
}

// ───────── Idle Detection (every 60s) ─────────
setInterval(() => {
  const now = Date.now();
  for (const [uid, info] of users.entries()) {
    if (info.status === "ONLINE" && (now - info.lastActivity) > 5 * 60 * 1000) {
      info.status = "IDLE";
      broadcast("presence:update", { userId: uid, status: "IDLE" });
      console.log(`[IDLE] ${uid} → idle after 5min inactivity`);
    }
  }
}, 60000);

// ═══════════════════════════════════════════════════
//  CONNECTION HANDLER
// ═══════════════════════════════════════════════════
io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;
  const userName = socket.handshake.query.userName || "";
  const userDept = socket.handshake.query.userDept || "";

  if (!userId) {
    console.log("[REJECTED] No userId in handshake");
    socket.disconnect();
    return;
  }

  // ─── PRESENCE: Connect ───
  const existingUser = users.get(userId);
  if (existingUser) {
    // Disconnect old socket if user reconnects
    const oldSocket = io.sockets.sockets.get(existingUser.socketId);
    if (oldSocket) oldSocket.disconnect();
  }

  users.set(userId, {
    socketId: socket.id,
    name: userName,
    department: userDept,
    status: "ONLINE",
    lastActivity: Date.now()
  });

  console.log(`[ONLINE] ${userName || userId} connected (${socket.id}) — ${users.size} users online`);

  // Broadcast presence to all
  broadcast("presence:update", { userId, status: "ONLINE", name: userName, department: userDept }, socket.id);

  // Send the new user the full online list
  socket.emit("presence:list", getOnlineUsers());

  // ─── PRESENCE: Heartbeat ───
  socket.on("presence:heartbeat", () => {
    updateUserActivity(userId);
  });

  // ─── PRESENCE: Activity (typing, clicking, etc.) ───
  socket.on("presence:activity", () => {
    updateUserActivity(userId);
  });

  // ─── PRESENCE: Manual Status ───
  socket.on("presence:status", ({ status }) => {
    const user = users.get(userId);
    if (user) {
      user.status = status;
      broadcast("presence:update", { userId, status });
    }
  });

  // ═══════════════════════════════════════════════════
  //  TYPING INDICATORS
  // ═══════════════════════════════════════════════════
  socket.on("typing:start", ({ channelId }) => {
    updateUserActivity(userId);
    if (!typingUsers.has(channelId)) typingUsers.set(channelId, new Map());
    const channelTypers = typingUsers.get(channelId);

    // Clear existing timeout
    if (channelTypers.has(userId)) clearTimeout(channelTypers.get(userId));

    // Auto-stop typing after 3s
    const timeout = setTimeout(() => {
      channelTypers.delete(userId);
      socket.to(`channel:${channelId}`).emit("typing:update", {
        channelId,
        typingUsers: Array.from(channelTypers.keys())
      });
    }, 3000);

    channelTypers.set(userId, timeout);
    socket.to(`channel:${channelId}`).emit("typing:update", {
      channelId,
      typingUsers: Array.from(channelTypers.keys())
    });
  });

  socket.on("typing:stop", ({ channelId }) => {
    if (typingUsers.has(channelId)) {
      const channelTypers = typingUsers.get(channelId);
      if (channelTypers.has(userId)) {
        clearTimeout(channelTypers.get(userId));
        channelTypers.delete(userId);
      }
      socket.to(`channel:${channelId}`).emit("typing:update", {
        channelId,
        typingUsers: Array.from(channelTypers.keys())
      });
    }
  });

  socket.on("tracker:filled", () => {
    // 1. Broadcast to everyone to refresh status dots
    broadcast("tracker:refresh", { userId });

    // 2. Also notify the department HODs globally
    if (userDept) {
       for (const [uid, info] of users.entries()) {
          if (info.department === userDept && (info.role === 'HOD' || info.role === 'ADMIN')) {
             io.to(info.socketId).emit("notification:new", {
                id: `fill-${userId}-${Date.now()}`,
                type: "TRACKER_FILLED",
                message: `${userName || 'A member'} filled their daily tracker.`,
                link: `/team?dept=${userDept}`,
                read: false,
                createdAt: new Date().toISOString()
             });
          }
       }
    }
  });

  // ═══════════════════════════════════════════════════
  //  CHAT (Real-time message push)
  // ═══════════════════════════════════════════════════
  socket.on("chat:join", ({ channelId }) => {
    socket.join(`channel:${channelId}`);
    console.log(`[CHAT] ${userId} joined channel:${channelId}`);
  });

  socket.on("chat:leave", ({ channelId }) => {
    socket.leave(`channel:${channelId}`);
  });

  socket.on("chat:message", (message) => {
    updateUserActivity(userId);
    // Broadcast to channel
    io.to(`channel:${message.channelId}`).emit("chat:message", message);
    console.log(`[CHAT] ${userId} → channel:${message.channelId}`);

    // If it's a DM, also send a global notification to trigger pings/toasts
    if (message.receiverId) {
      console.log(`[DM] Routing from ${userId} to ${message.receiverId}`);
      const target = users.get(message.receiverId);
      if (target) {
        console.log(`[DM] Found target socket: ${target.socketId} for user ${message.receiverId}`);
        io.to(target.socketId).emit("notification:new", {
           id: `msg-${message.id}-${Date.now()}`,
           type: "MESSAGE",
           message: `DM from ${userName || 'Someone'}: ${message.content.substring(0, 40)}...`,
           link: `/chat?userId=${userId}`,
           read: false,
           createdAt: new Date().toISOString()
        });
        // IMPORTANT: Also emit the actual message object for real-time DM push without refresh
        io.to(target.socketId).emit("chat:message", message);
        // Also emit a specific chat refresh in case they are already on the chat page but another tab
        io.to(target.socketId).emit("chat:refresh", { senderId: userId });
        // Pulse heartbeat to keep connection high priority
        io.to(target.socketId).emit("presence:pulse", { type: "DM", from: userName });
      } else {
        console.log(`[DM] Target user ${message.receiverId} is OFFLINE. Notification saved to DB by API.`);
      }
    }
  });

  socket.on("chat:read", ({ channelId, messageId }) => {
    socket.to(`channel:${channelId}`).emit("chat:read", { channelId, messageId, userId });
  });

  // ═══════════════════════════════════════════════════
  //  NOTIFICATIONS (Real-time push)
  // ═══════════════════════════════════════════════════
  socket.on("notification:send", ({ targetUserId, notification }) => {
    const target = users.get(targetUserId);
    if (target) {
      io.to(target.socketId).emit("notification:new", notification);
      console.log(`[NOTIF] ${userId} → ${targetUserId}: ${notification.message?.slice(0, 40)}`);
    }
  });

  // Broadcast notification to multiple users
  socket.on("notification:broadcast", ({ targetUserIds, notification }) => {
    (targetUserIds || []).forEach(tid => {
      const target = users.get(tid);
      if (target) {
        io.to(target.socketId).emit("notification:new", notification);
      }
    });
  });
  // ═══════════════════════════════════════════════════
  //  TASKS (Real-time sync)
  // ═══════════════════════════════════════════════════
  socket.on("task:new", (task) => {
    // Send to ALL connected users (they filter client-side)
    broadcast("task:new", task, socket.id);
    
    // ALSO send targeted notification to assignees/lead so they get alerted even if not on My Tasks
    const targetIds = new Set();
    if (task.assignees && Array.isArray(task.assignees)) {
      task.assignees.forEach(a => { if (a.id && a.id !== userId) targetIds.add(a.id); });
    }
    if (task.leadId && task.leadId !== userId) targetIds.add(task.leadId);
    
    targetIds.forEach(tid => {
      const target = users.get(tid);
      if (target) {
        // Emit task event for layout refresh
        io.to(target.socketId).emit("task:assigned", task);
        
        // Emit notification event for toast + bell
        io.to(target.socketId).emit("notification:new", {
          id: `task-assign-${task.id}`,
          type: "TASK_ASSIGNED",
          message: `${userName || 'Someone'} assigned you a new task: ${task.title}`,
          link: `/dashboard?filter=my-tasks`,
          read: false,
          createdAt: new Date().toISOString()
        });
        
        console.log(`[REALTIME-TASK] Sent notification to ${tid} for: ${task.title}`);
      }
    });
  });
  socket.on("task:update", (task) => {
    broadcast("task:update", task, socket.id);

    // Notify assignees if status changed or just general update
    const targetIds = new Set();
    if (task.assignees && Array.isArray(task.assignees)) {
      task.assignees.forEach(a => { if (a.id && a.id !== userId) targetIds.add(a.id); });
    }
    if (task.leadId && task.leadId !== userId) targetIds.add(task.leadId);

    targetIds.forEach(tid => {
      const target = users.get(tid);
      if (target) {
        io.to(target.socketId).emit("notification:new", {
          id: `task-update-${task.id}-${Date.now()}`,
          type: "TASK_ASSIGNED",
          message: `${userName || 'Someone'} updated task: ${task.title}`,
          link: `/dashboard?filter=my-tasks`,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    });
  });

  socket.on("task:delete", (data) => {
    broadcast("task:delete", data, socket.id);
  });

  // ═══════════════════════════════════════════════════
  //  CALLS (WebRTC Signaling)
  // ═══════════════════════════════════════════════════
  socket.on("join_room", (roomId) => {
    socket.join(roomId);
    if (!rooms.has(roomId)) rooms.set(roomId, new Set());
    rooms.get(roomId).add(userId);
    socket.to(roomId).emit("user_joined", { userId });
    const participants = Array.from(rooms.get(roomId)).filter(id => id !== userId);
    socket.emit("room_participants", participants);
    console.log(`[CALL] ${userId} joined room: ${roomId}`);
  });

  socket.on("leave_room", (roomId) => {
    socket.leave(roomId);
    if (rooms.has(roomId)) {
      rooms.get(roomId).delete(userId);
      if (rooms.get(roomId).size === 0) rooms.delete(roomId);
    }
    socket.to(roomId).emit("user_left", { userId });
  });

  socket.on("signal", ({ toId, signal }) => {
    updateUserActivity(userId);
    const targetSocketId = users.get(toId)?.socketId;
    if (targetSocketId) {
      io.to(targetSocketId).emit("signal", { fromId: userId, signal });
    }
  });

  socket.on("room_signal", ({ roomId, signal }) => {
    socket.to(roomId).emit("room_signal", { fromId: userId, signal });
  });

  // Call ringing
  socket.on("call:ring", ({ targetUserId, callType, roomId }) => {
    const target = users.get(targetUserId);
    if (target) {
      io.to(target.socketId).emit("call:incoming", {
        fromUserId: userId,
        fromName: userName,
        callType,
        roomId
      });
      console.log(`[CALL] ${userId} ringing ${targetUserId} (${callType})`);
    }
  });

  socket.on("call:accept", ({ fromUserId, roomId }) => {
    const caller = users.get(fromUserId);
    if (caller) io.to(caller.socketId).emit("call:accepted", { userId, roomId });
  });

  socket.on("call:reject", ({ fromUserId, roomId }) => {
    const caller = users.get(fromUserId);
    if (caller) io.to(caller.socketId).emit("call:rejected", { userId, roomId });
  });

  socket.on("call:end", ({ roomId }) => {
    io.to(roomId).emit("call:ended", { userId });
  });

  // ═══════════════════════════════════════════════════
  //  DISCONNECT
  // ═══════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════
  //  MOBILE APP RUNNER (ADMIN ONLY)
  // ═══════════════════════════════════════════════════
  socket.on("admin:run-mobile", () => {
    console.log(`[MOBILE_RUN] Request from ${userName || userId}`);
    
    try {
      const rootPath = process.cwd();
      const mobilePath = path.join(rootPath, "projex-mobile");

      if (!fs.existsSync(mobilePath)) {
        socket.emit("admin:mobile-output", "❌ Error: 'projex-mobile' directory not found.\n");
        return;
      }

      // 1. Detect IP (Improved)
      const interfaces = os.networkInterfaces();
      let localIp = "localhost";
      
      // Look for common external interface names (en0 for Mac, eth0/wlan0 for Linux)
      const priorityIfaces = ["en0", "en1", "eth0", "wlan0"];
      const sortedNames = Object.keys(interfaces).sort((a, b) => {
        const aIdx = priorityIfaces.indexOf(a);
        const bIdx = priorityIfaces.indexOf(b);
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      for (const name of sortedNames) {
        for (const iface of interfaces[name]) {
          if (!iface.internal && iface.family === "IPv4") {
            localIp = iface.address;
            break;
          }
        }
        if (localIp !== "localhost") break;
      }

      socket.emit("admin:mobile-output", `📡 Local IP detected: ${localIp}\n`);
      socket.emit("admin:mobile-status", { running: true, ip: localIp });
      socket.emit("admin:mobile-output", "⚙️ Patching API configuration...\n");

      // 2. Patch API file
      const apiFile = path.join(mobilePath, "src/services/api.ts");
      if (fs.existsSync(apiFile)) {
        let content = fs.readFileSync(apiFile, "utf-8");
        content = content.replace(/const BASE_URL = "http:\/\/(.*?):3000\/api";/, `const BASE_URL = "http://${localIp}:3000/api";`);
        fs.writeFileSync(apiFile, content);
        socket.emit("admin:mobile-output", "✅ API configuration updated.\n");
      }

      // Pre-cleanup: Kill any stale process on port 8081 (default Expo port)
      const cleanupCmd = "lsof -t -i:8081 | xargs kill -9 || true";
      
      // Trigger the terminal window for better QR visibility locally
      exec(`osascript -e 'tell app "Terminal" to do script "${cleanupCmd} && cd \\"${mobilePath}\\" && npm install --legacy-peer-deps && npx expo start -c"'`);

      // Spawn for web streaming
      const shellCommand = `${cleanupCmd} && cd "${mobilePath}" && npm install --legacy-peer-deps && npx expo start -c`;

      // Spawn for web streaming
      const child = spawn("sh", ["-c", shellCommand], {
        env: { ...process.env, EXPO_NO_TELEMETRY: "1", FORCE_COLOR: "1", CI: "1" }
      });

      child.stdout.on("data", (data) => {
        socket.emit("admin:mobile-output", data.toString());
      });

      child.stderr.on("data", (data) => {
        socket.emit("admin:mobile-output", data.toString());
      });

      child.on("close", (code) => {
        socket.emit("admin:mobile-status", { running: false, code });
        socket.emit("admin:mobile-output", `\n🛑 Process exited with code ${code}\n`);
      });

      socket.on("admin:stop-mobile", () => {
        child.kill();
        socket.emit("admin:mobile-output", "\n🛑 Manually stopped by admin.\n");
      });

    } catch (err) {
      socket.emit("admin:mobile-output", `❌ System Error: ${err.message}\n`);
    }
  });

  socket.on("disconnect", () => {
    if (userId) {
      users.delete(userId);

      // Clean up rooms
      rooms.forEach((participants, roomId) => {
        if (participants.has(userId)) {
          participants.delete(userId);
          socket.to(roomId).emit("user_left", { userId });
        }
      });

      // Clean up typing
      typingUsers.forEach((channelTypers, channelId) => {
        if (channelTypers.has(userId)) {
          clearTimeout(channelTypers.get(userId));
          channelTypers.delete(userId);
        }
      });

      // Broadcast offline
      broadcast("presence:update", { userId, status: "OFFLINE" });
      console.log(`[OFFLINE] ${userName || userId} disconnected — ${users.size} users online`);
    }
  });
});

// ═══════════════════════════════════════════════════
//  SERVER START
// ═══════════════════════════════════════════════════
const PORT = 5000;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`\n  ⚡ PROJEX Real-Time Server v2.0`);
  console.log(`  ├── Port: ${PORT}`);
  console.log(`  ├── Presence + Chat + Notifications + Calls`);
  console.log(`  └── Ready for connections\n`);
});
