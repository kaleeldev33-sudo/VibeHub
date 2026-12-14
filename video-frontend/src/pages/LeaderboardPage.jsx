import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Home, Mail, Plus, Briefcase, User, ArrowLeft } from "lucide-react";

const API = "https://vibehub-cdvr.onrender.com";

export default function LeaderboardPage({ setPage, user }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("daily");
  const [earners, setEarners] = useState([]);
  const [loading, setLoading] = useState(true);

  const T = {
    bg: "#121212",
    card: "#1C1C1C",
    border: "#2A2A2A",
    text: "#FFFFFF",
    muted: "#A8A8A8",
    accent: "#7FB3B0",
    like: "#E5484D",
  };

  const getInitials = (name) => {
    if (!name) return "??";
    const clean = String(name).replace("@", "").replace("_", " ").trim();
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

  const displayUser = user?.username || user || localStorage.getItem("username") || "you";

  const go = (page) => {
    if (setPage) setPage(page);
    else navigate(page === "dashboard" ? "/" : `/${page}`);
  };

  // === FIXED: USE YOUR REAL ENDPOINT /wallet/leaderboard ===
  useEffect(() => {
    setLoading(true);
    fetch(`${API}/wallet/leaderboard?period=${filter}&limit=20`)
      .then((r) => r.json())
      .then((data) => {
        const arr = Array.isArray(data) ? data : data?.users || data?.data || [];
        const mapped = arr.map((u, idx) => {
          // Support BOTH formats: your wallet format AND my leaderboard format
          const name = u.name || u.username || "Unknown";
          const rank = u.rank || idx + 1;
          // Your wallet format: views = "29 views", amount = "0%", avatar = "/uploads/..."
          // My format: period_views = 29, coins = 1000, avatar_url = "..."
          const viewsText = u.views || `${formatViews(u.period_views ?? u.total_views ?? 0)} views`;
          const coinsText = u.coins ? `${Number(u.coins).toLocaleString()} Coins` : (u.amount?.includes("%") ? u.amount : `${u.amount || "0"} Coins`);
          const amountText = u.amount || `${Math.min(95, Math.round(((u.coins || 0) / 25400) * 100))}%`;
          let avatar = u.avatar || u.avatar_url || u.profile_pic || "";
          if (avatar && !avatar.startsWith("http") && !avatar.startsWith("data:")) {
            avatar = `${API}${avatar.startsWith("/") ? "" : "/"}${avatar}`;
          }
          return {
            rank,
            name,
            views: viewsText,
            amount: amountText,
            coins: coinsText,
            coinsNum: u.coins || 0,
            avatar,
            icon: rank <= 3 ? "🔥" : (u.icon || ""),
          };
        });
        setEarners(mapped);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filter]);

  function formatViews(n) {
    if (!n) return "0";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(".0", "") + "k";
    return String(n);
  }

  const top3 = earners.length >= 3 ? [earners[1], earners[0], earners[2]] : earners.slice(0, 3);
  const rest = earners.slice(3);
  const me = earners.find((e) => e.name === displayUser);
  const myCoins = me ? me.coins : "1,500 Coins";
  const myAmount = me ? me.amount : "12%";

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        <div className="px-4 pt-4 flex items-center justify-between">
          <button onClick={() => go("wallet")} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><ArrowLeft size={18} /></button>
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", color: T.text }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: getAvatarColor(displayUser), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff" }}>
            {getInitials(displayUser)}
          </div>
        </div>

        <div className="px-4 mt-3 flex items-center justify-between">
          <h1 className="font-bold text-[18px]" style={{ color: T.text }}>Top Earners</h1>
          <span className="text-[11px]" style={{ color: T.muted }}>Weekly resets</span>
        </div>

        <div className="px-4 flex gap-2 mt-4">
          {["daily", "weekly", "monthly"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-5 py-2 rounded-full text-[12px] font-bold capitalize"
              style={filter === f ? { background: T.accent, color: "#121212" } : { background: T.card, color: T.muted, border: `1px solid ${T.border}` }}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="mx-4 mt-4 rounded-[16px] p-4 flex justify-between items-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
          <div>
            <p className="text-[13px] font-bold" style={{ color: T.text }}>Earn ₦500 per 1000 views</p>
            <p className="text-[11px]" style={{ color: T.muted }}>Keep posting to earn more</p>
          </div>
          <span className="text-[20px]">💰</span>
        </div>

        {loading ? (
          <p className="text-center mt-6 text-[13px]" style={{ color: T.muted }}>Loading leaderboard...</p>
        ) : earners.length === 0 ? (
          <p className="text-center mt-6 text-[13px] px-6" style={{ color: T.muted }}>No earners yet. Post a video to be #1 👑</p>
        ) : (
          <>
            <div className="px-4 mt-4 flex gap-2 items-end">
              {top3.map((e) => (
                <div
                  key={e.rank}
                  className="flex-1 rounded-[18px] p-3 text-center"
                  style={{ background: T.card, border: `1px solid ${e.rank === 1 ? T.accent : T.border}`, paddingTop: e.rank === 1 ? 20 : 12 }}
                >
                  {e.avatar ? (
                    <img src={e.avatar} className="w-[48px] h-[48px] rounded-full mx-auto object-cover" alt={e.name} />
                  ) : (
                    <div className="w-[48px] h-[48px] rounded-full mx-auto flex items-center justify-center text-[14px] font-black" style={{ background: getAvatarColor(e.name), color: "#fff" }}>
                      {getInitials(e.name)}
                    </div>
                  )}
                  <p className="text-[13px] font-bold mt-2" style={{ color: T.text }}>{e.name} {e.icon}</p>
                  <p className="text-[12px] font-bold" style={{ color: T.accent }}>{e.coins}</p>
                  <p className="text-[11px]" style={{ color: T.muted }}>{e.views}</p>
                  <span
                    className="inline-block mt-2 px-2.5 py-1 rounded-full text-[11px] font-black"
                    style={e.rank === 1 ? { background: T.accent, color: "#121212" } : { background: T.bg, color: T.text, border: `1px solid ${T.border}` }}
                  >
                    {e.rank === 1 ? "1st 👑" : e.rank === 2 ? "2nd" : "3rd"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mx-4 mt-4 rounded-[18px] p-4" style={{ background: T.card, border: `1px solid ${T.border}` }}>
              <h3 className="font-bold text-[16px] mb-3" style={{ color: T.text }}>Rankings</h3>
              <div className="space-y-3">
                {rest.map((e) => (
                  <div key={e.rank} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}>
                        {e.rank}
                      </span>
                      {e.avatar ? (
                        <img src={e.avatar} className="w-9 h-9 rounded-full object-cover" alt={e.name} />
                      ) : (
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: getAvatarColor(e.name), color: "#fff" }}>
                          {getInitials(e.name)}
                        </div>
                      )}
                      <div>
                        <p className="text-[13px] font-bold" style={{ color: T.text }}>{e.name} {e.icon}</p>
                        <p className="text-[11px]" style={{ color: T.muted }}>{e.views} • {e.coins}</p>
                      </div>
                    </div>
                    <span className="font-bold text-[13px]" style={{ color: T.accent }}>{e.amount}</span>
                  </div>
                ))}

                <div className="flex items-center justify-between rounded-[14px] p-3" style={{ background: "rgba(127,179,176,0.15)", border: `1px solid ${T.accent}` }}>
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: T.accent, color: "#121212" }}>You</span>
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: getAvatarColor(displayUser), color: "#fff" }}>
                      {getInitials(displayUser)}
                    </div>
                    <div>
                      <p className="text-[13px] font-bold" style={{ color: T.text }}>You ({displayUser}) {me ? `#${me.rank}` : ""}</p>
                      <p className="text-[11px]" style={{ color: T.muted }}>{myCoins}</p>
                    </div>
                  </div>
                  <span className="font-bold text-[13px]" style={{ color: T.accent }}>{myAmount}</span>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
          <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
          <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
          <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
          <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
          <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
        </div>
      </div>
    </div>
  );
}
