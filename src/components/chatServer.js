// ═══════════════════════════════════════════════════════════════
// REAL-TIME CHAT — Add to your server.js
//
// 1. npm install socket.io   (run in your server/ folder)
// 2. Replace your app.listen at the bottom with the code below
// 3. Add the REST routes anywhere after middleware
// ═══════════════════════════════════════════════════════════════

// ── ADD THESE REQUIRES at the top of server.js ──────────────
const http = require("http");
const { Server } = require("socket.io");

// ── REPLACE your app.listen(...) with this ──────────────────
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
    cors: {
        origin: "*", // tighten in production
        methods: ["GET", "POST"],
    },
});

// Track online users:  userId → socketId
const onlineUsers = new Map();

io.on("connection", (socket) => {
    console.log("🔌 Socket connected:", socket.id);

    // ── User comes online ──────────────────────────────────────
    socket.on("user:online", (userId) => {
        onlineUsers.set(String(userId), socket.id);
        io.emit("online:users", Array.from(onlineUsers.keys()));
        console.log(`✅ User ${userId} is online`);
    });

    // ── Join a chat room ───────────────────────────────────────
    socket.on("room:join", (roomId) => {
        socket.join(`room_${roomId}`);
        console.log(`📂 Socket ${socket.id} joined room_${roomId}`);
    });

    // ── Send message ───────────────────────────────────────────
    socket.on("message:send", async(data) => {
        // data = { roomId, senderId, message }
        const { roomId, senderId, message } = data;
        if (!roomId || !senderId || !message || !message.trim()) return;

        try {
            // Save to DB
            const [result] = await db.promise().query(
                "INSERT INTO chat_messages (room_id, sender_id, message) VALUES (?, ?, ?)", [roomId, senderId, message.trim()]
            );

            const newMsg = {
                id: result.insertId,
                room_id: roomId,
                sender_id: senderId,
                message: message.trim(),
                is_read: 0,
                created_at: new Date().toISOString(),
            };

            // Broadcast to everyone in the room
            io.to(`room_${roomId}`).emit("message:new", newMsg);

            // Update unread count for the other person
            io.to(`room_${roomId}`).emit("unread:update", { roomId });

        } catch (err) {
            console.error("Message save error:", err.message);
            socket.emit("message:error", { error: "Failed to send message" });
        }
    });

    // ── Typing indicator ───────────────────────────────────────
    socket.on("typing:start", ({ roomId, userId, name }) => {
        socket.to(`room_${roomId}`).emit("typing:start", { userId, name });
    });
    socket.on("typing:stop", ({ roomId, userId }) => {
        socket.to(`room_${roomId}`).emit("typing:stop", { userId });
    });

    // ── Mark messages as read ──────────────────────────────────
    socket.on("messages:read", async({ roomId, userId }) => {
        try {
            await db.promise().query(
                "UPDATE chat_messages SET is_read = 1 WHERE room_id = ? AND sender_id != ?", [roomId, userId]
            );
            io.to(`room_${roomId}`).emit("messages:read", { roomId, userId });
        } catch (err) {
            console.error("Mark read error:", err.message);
        }
    });

    // ── Disconnect ─────────────────────────────────────────────
    socket.on("disconnect", () => {
        for (const [userId, sid] of onlineUsers.entries()) {
            if (sid === socket.id) {
                onlineUsers.delete(userId);
                break;
            }
        }
        io.emit("online:users", Array.from(onlineUsers.keys()));
        console.log("❌ Socket disconnected:", socket.id);
    });
});

// ── START SERVER (replaces your old app.listen) ─────────────
httpServer.listen(5000, () =>
    console.log("🚀 Persist SERVER + SOCKET.IO RUNNING ON PORT 5000")
);


// ═══════════════════════════════════════════════════════════════
// CHAT REST ROUTES — paste BEFORE the httpServer.listen above
// ═══════════════════════════════════════════════════════════════

// GET or CREATE a room between two users
// POST /api/chat/room
// Body: { userId, agentId, propertyId? }
app.post("/api/chat/room", (req, res) => {
    const { userId, agentId, propertyId = null } = req.body;
    if (!userId || !agentId) return res.status(400).json({ error: "userId and agentId required" });

    // Check if room exists
    const checkSql = `SELECT cr.*, 
      u.name AS user_name, u.email AS user_email,
      a.name AS agent_name, a.email AS agent_email,
      p.title AS property_title
    FROM chat_rooms cr
    JOIN users u ON cr.user_id  = u.id
    JOIN users a ON cr.agent_id = a.id
    LEFT JOIN properties p ON cr.property_id = p.id
    WHERE cr.user_id = ? AND cr.agent_id = ?
      AND (cr.property_id = ? OR (cr.property_id IS NULL AND ? IS NULL))
    LIMIT 1`;

    db.query(checkSql, [userId, agentId, propertyId, propertyId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        if (rows.length > 0) return res.json({ room: rows[0], created: false });

        // Create new room
        db.query(
            "INSERT INTO chat_rooms (user_id, agent_id, property_id) VALUES (?, ?, ?)", [userId, agentId, propertyId],
            (err2) => {
                if (err2) return res.status(500).json({ error: err2.message });
                db.query(checkSql, [userId, agentId, propertyId, propertyId], (err3, newRows) => {
                    if (err3) return res.status(500).json({ error: err3.message });
                    res.json({ room: newRows[0], created: true });
                });
            }
        );
    });
});

// GET all rooms for a user (inbox)
// GET /api/chat/rooms/:userId
app.get("/api/chat/rooms/:userId", (req, res) => {
    const { userId } = req.params;
    const sql = `
    SELECT
      cr.id, cr.user_id, cr.agent_id, cr.property_id, cr.created_at,
      u.name  AS user_name,  u.email  AS user_email,
      a.name  AS agent_name, a.email  AS agent_email,
      p.title AS property_title,
      (SELECT message    FROM chat_messages WHERE room_id = cr.id ORDER BY created_at DESC LIMIT 1) AS last_message,
      (SELECT created_at FROM chat_messages WHERE room_id = cr.id ORDER BY created_at DESC LIMIT 1) AS last_message_time,
      (SELECT COUNT(*)   FROM chat_messages WHERE room_id = cr.id AND sender_id != ? AND is_read = 0) AS unread_count
    FROM chat_rooms cr
    JOIN users u ON cr.user_id  = u.id
    JOIN users a ON cr.agent_id = a.id
    LEFT JOIN properties p ON cr.property_id = p.id
    WHERE cr.user_id = ? OR cr.agent_id = ?
    ORDER BY last_message_time DESC`;
    db.query(sql, [userId, userId, userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// GET messages in a room
// GET /api/chat/messages/:roomId?limit=50&before=<id>
app.get("/api/chat/messages/:roomId", (req, res) => {
    const { roomId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const before = parseInt(req.query.before) || null;

    let sql = `
    SELECT cm.*, u.name AS sender_name, u.role AS sender_role
    FROM chat_messages cm
    JOIN users u ON cm.sender_id = u.id
    WHERE cm.room_id = ?`;
    const params = [roomId];

    if (before) {
        sql += " AND cm.id < ?";
        params.push(before);
    }
    sql += " ORDER BY cm.created_at DESC LIMIT ?";
    params.push(limit);

    db.query(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows.reverse()); // oldest first
    });
});

// GET unread count across all rooms for a user
// GET /api/chat/unread/:userId
app.get("/api/chat/unread/:userId", (req, res) => {
    const sql = `
    SELECT SUM(
      (SELECT COUNT(*) FROM chat_messages cm
       WHERE cm.room_id = cr.id AND cm.sender_id != ? AND cm.is_read = 0)
    ) AS total_unread
    FROM chat_rooms cr
    WHERE cr.user_id = ? OR cr.agent_id = ?`;
    db.query(sql, [req.params.userId, req.params.userId, req.params.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ unread: rows[0] ? rows[0].total_unread || 0 : 0 });
    });
});