import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Home, Mail, Plus, Briefcase, User, Search, Menu } from "lucide-react";

// const API = "http://127.0.0.1:8000";
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";

const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  accent: "#7FB3B0",
};

// === MATCHED WITH FEED + PROFILE - SAME INITIALS + SAME COLORS ===
const getInitials = (name) => {
  if (!name) return "??";
  const clean = name.replace("@", "").replace("_", " ").trim();
  if (!clean) return "??";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
};

const getAvatarColor = (name) => {
  const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"];
  let sum = 0;
  for (let c of (name || "?")) sum += c.charCodeAt(0);
  return colors[sum % colors.length];
};

const Avatar = ({ username, size = 52, fontSize = 16 }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", flexShrink: 0,
    background: getAvatarColor(username), display: "flex",
    alignItems: "center", justifyContent: "center",
    fontWeight: 800, fontSize, color: "#fff",
  }}>
    {getInitials(username)}
  </div>
);

// === MATCHED WITH FEED - SAME LOGO STYLE ===
// Feed: Vibe (white) + Hub (teal)
const VibeHubLogo = () => (
  <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", color: T.text }}>
    Vibe<span style={{ color: T.accent }}>Hub</span>
  </span>
);

export default function MessagePage({ setPage }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [chats, setChats] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  const formatTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "now";
    if (diffMin < 60) return `${diffMin}m`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH}h`;
    return d.toLocaleDateString();
  };

  const fetchChats = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await axios.get(`${API}/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const mapped = (res.data || []).map((c) => ({
        id: c.id || c.other_user_id || c.conversation_id,
        other_user_id: c.other_user_id || c.id,
        username: c.username ? `@${c.username.replace("@", "")}` : "@user",
        name: c.name || c.username || "User",
        // No more pravatar - we use initials now
        avatar: null,
        last: c.last_message || "No messages yet",
        time: c.last_message_at ? formatTime(c.last_message_at) : "",
        unread: c.unread_count || 0,
      }));
      setChats(mapped);
    } catch (err) {
      console.error("fetch chats failed", err);
      setError("Could not load messages. Pull to retry.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!token) return;
    axios.get(`${API}/messages/users/all`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(res => setAllUsers(res.data || [])).catch(e => console.log("all users failed", e));
  }, [token]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (token) fetchChats();
    }, 15000);
    return () => clearInterval(interval);
  }, [token, fetchChats]);

  const filtered = chats.filter(
    (c) =>
      c.username.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.last.toLowerCase().includes(search.toLowerCase())
  );

  const searchedUsers = search.trim()
    ? allUsers.filter((u) =>
        u.username.toLowerCase().includes(search.toLowerCase())
      ).filter((u) => !chats.some((c) => String(c.other_user_id) === String(u.id) || String(c.other_user_id) === String(u.other_user_id)))
    : [];

  const go = (page) => {
    if (setPage) setPage(page);
    else navigate(page === "dashboard" ? "/" : `/${page}`);
  };

  const openChat = async (chat) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chat.id ? { ...c, unread: 0 } : c))
    );
    try {
      await axios.post(
        `${API}/messages/conversations/${chat.other_user_id}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {}
    navigate(`/chat/${chat.other_user_id}`, {
      state: { username: chat.username, avatar: null, name: chat.name },
    });
  };

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg, color: T.text }}>
      <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>

        {/* HEADER - MATCHED WITH FEED */}
        <div className="p-4 flex items-center justify-between">
          <VibeHubLogo />
          <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}>
            <Menu size={18} />
          </button>
        </div>

        {/* MESSAGES TITLE - like Feed style */}
        <div className="px-4 pb-3">
          <h1 className="font-bold text-[20px]" style={{ color: T.text }}>Messages</h1>
        </div>

        {/* SEARCH */}
        <div className="px-4">
          <div className="flex items-center gap-2 rounded-full px-4 py-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <Search size={16} style={{ color: T.muted }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users to chat..."
              className="bg-transparent outline-none flex-1 text-[14px] placeholder:text-[#A8A8A8]"
              style={{ color: T.text }}
            />
          </div>
        </div>

        {/* CHAT LIST */}
        <div className="p-4">
          <p className="text-[11px] font-bold tracking-wider mb-3" style={{ color: T.muted }}>{search ? "SEARCH RESULTS" : "MESSAGES"}</p>

          {loading && (
            <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>Loading messages...</p>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <p className="text-[13px] mb-3" style={{ color: T.muted }}>{error}</p>
              <button onClick={fetchChats} className="px-4 py-2 rounded-full text-[13px] font-bold" style={{ background: T.accent, color: "#121212" }}>Retry</button>
            </div>
          )}

          {!loading && !error && (
            <div className="space-y-3">
              {/* OLD CHATS - DP NOW MATCHES FEED */}
              {filtered.map((c) => (
                <button key={c.id} onClick={() => openChat(c)} className="w-full flex items-center gap-3 rounded-[16px] p-3 text-left" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                  <div className="relative shrink-0">
                    <Avatar username={c.username} size={52} fontSize={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>{c.username}</p>
                    <p className="text-[13px] truncate" style={{ color: c.unread > 0 ? T.text : T.muted }}>{c.last}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-[11px]" style={{ color: T.muted }}>{c.time}</span>
                    {c.unread > 0 && (
                      <span className="min-w-[22px] h-[22px] px-1.5 rounded-full flex items-center justify-center text-[11px] font-bold" style={{ background: T.accent, color: "#121212" }}>
                        {c.unread}
                      </span>
                    )}
                  </div>
                </button>
              ))}

              {/* NEW USERS - DP ALSO MATCHES */}
              {searchedUsers.map((u) => (
                <button key={`user-${u.id}`} onClick={() => openChat({ id: u.id, other_user_id: u.other_user_id || u.id, username: `@${u.username}`, avatar: null, name: u.username })} className="w-full flex items-center gap-3 rounded-[16px] p-3 text-left" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                  <Avatar username={u.username} size={52} fontSize={16} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>@{u.username}</p>
                    <p className="text-[13px] truncate" style={{ color: T.accent }}>Tap to start chatting →</p>
                  </div>
                </button>
              ))}

              {filtered.length === 0 && searchedUsers.length === 0 && (
                <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>
                  {search ? `No user found for "${search}"` : "No conversations yet. Search a name to start chatting."}
                </p>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM NAV */}
        <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
          <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
          <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.text }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
          <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
          <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
          <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
        </div>

      </div>
    </div>
  );
}




// import { useState, useEffect, useCallback } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, Search, Menu } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
// };

// function VHLogo({ size = 32 }) {
//   return (
//     <div
//       className="flex items-center justify-center font-black shrink-0"
//       style={{
//         width: size,
//         height: size,
//         background: T.accent,
//         color: "#121212",
//         borderRadius: 8,
//         fontSize: size * 0.42,
//         letterSpacing: "-0.5px",
//       }}
//     >
//       VH
//     </div>
//   );
// }

// export default function MessagePage({ setPage }) {
//   const navigate = useNavigate();
//   const [search, setSearch] = useState("");
//   const [chats, setChats] = useState([]);
//   const [allUsers, setAllUsers] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const token = localStorage.getItem("token");

//   const formatTime = (iso) => {
//     if (!iso) return "";
//     const d = new Date(iso);
//     const now = new Date();
//     const diffMs = now - d;
//     const diffMin = Math.floor(diffMs / 60000);
//     if (diffMin < 1) return "now";
//     if (diffMin < 60) return `${diffMin}m`;
//     const diffH = Math.floor(diffMin / 60);
//     if (diffH < 24) return `${diffH}h`;
//     return d.toLocaleDateString();
//   };

//   const fetchChats = useCallback(async () => {
//     if (!token) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       setError("");
//       const res = await axios.get(`${API}/messages/conversations`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       const mapped = (res.data || []).map((c) => ({
//         id: c.id || c.other_user_id || c.conversation_id,
//         other_user_id: c.other_user_id || c.id,
//         username: c.username ? `@${c.username.replace("@", "")}` : "@user",
//         name: c.name || c.username || "User",
//         avatar: c.avatar || `https://i.pravatar.cc/100?u=${c.other_user_id}`,
//         last: c.last_message || "No messages yet",
//         time: c.last_message_at ? formatTime(c.last_message_at) : "",
//         unread: c.unread_count || 0,
//       }));
//       setChats(mapped);
//     } catch (err) {
//       console.error("fetch chats failed", err);
//       setError("Could not load messages. Pull to retry.");
//     } finally {
//       setLoading(false);
//     }
//   }, [token]);

//   useEffect(() => {
//     fetchChats();
//   }, [fetchChats]);

//   // NEW: Load ALL users - so search can find people you never chat with
//   useEffect(() => {
//     if (!token) return;
//     axios.get(`${API}/messages/users/all`, {
//       headers: { Authorization: `Bearer ${token}` },
//     }).then(res => setAllUsers(res.data || [])).catch(e => console.log("all users failed", e));
//   }, [token]);

//   useEffect(() => {
//     const interval = setInterval(() => {
//       if (token) fetchChats();
//     }, 15000);
//     return () => clearInterval(interval);
//   }, [token, fetchChats]);

//   const filtered = chats.filter(
//     (c) =>
//       c.username.toLowerCase().includes(search.toLowerCase()) ||
//       c.name.toLowerCase().includes(search.toLowerCase()) ||
//       c.last.toLowerCase().includes(search.toLowerCase())
//   );

//   // NEW: When you search, show users from DB wey you never chat with
//   const searchedUsers = search.trim()
//     ? allUsers.filter((u) =>
//         u.username.toLowerCase().includes(search.toLowerCase())
//       ).filter((u) => !chats.some((c) => String(c.other_user_id) === String(u.id) || String(c.other_user_id) === String(u.other_user_id)))
//     : [];

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

//   const openChat = async (chat) => {
//     setChats((prev) =>
//       prev.map((c) => (c.id === chat.id ? { ...c, unread: 0 } : c))
//     );
//     try {
//       await axios.post(
//         `${API}/messages/conversations/${chat.other_user_id}/read`,
//         {},
//         { headers: { Authorization: `Bearer ${token}` } }
//       );
//     } catch {}
//     navigate(`/chat/${chat.other_user_id}`, {
//       state: { username: chat.username, avatar: chat.avatar, name: chat.name },
//     });
//   };

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg, color: T.text }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>

//         {/* HEADER */}
//         <div className="p-4 flex items-center justify-between">
//           <div className="flex items-center gap-2.5">
//             <VHLogo size={32} />
//             <h1 className="font-bold text-[20px]" style={{ color: T.text }}>Messages</h1>
//           </div>
//           <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}>
//             <Menu size={18} />
//           </button>
//         </div>

//         {/* SEARCH */}
//         <div className="px-4">
//           <div className="flex items-center gap-2 rounded-full px-4 py-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//             <Search size={16} style={{ color: T.muted }} />
//             <input
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               placeholder="Search users to chat..."
//               className="bg-transparent outline-none flex-1 text-[14px] placeholder:text-[#A8A8A8]"
//               style={{ color: T.text }}
//             />
//           </div>
//         </div>

//         {/* CHAT LIST */}
//         <div className="p-4">
//           <p className="text-[11px] font-bold tracking-wider mb-3" style={{ color: T.muted }}>{search ? "SEARCH RESULTS" : "MESSAGES"}</p>

//           {loading && (
//             <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>Loading messages...</p>
//           )}

//           {!loading && error && (
//             <div className="text-center py-8">
//               <p className="text-[13px] mb-3" style={{ color: T.muted }}>{error}</p>
//               <button onClick={fetchChats} className="px-4 py-2 rounded-full text-[13px] font-bold" style={{ background: T.accent, color: "#121212" }}>Retry</button>
//             </div>
//           )}

//           {!loading && !error && (
//             <div className="space-y-3">
//               {/* OLD CHATS */}
//               {filtered.map((c) => (
//                 <button key={c.id} onClick={() => openChat(c)} className="w-full flex items-center gap-3 rounded-[16px] p-3 text-left" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <div className="relative shrink-0">
//                     <img src={c.avatar} alt={c.username} className="w-[52px] h-[52px] rounded-full object-cover" />
//                   </div>
//                   <div className="flex-1 min-w-0">
//                     <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>{c.username}</p>
//                     <p className="text-[13px] truncate" style={{ color: c.unread > 0 ? T.text : T.muted }}>{c.last}</p>
//                   </div>
//                   <div className="flex flex-col items-end gap-1.5 shrink-0">
//                     <span className="text-[11px]" style={{ color: T.muted }}>{c.time}</span>
//                     {c.unread > 0 && (
//                       <span className="min-w-[22px] h-[22px] px-1.5 rounded-full flex items-center justify-center text-[11px] font-bold" style={{ background: T.accent, color: "#121212" }}>
//                         {c.unread}
//                       </span>
//                     )}
//                   </div>
//                 </button>
//               ))}

//               {/* NEW: PEOPLE YOU NEVER CHAT WITH - FROM SEARCH */}
//               {searchedUsers.map((u) => (
//                 <button key={`user-${u.id}`} onClick={() => openChat({ id: u.id, other_user_id: u.other_user_id || u.id, username: `@${u.username}`, avatar: u.avatar, name: u.username })} className="w-full flex items-center gap-3 rounded-[16px] p-3 text-left" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <img src={u.avatar} alt={u.username} className="w-[52px] h-[52px] rounded-full object-cover" />
//                   <div className="flex-1 min-w-0">
//                     <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>@{u.username}</p>
//                     <p className="text-[13px] truncate" style={{ color: T.accent }}>Tap to start chatting →</p>
//                   </div>
//                 </button>
//               ))}

//               {filtered.length === 0 && searchedUsers.length === 0 && (
//                 <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>
//                   {search ? `No user found for "${search}"` : "No conversations yet. Search a name to start chatting."}
//                 </p>
//               )}
//             </div>
//           )}
//         </div>

//         {/* BOTTOM NAV */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.text }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// }










// import { useState, useEffect, useCallback } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, Search, Menu } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
// };

// function VHLogo({ size = 32 }) {
//   return (
//     <div
//       className="flex items-center justify-center font-black shrink-0"
//       style={{
//         width: size,
//         height: size,
//         background: T.accent,
//         color: "#121212",
//         borderRadius: 8,
//         fontSize: size * 0.42,
//         letterSpacing: "-0.5px",
//       }}
//     >
//       VH
//     </div>
//   );
// }

// export default function MessagePage({ setPage }) {
//   const navigate = useNavigate();
//   const [search, setSearch] = useState("");
//   const [chats, setChats] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const token = localStorage.getItem("token");

//   const fetchChats = useCallback(async () => {
//     if (!token) {
//       setLoading(false);
//       return;
//     }
//     try {
//       setLoading(true);
//       setError("");
//       const res = await axios.get(`${API}/messages/conversations`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });

//       // Backend returns: [{ id, other_user_id, username, avatar, last_message, last_message_at, unread_count }]
//       const mapped = (res.data || []).map((c) => ({
//         id: c.id || c.other_user_id || c.conversation_id,
//         other_user_id: c.other_user_id,
//         username: c.username ? `@${c.username.replace("@", "")}` : "@user",
//         name: c.name || c.username || "User",
//         avatar: c.avatar || `https://i.pravatar.cc/100?u=${c.other_user_id}`,
//         last: c.last_message || "No messages yet",
//         time: c.last_message_at ? formatTime(c.last_message_at) : "",
//         unread: c.unread_count || 0,
//       }));
//       setChats(mapped);
//     } catch (err) {
//       console.error("fetch chats failed", err);
//       setError("Could not load messages. Pull to retry.");
//     } finally {
//       setLoading(false);
//     }
//   }, [token]);

//   useEffect(() => {
//     fetchChats();
//   }, [fetchChats]);

//   // Auto refresh every 15s so new messages appear without reload
//   useEffect(() => {
//     const interval = setInterval(() => {
//       if (token) fetchChats();
//     }, 15000);
//     return () => clearInterval(interval);
//   }, [token, fetchChats]);

//   const formatTime = (iso) => {
//     if (!iso) return "";
//     const d = new Date(iso);
//     const now = new Date();
//     const diffMs = now - d;
//     const diffMin = Math.floor(diffMs / 60000);
//     if (diffMin < 1) return "now";
//     if (diffMin < 60) return `${diffMin}m`;
//     const diffH = Math.floor(diffMin / 60);
//     if (diffH < 24) return `${diffH}h`;
//     return d.toLocaleDateString();
//   };

//   const filtered = chats.filter(
//     (c) =>
//       c.username.toLowerCase().includes(search.toLowerCase()) ||
//       c.name.toLowerCase().includes(search.toLowerCase()) ||
//       c.last.toLowerCase().includes(search.toLowerCase())
//   );

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

//   const openChat = async (chat) => {
//     // Optimistic mark as read
//     setChats((prev) =>
//       prev.map((c) => (c.id === chat.id ? { ...c, unread: 0 } : c))
//     );
//     // Tell backend we read it
//     try {
//       await axios.post(
//         `${API}/messages/conversations/${chat.id}/read`,
//         {},
//         { headers: { Authorization: `Bearer ${token}` } }
//       );
//     } catch {}
//     navigate(`/chat/${chat.other_user_id || chat.id}`, {
//       state: { username: chat.username, avatar: chat.avatar },
//     });
//   };

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg, color: T.text }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>

//         {/* HEADER */}
//         <div className="p-4 flex items-center justify-between">
//           <div className="flex items-center gap-2.5">
//             <VHLogo size={32} />
//             <h1 className="font-bold text-[20px]" style={{ color: T.text }}>Messages</h1>
//           </div>
//           <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}>
//             <Menu size={18} />
//           </button>
//         </div>

//         {/* SEARCH */}
//         <div className="px-4">
//           <div className="flex items-center gap-2 rounded-full px-4 py-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//             <Search size={16} style={{ color: T.muted }} />
//             <input
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               placeholder="Search messages"
//               className="bg-transparent outline-none flex-1 text-[14px] placeholder:text-[#A8A8A8]"
//               style={{ color: T.text }}
//             />
//           </div>
//         </div>

//         {/* CHAT LIST - STATUS / STORIES REMOVED */}
//         <div className="p-4">
//           <p className="text-[11px] font-bold tracking-wider mb-3" style={{ color: T.muted }}>MESSAGES</p>

//           {loading && (
//             <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>Loading messages...</p>
//           )}

//           {!loading && error && (
//             <div className="text-center py-8">
//               <p className="text-[13px] mb-3" style={{ color: T.muted }}>{error}</p>
//               <button onClick={fetchChats} className="px-4 py-2 rounded-full text-[13px] font-bold" style={{ background: T.accent, color: "#121212" }}>Retry</button>
//             </div>
//           )}

//           {!loading && !error && (
//             <div className="space-y-3">
//               {filtered.map((c) => (
//                 <button key={c.id} onClick={() => openChat(c)} className="w-full flex items-center gap-3 rounded-[16px] p-3 text-left" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <div className="relative shrink-0">
//                     <img src={c.avatar} alt={c.username} className="w-[52px] h-[52px] rounded-full object-cover" />
//                   </div>
//                   <div className="flex-1 min-w-0">
//                     <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>{c.username}</p>
//                     <p className="text-[13px] truncate" style={{ color: c.unread > 0 ? T.text : T.muted }}>{c.last}</p>
//                   </div>
//                   <div className="flex flex-col items-end gap-1.5 shrink-0">
//                     <span className="text-[11px]" style={{ color: T.muted }}>{c.time}</span>
//                     {c.unread > 0 && (
//                       <span className="min-w-[22px] h-[22px] px-1.5 rounded-full flex items-center justify-center text-[11px] font-bold" style={{ background: T.accent, color: "#121212" }}>
//                         {c.unread}
//                       </span>
//                     )}
//                   </div>
//                 </button>
//               ))}
//               {filtered.length === 0 && (
//                 <p className="text-center py-8 text-[13px]" style={{ color: T.muted }}>
//                   {search ? "No messages found" : "No conversations yet. Start chatting from a profile."}
//                 </p>
//               )}
//             </div>
//           )}
//         </div>

//         {/* BOTTOM NAV */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.text }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// }