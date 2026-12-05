import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Home, Mail, Plus, Briefcase, User, ArrowLeft } from "lucide-react";

export default function LeaderboardPage({ setPage, user }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("daily");

  // === MATCHED WITH FEED - SAME TOKENS ===
  const T = {
    bg: "#121212",
    card: "#1C1C1C",
    border: "#2A2A2A",
    text: "#FFFFFF",
    muted: "#A8A8A8",
    accent: "#7FB3B0",
    like: "#E5484D",
  };

  // === MATCHED - SAME INITIALS + SAME COLORS AS FEED ===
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
  const displayUser = user || localStorage.getItem("username") || "you";

  const go = (page) => {
    if (setPage) setPage(page);
    else navigate(page === "dashboard" ? "/" : `/${page}`);
  };

  const earners = [
    { rank: 1, name: "maikobee", views: "45k views", amount: "85%", coins: "25,400 Coins", icon: "🔥" },
    { rank: 2, name: "kaleel_dev", views: "38k views", amount: "72%", coins: "18,920 Coins", icon: "🔥" },
    { rank: 3, name: "alexander", views: "32k views", amount: "65%", coins: "16,730 Coins", icon: "🔥" },
    { rank: 4, name: "sarah_vibe", views: "28k views", amount: "54%", coins: "12,150 Coins", icon: "" },
    { rank: 5, name: "daniel", views: "21k views", amount: "41%", coins: "9,800 Coins", icon: "" },
  ];

  const top3 = [earners[1], earners[0], earners[2]];
  const rest = earners.slice(3);

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>

        {/* HEADER - MATCHED WITH FEED */}
        <div className="px-4 pt-4 flex items-center justify-between">
          <button onClick={() => go("wallet")} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><ArrowLeft size={18} /></button>
          {/* SAME LOGO AS FEED */}
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", color: T.text }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
          {/* YOUR DP - KA like Feed */}
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: getAvatarColor(displayUser), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff" }}>
            {getInitials(displayUser)}
          </div>
        </div>

        <div className="px-4 mt-3 flex items-center justify-between">
          <h1 className="font-bold text-[18px]" style={{ color: T.text }}>Top Earners</h1>
          <span className="text-[11px]" style={{ color: T.muted }}>Weekly resets</span>
        </div>

        {/* FILTER - MATCHED, no more #00FF88 */}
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

        {/* EARN BANNER - MATCHED WITH FEED CARD */}
        <div className="mx-4 mt-4 rounded-[16px] p-4 flex justify-between items-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
          <div>
            <p className="text-[13px] font-bold" style={{ color: T.text }}>Earn ₦500 per 1000 views</p>
            <p className="text-[11px]" style={{ color: T.muted }}>Keep posting to earn more</p>
          </div>
          <span className="text-[20px]">💰</span>
        </div>

        {/* TOP 3 PODIUM - DP NOW MATCHES FEED */}
        <div className="px-4 mt-4 flex gap-2 items-end">
          {top3.map((e) => (
            <div
              key={e.rank}
              className="flex-1 rounded-[18px] p-3 text-center"
              style={{ background: T.card, border: `1px solid ${e.rank === 1 ? T.accent : T.border}`, paddingTop: e.rank === 1 ? 20 : 12 }}
            >
              {/* DP - KA, MA, AL - same colors as Feed */}
              <div className="w-[48px] h-[48px] rounded-full mx-auto flex items-center justify-center text-[14px] font-black" style={{ background: getAvatarColor(e.name), color: "#fff" }}>
                {getInitials(e.name)}
              </div>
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

        {/* RANKINGS LIST */}
        <div className="mx-4 mt-4 rounded-[18px] p-4" style={{ background: T.card, border: `1px solid ${T.border}` }}>
          <h3 className="font-bold text-[16px] mb-3" style={{ color: T.text }}>Rankings</h3>
          <div className="space-y-3">
            {rest.map((e) => (
              <div key={e.rank} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}>
                    {e.rank}
                  </span>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: getAvatarColor(e.name), color: "#fff" }}>
                    {getInitials(e.name)}
                  </div>
                  <div>
                    <p className="text-[13px] font-bold" style={{ color: T.text }}>{e.name} {e.icon}</p>
                    <p className="text-[11px]" style={{ color: T.muted }}>{e.views} • {e.coins}</p>
                  </div>
                </div>
                <span className="font-bold text-[13px]" style={{ color: T.accent }}>{e.amount}</span>
              </div>
            ))}

            {/* YOU ROW - MATCHED */}
            <div className="flex items-center justify-between rounded-[14px] p-3" style={{ background: "rgba(127,179,176,0.15)", border: `1px solid ${T.accent}` }}>
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: T.accent, color: "#121212" }}>You</span>
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: getAvatarColor(displayUser), color: "#fff" }}>
                  {getInitials(displayUser)}
                </div>
                <div>
                  <p className="text-[13px] font-bold" style={{ color: T.text }}>You ({displayUser})</p>
                  <p className="text-[11px]" style={{ color: T.muted }}>1,500 Coins</p>
                </div>
              </div>
              <span className="font-bold text-[13px]" style={{ color: T.accent }}>12%</span>
            </div>
          </div>
        </div>

        {/* BOTTOM NAV - MATCHED WITH FEED */}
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






// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft } from "lucide-react";
// const API = "http://127.0.0.1:8000";
// export default function LeaderboardPage() {
//   const navigate = useNavigate();
//   const [filter, setFilter] = useState("daily");
//   const [earners, setEarners] = useState([
//     { rank: 1, name: "maikobee", views: "45k views", amount: "85%", icon: "🔥" },
//     { rank: 2, name: "kaleel_dev", views: "38k views", amount: "72%", icon: "🔥" },
//     { rank: 3, name: "alexander", views: "32k views", amount: "65%", icon: "🔥" },
//     { rank: 4, name: "sarah_vibe", views: "28k views", amount: "54%", icon: "" },
//     { rank: 5, name: "daniel", views: "21k views", amount: "41%", icon: "" },
//   ]);
//   return (
//     <div className="min-h-screen bg-[#121212] text-white flex justify-center">
//       <div className="w-full max-w-[430px] bg-[#121212] min-h-screen pb-[90px] relative">
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={()=>navigate("/wallet")} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><ArrowLeft size={16}/></button>
//           <h1 className="font-bold text-[16px]">Top Earners Today</h1>
//           <div className="flex gap-1"><span className="text-[18px] font-black text-cyan-400">VH</span><span className="text-[18px] font-black text-fuchsia-500">VH</span></div>
//         </div>
//         <div className="px-4 flex gap-2 mt-2">
//           <button onClick={()=>setFilter("daily")} className={`px-5 py-2 rounded-full text-[12px] font-bold ${filter==="daily" ? "bg-[#FF00FF] text-white" : "bg-white/10 text-white/60"}`}>Daily</button>
//           <button onClick={()=>setFilter("weekly")} className={`px-5 py-2 rounded-full text-[12px] font-bold ${filter==="weekly" ? "bg-[#FF00FF] text-white" : "bg-white/10 text-white/60"}`}>Weekly</button>
//           <button onClick={()=>setFilter("monthly")} className={`px-5 py-2 rounded-full text-[12px] font-bold ${filter==="monthly" ? "bg-[#FF00FF] text-white" : "bg-white/10 text-white/60"}`}>Monthly</button>
//         </div>
//         <div className="mx-4 mt-4 rounded-[16px] bg-gradient-to-r from-[#00FF88]/20 to-cyan-400/20 border border-[#00FF88]/30 p-4 flex justify-between items-center">
//           <div><p className="text-[13px] font-bold">Earn ₦500 per 1000 views</p><p className="text-[11px] text-white/60">Keep posting to earn more</p></div><span className="text-[20px]">💰</span>
//         </div>
//         <div className="p-4 space-y-3 mt-2">
//           {earners.map((e, idx) => (
//             <div key={idx} className="flex items-center justify-between bg-[#1A1A1A] rounded-[14px] p-3 border border-white/5">
//               <div className="flex items-center gap-3">
//                 <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black ${e.rank===1 ? "bg-yellow-400 text-black" : e.rank===2 ? "bg-gray-300 text-black" : e.rank===3 ? "bg-orange-400 text-black" : "bg-white/10 text-white/60"}`}>{e.rank}</span>
//                 <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-fuchsia-500"></div>
//                 <div><p className="text-[13px] font-bold">{e.name} {e.icon}</p><p className="text-[11px] text-white/50">{e.views}</p></div>
//               </div>
//               <span className="text-[#00FF88] font-bold text-[13px]">{e.amount}</span>
//             </div>
//           ))}
//         </div>
//         <div className="fixed bottom-0 w-full max-w-[430px] bg-[#1A1A1A]/95 backdrop-blur-xl border-t border-white/10 flex justify-around items-center py-2.5 px-6 rounded-t-[24px]">
//           <button onClick={()=>navigate("/")} className="flex flex-col items-center text-white/40"><Home size={20}/><span className="text-[9px] mt-1">Home</span></button>
//  <button className="flex flex-col items-center text-white/40"><Mail size={20}/><span className="text-[9px] mt-1">Message</span></button>
//           <button className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-fuchsia-500 rounded-full flex items-center justify-center -mt-6 border-4 border-[#121212]"><Plus size={24} className="text-white"/></button>
//           <button onClick={()=>navigate("/wallet")} className="flex flex-col items-center text-white/40"><Briefcase size={20}/><span className="text-[9px] mt-1">Wallet</span></button>
//           <button className="flex flex-col items-center text-white/40"><User size={20}/><span className="text-[9px] mt-1">Profile</span></button>
//         </div>
//       </div>
//     </div>
//   );
// }