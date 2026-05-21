import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const API = "http://localhost:5000";
const COLORS = [
  "#22d3ee",
  "#f472b6",
  "#a78bfa",
  "#34d399",
  "#fb923c",
  "#facc15",
];
const getColor = (id) => COLORS[id?.charCodeAt(0) % COLORS.length] || "#6366f1";
const getInitials = (name) =>
  name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "??";

export default function Chat() {
  const { user, token, logout } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const [users, setUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [search, setSearch] = useState("");
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [hoveredMsg, setHoveredMsg] = useState(null);

  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);
  const fileInputRef = useRef(null);

  // Fetch all users
  useEffect(() => {
    axios
      .get(`${API}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setUsers(res.data))
      .catch(console.error);
  }, [token]);

  // Fetch messages
  useEffect(() => {
    if (!activeUser) return;
    setLoadingMsgs(true);
    setMessages([]);
    axios
      .get(`${API}/api/messages/${activeUser._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setMessages(res.data))
      .catch(console.error)
      .finally(() => setLoadingMsgs(false));
  }, [activeUser, token]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.on("message:receive", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("message:sent", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("message:deleted", ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? { ...m, deleted: true, text: "", image: "" }
            : m,
        ),
      );
    });

    socket.on("typing:start", ({ from }) => {
      if (activeUser && from === activeUser._id) setTyping(true);
    });

    socket.on("typing:stop", ({ from }) => {
      if (activeUser && from === activeUser._id) setTyping(false);
    });

    return () => {
      socket.off("message:receive");
      socket.off("message:sent");
      socket.off("message:deleted");
      socket.off("typing:start");
      socket.off("typing:stop");
    };
  }, [socket, activeUser]);

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  // Image select karo
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Image cancel
  const cancelImage = () => {
    setImageFile(null);
    setImagePreview(null);
    fileInputRef.current.value = "";
  };

  // Message send
  const sendMessage = async () => {
    if (!activeUser || !socket) return;
    if (!input.trim() && !imageFile) return;

    let imageUrl = "";

    // Pehle image upload karo agar hai
    if (imageFile) {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("image", imageFile);
        const { data } = await axios.post(`${API}/api/upload`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        imageUrl = data.imageUrl;
      } catch (err) {
        console.error("Upload failed", err);
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    socket.emit("message:send", {
      senderId: user._id,
      receiverId: activeUser._id,
      text: input.trim(),
      image: imageUrl,
    });

    setInput("");
    cancelImage();
    socket.emit("typing:stop", { receiverId: activeUser._id });
  };

  // Message delete
  const deleteMessage = (messageId) => {
    if (!socket || !activeUser) return;
    socket.emit("message:delete", {
      messageId,
      receiverId: activeUser._id,
    });
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!socket || !activeUser) return;
    socket.emit("typing:start", { receiverId: activeUser._id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("typing:stop", { receiverId: activeUser._id });
    }, 1500);
  };

  const isOnline = (uid) => onlineUsers.includes(uid);
  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="h-screen flex bg-[#0a0a0f] overflow-hidden">
      {/* SIDEBAR */}
      <div className="w-72 min-w-[288px] flex flex-col bg-[#0d0d15] border-r border-[#1a1a28]">
        <div className="p-4 border-b border-[#1a1a28]">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center text-lg">
              ⚡
            </div>
            <div>
              <div className="text-white font-bold text-sm">NexChat</div>
              <div className="text-green-400 text-xs">● Live</div>
            </div>
            <button
              onClick={logout}
              className="ml-auto text-[#44445a] hover:text-red-400 transition-colors text-lg"
              title="Logout"
            >
              🚪
            </button>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search karo..."
            className="w-full bg-[#16162a] border border-[#1e1e38] text-white rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {filteredUsers.map((u) => {
            const color = getColor(u._id);
            const active = activeUser?._id === u._id;
            const online = isOnline(u._id);
            return (
              <button
                key={u._id}
                onClick={() => setActiveUser(u)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-l-2
                  ${active ? "bg-indigo-500/10 border-indigo-500" : "border-transparent hover:bg-white/[0.03]"}`}
              >
                <div className="relative shrink-0">
                  <div
                    className="w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-xs"
                    style={{
                      background: `${color}22`,
                      border: `1.5px solid ${color}55`,
                      color,
                    }}
                  >
                    {getInitials(u.name)}
                  </div>
                  <div
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0d15] ${online ? "bg-green-400" : "bg-gray-600"}`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-sm font-semibold truncate ${active ? "text-white" : "text-[#ccc]"}`}
                  >
                    {u.name}
                  </div>
                  <div
                    className={`text-xs ${online ? "text-green-400" : "text-[#44445a]"}`}
                  >
                    {online ? "Online" : "Offline"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#1a1a28] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center text-white text-xs font-bold">
            {getInitials(user.name)}
          </div>
          <div>
            <div className="text-white text-xs font-semibold">{user.name}</div>
            <div className="text-green-400 text-[10px]">● Online</div>
          </div>
        </div>
      </div>

      {/* CHAT PANEL */}
      <div className="flex-1 flex flex-col">
        {!activeUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-white text-xl font-bold mb-2">
              NexChat mein swagat hai!
            </h2>
            <p className="text-[#44445a] text-sm">
              Left side se kisi user ko select karo
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-5 py-3 bg-[#0d0d15] border-b border-[#1a1a28] flex items-center gap-3">
              <div className="relative">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs"
                  style={{
                    background: `${getColor(activeUser._id)}22`,
                    border: `1.5px solid ${getColor(activeUser._id)}55`,
                    color: getColor(activeUser._id),
                  }}
                >
                  {getInitials(activeUser.name)}
                </div>
                <div
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0d15] ${isOnline(activeUser._id) ? "bg-green-400" : "bg-gray-600"}`}
                />
              </div>
              <div>
                <div className="text-white font-bold text-sm">
                  {activeUser.name}
                </div>
                <div
                  className={`text-xs ${typing ? "text-indigo-400" : isOnline(activeUser._id) ? "text-green-400" : "text-[#44445a]"}`}
                >
                  {typing
                    ? "typing..."
                    : isOnline(activeUser._id)
                      ? "Online"
                      : "Offline"}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-2">
              {loadingMsgs && (
                <div className="text-center text-[#44445a] text-sm mt-10">
                  Load ho raha hai...
                </div>
              )}
              {!loadingMsgs && messages.length === 0 && (
                <div className="text-center text-[#2a2a3a] mt-16">
                  <div className="text-4xl mb-2">👋</div>
                  <div className="text-sm">
                    {activeUser.name} ko pehla message bhejo!
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isMe = (msg.sender._id || msg.sender) === user._id;
                const isHovered = hoveredMsg === msg._id;

                return (
                  <div
                    key={msg._id}
                    className={`msg-pop flex ${isMe ? "justify-end" : "justify-start"} items-end gap-2`}
                    onMouseEnter={() => setHoveredMsg(msg._id)}
                    onMouseLeave={() => setHoveredMsg(null)}
                  >
                    {!isMe && (
                      <div
                        className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{
                          background: `${getColor(activeUser._id)}22`,
                          color: getColor(activeUser._id),
                        }}
                      >
                        {getInitials(activeUser.name)}
                      </div>
                    )}

                    <div className="max-w-[65%] flex items-end gap-2">
                      {/* Delete button — sirf apne message pe hover pe dikhega */}
                      {isMe && !msg.deleted && isHovered && (
                        <button
                          onClick={() => deleteMessage(msg._id)}
                          className="text-red-400 hover:text-red-300 text-xs bg-[#1a1a28] px-2 py-1 rounded-lg transition-colors shrink-0"
                          title="Delete karo"
                        >
                          🗑️
                        </button>
                      )}

                      <div>
                        {msg.deleted ? (
                          <div
                            className="px-4 py-2.5 text-sm italic"
                            style={{
                              background: "#1a1a28",
                              color: "#44445a",
                              borderRadius: isMe
                                ? "16px 16px 4px 16px"
                                : "16px 16px 16px 4px",
                            }}
                          >
                            🚫 Message delete ho gaya
                          </div>
                        ) : (
                          <div>
                            {/* Image */}
                            {msg.image && (
                              <div className="mb-1">
                                <img
                                  src={msg.image}
                                  alt="sent"
                                  className="rounded-2xl max-w-[250px] max-h-[300px] object-cover cursor-pointer"
                                  style={{
                                    borderRadius: isMe
                                      ? "16px 16px 4px 16px"
                                      : "16px 16px 16px 4px",
                                  }}
                                  onClick={() =>
                                    window.open(msg.image, "_blank")
                                  }
                                />
                              </div>
                            )}
                            {/* Text */}
                            {msg.text && (
                              <div
                                className="px-4 py-2.5 text-sm leading-relaxed"
                                style={{
                                  background: isMe
                                    ? "linear-gradient(135deg,#6366f1,#4f46e5)"
                                    : "#1a1a28",
                                  color: isMe ? "#fff" : "#ccc",
                                  borderRadius: isMe
                                    ? "16px 16px 4px 16px"
                                    : "16px 16px 16px 4px",
                                  boxShadow: isMe
                                    ? "0 4px 16px rgba(99,102,241,0.3)"
                                    : "none",
                                }}
                              >
                                {msg.text}
                              </div>
                            )}
                          </div>
                        )}
                        <div
                          className={`text-[10px] text-[#2a2a3a] mt-1 ${isMe ? "text-right" : "text-left"}`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {isMe && !msg.deleted && " ✓✓"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator */}
              {typing && (
                <div className="flex items-end gap-2">
                  <div
                    className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={{
                      background: `${getColor(activeUser._id)}22`,
                      color: getColor(activeUser._id),
                    }}
                  >
                    {getInitials(activeUser.name)}
                  </div>
                  <div className="bg-[#1a1a28] px-4 py-3 rounded-2xl flex gap-1 items-center">
                    <div className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    <div className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    <div className="typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Image Preview */}
            {imagePreview && (
              <div className="px-4 py-2 bg-[#0d0d15] border-t border-[#1a1a28] flex items-center gap-3">
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="preview"
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <button
                    onClick={cancelImage}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full text-white text-xs flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
                <span className="text-[#44445a] text-sm">
                  Image ready to send
                </span>
              </div>
            )}

            {/* Input Bar */}
            <div className="px-4 py-3 bg-[#0d0d15] border-t border-[#1a1a28] flex items-center gap-3">
              {/* Hidden file input */}
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleImageSelect}
                className="hidden"
              />

              {/* Photo button */}
              <button
                onClick={() => fileInputRef.current.click()}
                className="w-11 h-11 rounded-xl bg-[#1a1a28] hover:bg-[#22223a] text-xl flex items-center justify-center transition-colors shrink-0"
                title="Photo bhejo"
              >
                📷
              </button>

              <input
                value={input}
                onChange={handleTyping}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder={`${activeUser.name.split(" ")[0]} ko message karo...`}
                className="flex-1 bg-[#16162a] border border-[#1e1e38] text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-500 transition-colors"
              />

              <button
                onClick={sendMessage}
                disabled={(!input.trim() && !imageFile) || uploading}
                className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white flex items-center justify-center text-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-40 shadow-lg shadow-indigo-500/30 shrink-0"
              >
                {uploading ? "⏳" : "➤"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
