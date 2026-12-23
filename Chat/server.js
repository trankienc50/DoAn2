const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);
const path = require("path");
const fs = require("fs");
const conversations = new Map();
const unreadByConversation = new Map();
const adminSockets = new Set();
const dataFile = path.join(__dirname, "conversations.json");

function loadConversations() {
  if (!fs.existsSync(dataFile)) return;
  try {
    const saved = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    if (!saved || typeof saved !== "object") return;
    for (const [id, history] of Object.entries(saved)) {
      if (Array.isArray(history)) conversations.set(id, history.slice(-100));
    }
  } catch (error) {
    console.error("Không thể đọc dữ liệu chat:", error.message);
  }
}

function saveConversations() {
  try {
    fs.writeFileSync(dataFile, JSON.stringify(Object.fromEntries(conversations), null, 2));
  } catch (error) {
    console.error("Không thể lưu dữ liệu chat:", error.message);
  }
}

loadConversations();

app.use(express.static(path.join(__dirname, "public")));

app.get("/admin", (req, res) =>
  res.sendFile(path.join(__dirname, "public/admin.html"))
);
app.get("/user", (req, res) =>
  res.sendFile(path.join(__dirname, "public/user.html"))
);

io.on("connection", (socket) => {
  console.log("Người dùng kết nối:", socket.id);

  let activeRoom = null;

  socket.on("join conversation", (data) => {
    if (activeRoom) socket.leave(activeRoom);

    if (data?.role === "admin") {
      if (!data.conversationId) return;
      activeRoom = data.conversationId;
      adminSockets.add(socket.id);
      socket.join(activeRoom);
      unreadByConversation.set(activeRoom, 0);
      socket.emit("chat history", conversations.get(activeRoom) || []);
      return;
    }

    const name = typeof data?.name === "string" ? data.name.trim().slice(0, 50) : "";
    if (!name) return;
    activeRoom = `customer:${name.toLowerCase()}`;
    socket.join(activeRoom);

    if (!conversations.has(activeRoom)) conversations.set(activeRoom, []);
    socket.emit("chat joined", {
      conversationId: activeRoom,
      customerName: name,
    });
    socket.emit("chat history", conversations.get(activeRoom));
  });

  socket.on("get conversations", () => {
    const list = Array.from(conversations.entries()).map(([id, history]) => {
      const last = history[history.length - 1];
      return {
        id,
        name: last?.customerName || id.replace(/^customer:/, ""),
        lastMessage: last?.msg || "",
        lastTime: last?.time || null,
        unread: unreadByConversation.get(id) || 0,
      };
    });
    socket.emit("conversation list", list.sort((a, b) =>
      (b.lastTime || "").localeCompare(a.lastTime || "")
    ));
  });

  socket.on("chat message", (data, ack) => {
    const msg = typeof data?.msg === "string" ? data.msg.trim() : "";
    if (!msg) {
      if (typeof ack === "function") ack({ ok: false, error: "Tin nhắn không được để trống." });
      return;
    }
    if (!activeRoom) {
      if (typeof ack === "function") {
        ack({ ok: false, error: "Vui lòng chọn một khách hàng trước khi gửi." });
      }
      return;
    }

    const role = data.role === "admin" ? "admin" : "user";
    const name = typeof data.name === "string" && data.name.trim()
      ? data.name.trim().slice(0, 50)
      : role === "admin" ? "Quản trị" : "Khách hàng";
    const message = {
      msg: msg.slice(0, 1000),
      role,
      name,
      customerName: role === "admin" ? data.customerName || "" : name,
      senderId: socket.id,
      time: new Date().toISOString(),
    };

    const history = conversations.get(activeRoom) || [];
    history.push(message);
    if (history.length > 100) history.shift();
    conversations.set(activeRoom, history);
    saveConversations();
    if (role === "user") {
      const adminIsViewing = Array.from(io.of("/").sockets.values()).some(
        (adminSocket) => adminSockets.has(adminSocket.id) && adminSocket.rooms.has(activeRoom)
      );
      if (!adminIsViewing) {
        unreadByConversation.set(
          activeRoom,
          (unreadByConversation.get(activeRoom) || 0) + 1
        );
      }
    }
    io.to(activeRoom).emit("chat message", message);
    io.emit("conversation updated");
    if (typeof ack === "function") ack({ ok: true, message });
  });

  socket.on("disconnect", () => {
    adminSockets.delete(socket.id);
    console.log("Người dùng rời:", socket.id);
  });
});

const port = Number(process.env.PORT) || 3000;
http.listen(port, () => console.log(`Server chạy http://localhost:${port}`));
