import { useState, useEffect, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

const API = "https://vibehub-cdvr.onrender.com";
const T = {
  bg: "#1E2624",
  header: "#1A2120",
  card: "#2A3532",
  border: "#333F3B",
  text: "#FFFFFF",
  muted: "#9AA8A5",
  accent: "#7FB3B0",
  input: "#2A3532",
};

// FIXED: Must match MessagePage + Profile EXACTLY - remove @ + lowercase
const getAvatarKey = (username) => `vibehub_avatar_${String(username || "you").toLowerCase().replace("@", "")}`;
const getStoredAvatar = (username) => {
  const v = localStorage.getItem(getAvatarKey(username)) || "";
  if (v.startsWith("blob:")) return "";
  return v;
};
const normalizeAvatar = (url) => {
  if (!url) return "";
  if (url.startsWith("blob:")) return "";
  if (url.startsWith("http") || url.startsWith("data:")) return url;
  return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
};
const getAvatarFromUser = (u) => {
  if (!u) return "";
  return normalizeAvatar(u.profile_pic || u.avatar_url || u.avatar || "");
};

const getInitials = (name) => {
  if (!name) return "??";
  const clean = String(name).replace("@", "").replace("_", " ").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
};
const getAvatarColor = (name) => {
  const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"];
  let sum = 0; for (let c of (name || "?")) sum += c.charCodeAt(0);
  return colors[sum % colors.length];
};

export default function Chat() {
  const { id } = useParams();
  const otherId = Number(id);
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const username = location.state?.username || "@user";
  const name = location.state?.name || username;
  const cleanUsername = String(username).replace("@", "");
  const [avatarUrl, setAvatarUrl] = useState(() => getStoredAvatar(cleanUsername) || location.state?.avatar || location.state?.profile_pic || "");

  const avatar = avatarUrl || getStoredAvatar(cleanUsername) || location.state?.avatar || "";

  const formatTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const fetchMessages = async () => {
    if (!token || !otherId || Number.isNaN(otherId)) return;
    try {
      const res = await axios.get(`${API}/messages/${otherId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessages(res.data || []);
    } catch (e) {
      console.log("fetch chat failed", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async () => {
    if (!token) return;
    const stored = getStoredAvatar(cleanUsername);
    if (stored) setAvatarUrl(stored);
    try {
      const res = await axios.get(`${API}/users/${cleanUsername}`, { headers: { Authorization: `Bearer ${token}` } });
      const u = res.data?.user || res.data?.profile || res.data;
      const pic = getAvatarFromUser(u);
      if (pic) {
        setAvatarUrl(pic);
        localStorage.setItem(getAvatarKey(cleanUsername), pic);
      }
    } catch (e) {
      console.log("fetch profile for DP failed", e.response?.data || e.message);
    }
  };

  useEffect(() => { fetchMessages(); fetchProfile(); }, [otherId]);

  useEffect(() => {
    const onStorage = () => {
      const stored = getStoredAvatar(cleanUsername);
      if (stored) setAvatarUrl(stored);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [cleanUsername]);

  useEffect(() => {
    const t = setInterval(fetchMessages, 3000);
    return () => clearInterval(t);
  }, [otherId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    const msgText = text;
    const tempId = Date.now();
    setText("");
    setSending(true);
    // Optimistic
    setMessages(prev => [...prev, { id: tempId, content: msgText, is_mine: true, created_at: new Date().toISOString() }]);
    try {
      await axios.post(`${API}/messages/send`,
        { receiver_id: otherId, content: msgText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchMessages();
    } catch (err) {
      console.log(err);
      // FIXED: Remove fake message if send fail
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setText(msgText);
      alert("Failed to send. Check network.");
    } finally { setSending(false); }
  };

  const goBack = () => {
    localStorage.setItem("returnTo", "message");
    navigate("/");
  };

  // FIXED: No more pravatar random face - use initials like Profile
  const AvatarImg = ({ size = 38 }) => {
    if (avatar) return <img src={avatar} onError={(e) => { e.currentTarget.style.display = "none"; }} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover" }} />;
    return <div style={{ width: size, height: size, borderRadius: "50%", background: getAvatarColor(username), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 12, color: "#fff" }}>{getInitials(username)}</div>;
  };

  return (
    <div className="min-h-screen flex justify-center" style={{ background: "#0F1514", color: T.text }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col" style={{ background: T.bg }}>
        <div className="px-3 py-3 flex items-center gap-2.5 sticky top-0 z-10" style={{ background: T.header, borderBottom: `1px solid ${T.border}` }}>
          <button onClick={goBack} className="w-8 h-8 flex items-center justify-center rounded-full text-[18px] hover:bg-white/10">←</button>
          <AvatarImg size={38} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[14.5px] truncate leading-tight">{username}</p>
            <p className="text-[11.5px] truncate leading-tight" style={{ color: T.muted }}>Online • {name}</p>
          </div>
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "#4ADE80" }} />
        </div>

        <div className="flex-1 px-3 py-3 space-y-2 overflow-y-auto">
          {loading && <p className="text-center text-[12.5px] py-4" style={{ color: T.muted }}>Loading...</p>}

          {!loading && messages.length === 0 && (
            <div className="text-center py-12">
              <AvatarImg size={64} />
              <p className="font-bold text-[14px] mt-2">{username}</p>
              <p className="text-[12.5px] mt-1 px-8" style={{ color: T.muted }}>No messages yet. Say hi 👋</p>
              <p className="text-[11px] mt-2 inline-block px-3 py-1 rounded-full" style={{ background: T.card, color: T.muted }}>Messages are private</p>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.is_mine ? "justify-end" : "justify-start"}`}>
              <div
                className="px-3 py-2 rounded-[14px] text-[13.5px] leading-snug shadow-sm"
                style={{
                  maxWidth: "72%",
                  background: m.is_mine ? T.accent : T.card,
                  color: m.is_mine ? "#12211F" : T.text,
                  borderBottomRightRadius: m.is_mine ? 4 : 14,
                  borderBottomLeftRadius: m.is_mine ? 14 : 4,
                }}
              >
                <span>{m.content}</span>
                <span className="block text-right text-[10px] mt-0.5 opacity-60">{formatTime(m.created_at)}</span>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="px-3 py-2.5 flex gap-2 items-center sticky bottom-0" style={{ background: T.header, borderTop: `1px solid ${T.border}` }}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${username}...`}
            className="flex-1 rounded-full px-4 py-2.5 text-[13.5px] outline-none"
            style={{ background: T.input, border: `1px solid ${T.border}`, color: T.text }}
          />
          <button type="submit" disabled={sending} className="w-[40px] h-[40px] rounded-full flex items-center justify-center text-[16px] font-bold shrink-0" style={{ background: sending ? "#5A8F8B" : T.accent, color: "#12211F" }}>↑</button>
        </form>
      </div>
    </div>
  );
}