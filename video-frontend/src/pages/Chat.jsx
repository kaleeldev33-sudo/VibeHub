import { useState, useEffect, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

// const API = "http://127.0.0.1:8000";
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";
// NEW: Light dark-mode - soft, not too black like before
const T = {
  bg: "#1E2624",      // chat bg - light dark
  header: "#1A2120",  // header bg
  card: "#2A3532",    // other person bubble
  border: "#333F3B",
  text: "#FFFFFF",
  muted: "#9AA8A5",
  accent: "#7FB3B0",  // your bubble
  input: "#2A3532",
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
  const bottomRef = useRef(null);

  const username = location.state?.username || "@user";
  const avatar = location.state?.avatar || `https://i.pravatar.cc/100?u=${otherId}`;
  const name = location.state?.name || username;

  const formatTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const fetchMessages = async () => {
    if (!token) return;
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

  useEffect(() => { fetchMessages(); }, [otherId]);

  // Auto refresh - so when other person reply, you see am without refresh
  useEffect(() => {
    const t = setInterval(fetchMessages, 3000);
    return () => clearInterval(t);
  }, [otherId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const msgText = text;
    setText("");
    setMessages(prev => [...prev, { id: Date.now(), content: msgText, is_mine: true, created_at: new Date().toISOString() }]);
    try {
      await axios.post(`${API}/messages/send`,
        { receiver_id: otherId, content: msgText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchMessages();
    } catch (err) {
      console.log(err);
      alert("Failed to send. Check backend is running.");
    }
  };

  // FIXED: Back button - now e go Message list, no be dashboard
  const goBack = () => {
    localStorage.setItem("returnTo", "message");
    navigate("/");
  };

  return (
    <div className="min-h-screen flex justify-center" style={{ background: "#0F1514", color: T.text }}>
      <div className="w-full max-w-[430px] min-h-screen flex flex-col" style={{ background: T.bg }}>

        {/* HEADER */}
        <div className="px-3 py-3 flex items-center gap-2.5 sticky top-0 z-10" style={{ background: T.header, borderBottom: `1px solid ${T.border}` }}>
          <button onClick={goBack} className="w-8 h-8 flex items-center justify-center rounded-full text-[18px] hover:bg-white/10">←</button>
          <img src={avatar} className="w-[38px] h-[38px] rounded-full object-cover" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[14.5px] truncate leading-tight">{username}</p>
            <p className="text-[11.5px] truncate leading-tight" style={{ color: T.muted }}>Online • {name}</p>
          </div>
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "#4ADE80" }} />
        </div>

        {/* MESSAGES - LIGHT BG, SMALL BUBBLES */}
        <div className="flex-1 px-3 py-3 space-y-2 overflow-y-auto">
          {loading && <p className="text-center text-[12.5px] py-4" style={{ color: T.muted }}>Loading...</p>}

          {!loading && messages.length === 0 && (
            <div className="text-center py-12">
              <img src={avatar} className="w-[64px] h-[64px] rounded-full mx-auto mb-2.5 object-cover" />
              <p className="font-bold text-[14px]">{username}</p>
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

        {/* INPUT - SMALL & CLEAN */}
        <form onSubmit={send} className="px-3 py-2.5 flex gap-2 items-center sticky bottom-0" style={{ background: T.header, borderTop: `1px solid ${T.border}` }}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${username}...`}
            className="flex-1 rounded-full px-4 py-2.5 text-[13.5px] outline-none"
            style={{ background: T.input, border: `1px solid ${T.border}`, color: T.text }}
          />
          <button type="submit" className="w-[40px] h-[40px] rounded-full flex items-center justify-center text-[16px] font-bold shrink-0" style={{ background: T.accent, color: "#12211F" }}>↑</button>
        </form>

      </div>
    </div>
  );
}