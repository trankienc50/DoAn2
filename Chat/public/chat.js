const socket = io();
const form = document.getElementById("chat-form");
const input = document.getElementById("msg");
const messages = document.getElementById("messages");
const role = document.body.dataset.role;
const sendButton = form.querySelector("button");
let conversationId = null;
let customerName = "";
let displayName = "Khách hàng";

if (role === "user") {
  const urlName = new URLSearchParams(window.location.search).get("name");
  const currentUser = JSON.parse(sessionStorage.getItem("currentUser") || "null");
  if (urlName?.trim()) {
    displayName = urlName.trim().slice(0, 50);
  } else if (currentUser?.username) {
    displayName = currentUser.username;
  } else {
    let guestName = localStorage.getItem("chatGuestName");
    if (!guestName) {
      guestName = `Khách_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      localStorage.setItem("chatGuestName", guestName);
    }
    displayName = guestName;
  }
  customerName = displayName;
  socket.emit("join conversation", { role: "user", name: displayName });
} else {
  displayName = "Quản trị";
}

function renderMessage(data) {
  const li = document.createElement("li");
  const isMyMessage = data.role === role;
  li.className = `message ${isMyMessage ? "sent" : "received"}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = data.role === "admin" ? "A" : data.name?.charAt(0)?.toUpperCase() || "U";

  const wrapper = document.createElement("div");
  wrapper.className = "message-wrapper";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const sender = document.createElement("div");
  sender.className = "sender-name";
  sender.textContent = data.name || (data.role === "admin" ? "Quản trị" : "Khách hàng");
  bubble.textContent = data.msg;
  bubble.prepend(sender);

  const time = document.createElement("div");
  time.className = "message-time";
  const date = data.time ? new Date(data.time) : new Date();
  time.textContent = date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  wrapper.appendChild(bubble);
  wrapper.appendChild(time);
  li.appendChild(avatar);
  li.appendChild(wrapper);
  messages.appendChild(li);
  messages.scrollTop = messages.scrollHeight;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const msg = input.value.trim();
  if (!msg) return;
  if (!socket.connected) {
    setStatus("Đang kết nối lại máy chủ chat...", "error");
    return;
  }
  if (role === "admin" && !conversationId) {
    setStatus("Vui lòng chọn một khách hàng trước khi gửi.", "error");
    return;
  }

  socket.emit("chat message", {
    msg,
    role,
    name: displayName,
    customerName,
  }, (response) => {
    if (response?.ok) {
      input.value = "";
      input.focus();
      setStatus("", "");
    } else {
      setStatus(response?.error || "Không thể gửi tin nhắn.", "error");
    }
  });
});

function setStatus(text, type) {
  const status = document.getElementById("chat-status");
  if (!status) return;
  status.textContent = text;
  status.dataset.type = type;
  status.hidden = !text;
}

socket.on("connect", () => {
  setStatus("", "");
  if (role === "user") {
    socket.emit("join conversation", { role: "user", name: displayName });
  } else {
    socket.emit("get conversations");
    if (conversationId) {
      socket.emit("join conversation", {
        role: "admin",
        conversationId,
      });
    }
  }
});

socket.on("disconnect", () => {
  setStatus("Mất kết nối. Đang thử kết nối lại...", "error");
});

socket.on("connect_error", () => {
  setStatus("Không thể kết nối đến máy chủ chat.", "error");
});

socket.on("chat history", (history) => {
  messages.innerHTML = "";
  history.forEach(renderMessage);
});

socket.on("chat message", renderMessage);
socket.on("chat joined", (data) => {
  conversationId = data.conversationId;
  customerName = data.customerName;
});

if (role === "admin") {
  const activeConversation = document.getElementById("active-conversation");

  socket.on("conversation list", (conversations) => {
    if (conversations.length === 0) {
      conversationId = null;
      customerName = "";
      activeConversation.textContent = "Chưa có khách hàng nào nhắn tin";
      messages.innerHTML = "";
      setStatus("Chưa có hội thoại.", "");
      return;
    }

    const current = conversations.find((item) => item.id === conversationId);
    const conversation = current || conversations[0];
    conversationId = conversation.id;
    customerName = conversation.name;
    activeConversation.textContent = `Đang chat với ${conversation.name}`;
    socket.emit("join conversation", {
      role: "admin",
      conversationId: conversation.id,
    });
  });

  socket.on("conversation updated", () => socket.emit("get conversations"));
}
