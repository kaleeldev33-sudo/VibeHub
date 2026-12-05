import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins } from "lucide-react";

// const API = "http://127.0.0.1:8000";
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";
// --- MATURED TOKENS - SAME AS VIDEO FEED + PROFILE ---
const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  accent: "#7FB3B0",
  green: "#4ADE80",
  red: "#E5484D",
};

// --- COIN RULE - LOCKED FOR V1 ---
const COINS_PER_DOLLAR = 1000; // 1,000 Coins = $1
const PAYOUT_LIMIT = 10000; // 10,000 Coins = $10 to unlock cashout

const TASK_ICONS = {
  watch_5: Play,
  like_10: Heart,
  invite_friend: UserPlus,
  daily_checkin: CalendarCheck,
};

export default function WalletPage({ setPage }) {
  const navigate = useNavigate();
  const [balance, setBalance] = useState({ naira: 0, coins: 0 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const [tasks, setTasks] = useState([
    { id: 1, key: "watch_5", title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 0 },
    { id: 2, key: "like_10", title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 0 },
    { id: 3, key: "invite_friend", title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0, locked: true },
    { id: 4, key: "daily_checkin", title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
  ]);

  const token = localStorage.getItem("token");
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  // --- V1: ONE CALL, NO LOOP, NO BLACK SCREEN ---
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!token) { setLoading(false); return; }
      try {
        const res = await axios.get(`${API}/wallet/all`, { headers });
        if (cancelled) return;
        setBalance({
          naira: res.data.naira || 0,
          coins: res.data.coins || 0,
        });
        const formatted = (res.data.history || []).map((t) => ({
          id: t.id,
          text: t.description || t.type,
          time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
          amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
          color: t.amount >= 0 ? "green" : "cyan",
        }));
        setHistory(formatted);
        // --- CONNECTED: Load real task progress from backend ---
        try {
          const taskRes = await axios.get(`${API}/wallet/tasks`, { headers });
          if (!cancelled && taskRes.data && taskRes.data.length > 0) {
            // Merge backend progress/done with frontend icons, keep style
            setTasks(prev => prev.map(p => {
              const b = taskRes.data.find(x => x.key === p.key);
              return b ? { ...p, ...b, icon: p.icon } : p;
            }));
          }
        } catch (e) {
          console.log("tasks load failed, keep fallback", e.response?.data || e.message);
        }
      } catch (e) {
        console.log("wallet load failed", e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- COIN MATH ---
  const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
  const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
  const isUnlocked = balance.coins >= PAYOUT_LIMIT;

  const handleClaim = async (task) => {
    if (task.done) { setMsg("You don claim am already"); return; }
    if (task.locked) { setMsg("Invite Friend need invite tracking - coming in V2"); return; }
    setMsg("Claiming...");
    try {
      const res = await axios.post(`${API}/wallet/claim/${task.key}`, {}, { headers });
      // Only update balance AFTER backend confirms task really done
      setBalance(prev => ({ ...prev, coins: res.data.coins ?? prev.coins, naira: res.data.naira ?? prev.naira }));
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
      setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
      setMsg(res.data.message || `Claimed ${task.reward} coins for ${task.title}`);
    } catch (e) {
      console.log("Claim failed", e.response?.data || e.message);
      setMsg(e.response?.data?.detail || "Claim failed - you never complete task yet");
    }
  };

  const go = (page) => {
    if (setPage) setPage(page);
    else navigate(page === "dashboard" ? "/" : `/${page}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white" style={{ background: T.bg }}>
        <p style={{ color: T.muted }}>Loading wallet...</p>
      </div>
    );
  }
  return (
    <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        
        {/* HEADER */}
        <div className="p-4 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
          <h1 className="font-bold text-[16px]" style={{ color: T.text }}>VibeHub Wallet</h1>
          <div className="flex items-center gap-1">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
          </div>
        </div>

        {msg && <p className="px-4 text-[12px]" style={{ color: T.accent }}>{msg}</p>}

        {/* COIN BALANCE */}
        <div className="px-4 mt-2">
          <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}`}}>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
              <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
            </div>
            <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>${usdValue} USD value • {percent}% to Payout</p>

            <div className="mt-4">
              <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
                <span>{percent}% to Payout Limit</span>
                <span>{balance.coins.toLocaleString()} / {PAYOUT_LIMIT.toLocaleString()} Coins</span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
              </div>
              <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
                <Lock size={11} /> {isUnlocked ? "Payout unlocked! V2 cashout coming." : `Reach ${PAYOUT_LIMIT.toLocaleString()} Coins to unlock cashout`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <button className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
              <button disabled className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted, opacity: 0.6 }}>
                Cashout • Locked (V2)
              </button>
            </div>
          </div>

          {/* NAIRA WALLET */}
          <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
            <div>
              <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
              <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
            </div>
            <button className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}`}}>Buy Coins</button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
          <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom:`2px solid ${T.accent}` }}>My Wallet</button>
          <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
        </div>

        {/* EARN TASKS */}
        <div className="p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
            <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
          </div>
          <div className="space-y-2.5">
            {tasks.map(t => {
              const Icon = t.icon || TASK_ICONS[t.key] || Play;
              return (
                <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border} `}}>
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
                    <div className="flex-1">
                      <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
                      <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins</p>
                      <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
                        <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleClaim(t)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : T.accent, color: t.done ? T.muted : "#121212" }}>
                    {t.done ? "Claimed" : t.locked ? "Soon" : "Claim"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* HISTORY */}
        <div className="p-4 pt-0">
          <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
          {history.length === 0 ? (
            <p className="text-[13px]" style={{ color: T.muted }}>No transactions yet. Complete a task to earn coins.</p>
          ) : (
            <div className="space-y-3">
              {history.map(h => (
                <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
                    <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
                  </div>
                  <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BOTTOM NAV */}
        <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}`}}>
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
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// // --- MATURED TOKENS - SAME AS VIDEO FEED + PROFILE ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
//   green: "#4ADE80",
//   red: "#E5484D",
// };

// // --- COIN RULE - LOCKED FOR V1 ---
// const COINS_PER_DOLLAR = 1000; // 1,000 Coins = $1
// const PAYOUT_LIMIT = 10000; // 10,000 Coins = $10 to unlock cashout

// export default function WalletPage({ setPage }) {
//   const navigate = useNavigate();
//   const [balance, setBalance] = useState({ naira: 0, coins: 0 });
//   const [history, setHistory] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [msg, setMsg] = useState("");

//   const [tasks, setTasks] = useState([
//     { id: 1, title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 60 },
//     { id: 2, title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 30 },
//     { id: 3, title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0 },
//     { id: 4, title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
//   ]);

//   const token = localStorage.getItem("token");
//   const headers = token ? { Authorization: `Bearer ${token}`} : {};

//   // --- V1: ONE CALL, NO LOOP, NO BLACK SCREEN ---
//   useEffect(() => {
//     let cancelled = false;
//     const load = async () => {
//       if (!token) { setLoading(false); return; }
//       try {
//         const res = await axios.get(`${API}/wallet/all`, { headers });
//         if (cancelled) return;
//         setBalance({
//           naira: res.data.naira || 0,
//           coins: res.data.coins || 0,
//         });
//         const formatted = (res.data.history || []).map((t) => ({
//           id: t.id,
//           text: t.description || t.type,
//           time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
//           amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
//           color: t.amount >= 0 ? "green" : "cyan",
//         }));
//         setHistory(formatted);
//       } catch (e) {
//         console.log("wallet load failed", e.message);
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     };
//     load();
//     return () => { cancelled = true; };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   // --- COIN MATH ---
//   const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
//   const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
//   const isUnlocked = balance.coins >= PAYOUT_LIMIT;

//   const handleClaim = async (task) => {
//     if (task.done) return;
//     // Optimistic UI first, then save to backend
//     setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
//     try {
//       // For V1 we use buy-coins as claim placeholder - replace with /claim in V2 if you add it
//       // For now just update local + show msg, don't fake backend
//       setBalance(prev => ({ ...prev, coins: prev.coins + task.reward }));
//       setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
//       setMsg(`Claimed ${task.reward} coins for ${task.title}`);
//     } catch {
//       setMsg("Claim failed, try again");
//     }
//   };

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

//   if (loading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center text-white" style={{ background: T.bg }}>
//         <p style={{ color: T.muted }}>Loading wallet...</p>
//       </div>
//     );
//   }
//  return (
//     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        
//         {/* HEADER */}
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
//           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>VibeHub Wallet</h1>
//           <div className="flex items-center gap-1">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//           </div>
//         </div>

//         {msg && <p className="px-4 text-[12px]" style={{ color: T.accent }}>{msg}</p>}

//         {/* COIN BALANCE */}
//         <div className="px-4 mt-2">
//           <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}`}}>
//             <div className="flex items-center gap-2">
//               <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
//               <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
//             </div>
//             <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>${usdValue} USD value • {percent}% to Payout</p>

//             <div className="mt-4">
//               <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
//                 <span>{percent}% to Payout Limit</span>
//                 <span>{balance.coins.toLocaleString()} / {PAYOUT_LIMIT.toLocaleString()} Coins</span>
//               </div>
//               <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
//                 <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
//               </div>
//               <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
//                 <Lock size={11} /> {isUnlocked ? "Payout unlocked! V2 cashout coming." : `Reach ${PAYOUT_LIMIT.toLocaleString()} Coins to unlock cashout`}
//               </p>
//             </div>

//             <div className="grid grid-cols-2 gap-3 mt-4">
//               <button className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
//               <button disabled className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted, opacity: 0.6 }}>
//                 Cashout • Locked (V2)
//               </button>
//             </div>
//           </div>

//           {/* NAIRA WALLET */}
//           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
//             <div>
//               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
//               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
//             </div>
//             <button className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}`}}>Buy Coins</button>
//           </div>
//         </div>

//         {/* TABS */}
//         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
//           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom:`2px solid ${T.accent}` }}>My Wallet</button>
//  <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
//         </div>

//         {/* EARN TASKS */}
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-3">
//             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
//             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
//           </div>
//           <div className="space-y-2.5">
//             {tasks.map(t => {
//               const Icon = t.icon;
//               return (
//                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border} `}}>
//                   <div className="flex items-center gap-3 flex-1">
//                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
//                     <div className="flex-1">
//                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
//                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins</p>
//                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
//                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
//                       </div>
//                     </div>
//                   </div>
//                   <button onClick={() => handleClaim(t)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : T.accent, color: t.done ? T.muted : "#121212" }}>
//                     {t.done ? "Claimed" : "Claim"}
//                   </button>
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* HISTORY */}
//         <div className="p-4 pt-0">
//           <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
//           {history.length === 0 ? (
//             <p className="text-[13px]" style={{ color: T.muted }}>No transactions yet. Complete a task to earn coins.</p>
//           ) : (
//             <div className="space-y-3">
//               {history.map(h => (
//                 <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <div className="flex items-center gap-3.5">
//                     <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
//                     <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
//                   </div>
//                   <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>

//         {/* BOTTOM NAV */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}`}}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//  <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// }


















// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// // --- MATURED TOKENS - SAME AS VIDEO FEED + PROFILE ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
//   green: "#4ADE80",
//   red: "#E5484D",
// };

// // --- COIN RULE - UPDATED TO YOUR REAL PLAN ---
// // 1 Naira = 1 Coin, Cashout = ₦5000
// const PAYOUT_LIMIT = 5000; // ₦5000 to unlock cashout - you decided

// export default function WalletPage({ setPage }) {
//   const navigate = useNavigate();
//   const [balance, setBalance] = useState({ naira: 0, coins: 0 });
//   const [history, setHistory] = useState([]);
//   const [msg, setMsg] = useState("");
//   const [loading, setLoading] = useState(true);

//   const [tasks, setTasks] = useState([
//     { id: 1, title: "Watch 5 Videos", reward: 20, icon: Play, done: false, progress: 60 },
//     { id: 2, title: "Like 10 Videos", reward: 10, icon: Heart, done: false, progress: 30 },
//     { id: 3, title: "Invite Friend", reward: 100, icon: UserPlus, done: false, progress: 0 },
//     { id: 4, title: "Daily Check-In", reward: 5, icon: CalendarCheck, done: false, progress: 100 },
//   ]);

//   const token = localStorage.getItem("token");
//   const headers = token ? { Authorization: `Bearer ${token} `} : {};

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         const [walletRes, histRes] = await Promise.all([
//           axios.get(`${API}/wallet/me`, { headers }),
//           axios.get(`${API}/wallet/history`, { headers }),
//         ]);
//         if (walletRes.data) setBalance({ naira: walletRes.data.naira || 0, coins: walletRes.data.coins || 0 });
//         if (histRes.data) {
//           const formatted = histRes.data.map((t) => ({
//             id: t.id,
//             text: t.description || t.type,
//             time: new Date(t.created_at).toLocaleString(),
//             amount: t.amount >= 0 ? `+₦${t.amount} `:`-₦${Math.abs(t.amount)}`,
//             color: t.amount >= 0 ? "green" : "cyan",
//           }));
//           setHistory(formatted);
//         }
//       } catch {}
//       finally { setLoading(false); }
//     };
//     if (token) fetchData();
//     else setLoading(false);
//   }, [token]);

//   // --- COIN MATH - NOW BASED ON NAIRA, NOT DOLLAR ---
//   const percent = Math.min(100, Math.round((balance.naira / PAYOUT_LIMIT) * 100));
//   const isUnlocked = balance.naira >= PAYOUT_LIMIT;

//   // --- BUY COINS - CONNECTED TO BACKEND ---
//   const handleBuyCoins = async () => {
//     const amountStr = prompt("How many coins do you want to buy? 1 Naira = 1 Coin");
//     const amount = parseInt(amountStr);
//     if (!amount || amount <= 0) return;
//     try {
//       const res = await axios.post(`${API}/wallet/buy-coins?amount=${amount}`, {}, { headers });
//       setBalance(prev => ({ ...prev, coins: res.data.coins, naira: res.data.naira }));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Buy failed");
//     }
//   };

//   // --- CASHOUT - CONNECTED TO BACKEND, MIN ₦5000 ---
//   const handleCashout = async () => {
//     if (balance.naira < 5000) {
//       setMsg("Minimum cashout is ₦5000. Your balance is too low.");
//       return;
//     }
//     const amountStr = prompt(`You have ₦${balance.naira}. How much to cashout to Opay? Min ₦5000`);
//     const amount = parseInt(amountStr);
//     if (!amount || amount < 5000) { setMsg("Minimum cashout is ₦5000"); return; }
//     try {
//       const res = await axios.post(`${API}/wallet/cashout?amount=${amount}`, {}, { headers });
//       setBalance(prev => ({ ...prev, naira: res.data.naira }));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Cashout failed");
//     }
//   };
// // --- CLAIM - SECURE, BACKEND DECIDES REWARD ---
//   const handleClaim = async (task) => {
//     if (task.done) return;
//     try {
//       const res = await axios.post(`${API}/wallet/claim?task=${task.title}`, {}, { headers });
//       setBalance(prev => ({ ...prev, coins: res.data.coins }));
//       setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Claim failed - already claimed today");
//     }
//   };

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

// return (
//     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        
//         {/* HEADER - MATURED */}
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border:`1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
//           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>VibeHub Wallet</h1>
//           <div className="flex items-center gap-1">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//           </div>
//         </div>

//         {msg && <div className="mx-4 mb-2 p-3 rounded-xl text-[13px]" style={{ background: "#2A2A2A", color: T.accent }}>{msg}</div>}
//         {loading && <p className="text-center text-[13px]" style={{ color: T.muted }}>Loading wallet...</p>}

//         {/* COIN BALANCE - MAIN + ₦ + % - YOUR LOGIC */}
//         <div className="px-4 mt-2">
//           <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//             <div className="flex items-center gap-2">
//               <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
//               <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
//             </div>
//             <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>₦{balance.naira.toLocaleString()} Naira • {percent}% to Payout</p>

//             {/* PROGRESS TO PAYOUT LIMIT */}
//             <div className="mt-4">
//               <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
//                 <span>{percent}% to Payout Limit</span>
//                 <span>₦{balance.naira.toLocaleString()} / ₦{PAYOUT_LIMIT.toLocaleString()}</span>
//               </div>
//               <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
//                 <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
//               </div>
//               <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
//                 <Lock size={11} /> {isUnlocked ? "Payout unlocked! You can now cashout." : `Reach ₦${PAYOUT_LIMIT.toLocaleString()} to unlock cashout`}
//               </p>
//             </div>

//             <div className="grid grid-cols-2 gap-3 mt-4">
//               <button onClick={handleBuyCoins} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
//               <button onClick={handleCashout} disabled={!isUnlocked} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: isUnlocked ? T.text : T.muted, opacity: isUnlocked ? 1 : 0.6 }}>
//                 {isUnlocked ? "Cashout" : "Cashout • Locked"}
//               </button>


        
//             </div>
//           </div>
//  {/* NAIRA WALLET - KEPT FROM YOUR CODE */}
//           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
//             <div>
//               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
//               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
//             </div>
//             <button onClick={handleBuyCoins} className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}` }}>Buy Coins</button>
//           </div>
//         </div>

//         {/* TABS */}
//         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
//           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom: `2px solid ${T.accent}` }}>My Wallet</button>
//           <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
//         </div>

//         {/* EARN TASKS - NEW */}
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-3">
//             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
//             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
//           </div>
//           <div className="space-y-2.5">
//             {tasks.map(t => {
//               const Icon = t.icon;
//               return (
//                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <div className="flex items-center gap-3 flex-1">
//                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
//                     <div className="flex-1">
//                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
//                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins</p>
//                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
//                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
//                       </div>
//                     </div>
//                   </div>
//                   <button onClick={() => handleClaim(t)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : T.accent, color: t.done ? T.muted : "#121212" }}>
//                     {t.done ? "Claimed" : "Claim"}
//                   </button>
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* HISTORY - KEPT */}
//         <div className="p-4 pt-0">
//           <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
//           <div className="space-y-3">
//             {history.length === 0 && <p className="text-[13px]" style={{ color: T.muted }}>No transactions yet. Buy coins to start.</p>}
//             {history.map(h => (
//               <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <div className="flex items-center gap-3.5">
//                   <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
//                   <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
//                 </div>
//                 <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* BOTTOM NAV - MATURED */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// }














// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins, ArrowLeftRight } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
//   green: "#4ADE80",
//   red: "#E5484D",
// };

// // 1 Coin = 1 Naira, Unlock Sell at 5000 Coins
// const PAYOUT_LIMIT = 5000;

// export default function WalletPage({ setPage }) {
//   const navigate = useNavigate();
//   const [balance, setBalance] = useState({ naira: 0, coins: 0 });
//   const [history, setHistory] = useState([]);
//   const [msg, setMsg] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [sellAmount, setSellAmount] = useState("");
//   const [selling, setSelling] = useState(false);

//   const [tasks, setTasks] = useState([
//     { id: 1, title: "Watch 5 Videos", reward: 20, icon: Play, done: false, progress: 60 },
//     { id: 2, title: "Like 10 Videos", reward: 10, icon: Heart, done: false, progress: 30 },
//     { id: 3, title: "Invite Friend", reward: 100, icon: UserPlus, done: false, progress: 0 },
//     { id: 4, title: "Daily Check-In", reward: 5, icon: CalendarCheck, done: false, progress: 100 },
//   ]);

//   const token = localStorage.getItem("token");
//   const headers = token ? { Authorization: `Bearer ${token}` } : {};

//   const fetchData = async () => {
//     try {
//       const [walletRes, histRes] = await Promise.all([
//         axios.get(`${API}/wallet/me`, { headers }),
//         axios.get(`${API}/wallet/history`, { headers }),
//       ]);
//       if (walletRes.data) setBalance({ naira: walletRes.data.naira || 0, coins: walletRes.data.coins || 0 });
//       if (histRes.data) {
//         const formatted = histRes.data.map((t) => ({
//           id: t.id,
//           text: t.description || t.type,
//           time: new Date(t.created_at).toLocaleString(),
//           amount: t.amount >= 0 ? `+₦${t.amount}` : `-₦${Math.abs(t.amount)}`,
//           color: t.amount >= 0 ? "green" : "cyan",
//         }));
//         setHistory(formatted);
//       }
//     } catch {} finally { setLoading(false); }
//   };

//   useEffect(() => {
//     if (token) fetchData();
//     else setLoading(false);
//   }, [token]);

//   // --- FIXED LOGIC: Progress is based on COINS, not Naira ---
//   const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
//   const isUnlocked = balance.coins >= PAYOUT_LIMIT;
//   const canCashout = balance.naira >= 5000;

//   const handleBuyCoins = async () => {
//     const amountStr = prompt("How many coins do you want to buy? 1 Naira = 1 Coin");
//     const amount = parseInt(amountStr);
//     if (!amount || amount <= 0) return;
//     try {
//       const res = await axios.post(`${API}/wallet/buy-coins?amount=${amount}`, {}, { headers });
//       setBalance(prev => ({ ...prev, coins: res.data.coins, naira: res.data.naira }));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Buy failed");
//     }
//   };

//   // --- NEW: SELL COINS ---
//   const handleSellCoins = async () => {
//     const amount = parseInt(sellAmount);
//     if (!amount || amount < 5000) {
//       setMsg("Minimum sell is 5000 coins (1 Coin = ₦1)");
//       return;
//     }
//     if (amount > balance.coins) {
//       setMsg("You don't have enough coins");
//       return;
//     }
//     if (!window.confirm(`Sell ${amount} coins for ₦${amount}?`)) return;
//     setSelling(true);
//     try {
//       const res = await axios.post(`${API}/wallet/sell-coins?amount=${amount}`, {}, { headers });
//       setBalance({ coins: res.data.coins, naira: res.data.naira });
//       setMsg(res.data.message);
//       setSellAmount("");
//       fetchData(); // refresh history
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Sell failed");
//     } finally { setSelling(false); }
//   };
//  const handleCashout = async () => {
//     if (balance.naira < 5000) {
//       setMsg("Minimum cashout is ₦5000. Sell your coins first.");
//       return;
//     }
//     const amountStr = prompt(`You have ₦${balance.naira}. How much to cashout to Opay? Min ₦5000`);
//     const amount = parseInt(amountStr);
//     if (!amount || amount < 5000) { setMsg("Minimum cashout is ₦5000"); return; }
//     try {
//       const res = await axios.post(`${API}/wallet/cashout?amount=${amount}`, {}, { headers });
//       setBalance(prev => ({ ...prev, naira: res.data.naira }));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Cashout failed");
//     }
//   };

//   const handleClaim = async (task) => {
//     if (task.done) return;
//     try {
//       const res = await axios.post(`${API}/wallet/claim?task=${task.title}`, {}, { headers });
//       setBalance(prev => ({ ...prev, coins: res.data.coins }));
//       setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
//       setMsg(res.data.message);
//     } catch (e) {
//       setMsg(e.response?.data?.detail || "Claim failed - already claimed today");
//     }
//   };

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

//   return (
//     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
//           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>VibeHub Wallet</h1>
//           <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//         </div>

//         {msg && <div className="mx-4 mb-2 p-3 rounded-xl text-[13px]" style={{ background: "#2A2A2A", color: T.accent }}>{msg}</div>}
//         {loading && <p className="text-center text-[13px]" style={{ color: T.muted }}>Loading wallet...</p>}

//         <div className="px-4 mt-2">
//           <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//             <div className="flex items-center gap-2">
//               <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
//               <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
//             </div>
//             <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>₦{balance.naira.toLocaleString()} Naira • {percent}% to Payout</p>

//             <div className="mt-4">
//               <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
//                 <span>{percent}% to Payout Limit</span>
//                 <span>{balance.coins.toLocaleString()} / {PAYOUT_LIMIT.toLocaleString()} Coins</span>
//               </div>
//               <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
//                 <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
//               </div>
//               <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
//                 <Lock size={11} /> {isUnlocked ? "Sell unlocked! You can now sell coins for Naira." : `Reach ${PAYOUT_LIMIT.toLocaleString()} Coins to unlock Sell`}
//               </p>
//             </div>
//  {/* TOP UP + CASHOUT */}
//             <div className="grid grid-cols-2 gap-3 mt-4">
//               <button onClick={handleBuyCoins} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
//               <button onClick={handleCashout} disabled={!canCashout} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: canCashout ? T.text : T.muted, opacity: canCashout ? 1 : 0.6 }}>
//                 {canCashout ? "Cashout" : "Cashout • Locked"}
//               </button>
//             </div>
//           </div>

//           {/* --- SELL COINS CARD - NEW, CONNECTED --- */}
//           {isUnlocked ? (
//             <div className="rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               <div className="flex items-center gap-2">
//                 <ArrowLeftRight size={16} style={{ color: T.accent }} />
//                 <p className="text-[13px] font-bold" style={{ color: T.text }}>Sell Coins • 1 Coin = ₦1</p>
//               </div>
//               <p className="text-[11px] mt-1" style={{ color: T.muted }}>You have {balance.coins.toLocaleString()} coins. Minimum sell is 5000 coins.</p>
//               <div className="flex gap-2 mt-3">
//                 <input
//                   type="number"
//                   value={sellAmount}
//                   onChange={(e) => setSellAmount(e.target.value)}
//                   placeholder="e.g 5000"
//                   min="5000"
//                   max={balance.coins}
//                   className="flex-1 rounded-full px-4 py-2.5 text-[13px] outline-none"
//                   style={{ background: "#121212", border: `1px solid ${T.border}`, color: T.text }}
//                 />
//                 <button onClick={() => setSellAmount(balance.coins.toString())} className="px-3 py-2.5 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent }}>MAX</button>
//               </div>
//               <button onClick={handleSellCoins} disabled={selling} className="w-full rounded-full py-2.5 text-[13px] font-bold mt-2" style={{ background: T.accent, color: "#121212", opacity: selling ? 0.6 : 1 }}>
//                 {selling ? "Selling..." : `Sell Coins for ₦${(parseInt(sellAmount) || 0).toLocaleString()}`}
//               </button>
//             </div>
//           ) : (
//             <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3 opacity-60" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               <div>
//                 <p className="text-[11px]" style={{ color: T.muted }}>Sell Coins • Locked</p>
//                 <p className="text-[13px] font-bold" style={{ color: T.text }}>Need {PAYOUT_LIMIT.toLocaleString()} Coins to Sell</p>
//               </div>
//               <Lock size={16} style={{ color: T.muted }} />
//             </div>
//           )}

//           {/* NAIRA WALLET */}
//           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border:   `1px solid ${T.border}` }}>
//             <div>
//               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
//               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
//             </div>
//             <button onClick={handleBuyCoins} className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}` }}>Buy Coins</button>
//           </div>
//         </div>

//         {/* TABS */}
//         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
//           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom: `2px solid ${T.accent}` }}>My Wallet</button>
//           <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
//         </div>
// {/* EARN TASKS */}
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-3">
//             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
//             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
//           </div>
//           <div className="space-y-2.5">
//             {tasks.map(t => {
//               const Icon = t.icon;
//               return (
//                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                   <div className="flex items-center gap-3 flex-1">
//                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
//                     <div className="flex-1">
//                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
//                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins</p>
//                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
//                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
//                       </div>
//                     </div>
//                   </div>
//                   <button onClick={() => handleClaim(t)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : T.accent, color: t.done ? T.muted : "#121212" }}>
//                     {t.done ? "Claimed" : "Claim"}
//                   </button>
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* HISTORY */}
//         <div className="p-4 pt-0">
//           <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
//           <div className="space-y-3">
//             {history.length === 0 && <p className="text-[13px]" style={{ color: T.muted }}>No transactions yet. Buy coins to start.</p>}
//             {history.map(h => (
//               <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <div className="flex items-center gap-3.5">
//                   <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
//                   <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
//                 </div>
//                 <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* BOTTOM NAV */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//  <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// // }
// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// // --- MATURED TOKENS - SAME AS VIDEO FEED + PROFILE ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   accent: "#7FB3B0",
//   green: "#4ADE80",
//   red: "#E5484D",
// };

// // --- COIN RULE - LOCKED ---
// const COINS_PER_DOLLAR = 1000; // 1,000 Coins = $1
// const PAYOUT_LIMIT = 10000; // 10,000 Coins = $10 to unlock cashout

// export default function WalletPage({ setPage }) {
//   const navigate = useNavigate();
//   const [balance, setBalance] = useState({ naira: 15200, coins: 1500 });
//   const [history, setHistory] = useState([
//     { id: 1, text: "Gift received from maikobee", time: "Today • 14:32", amount: "+₦350", color: "green" },
//     { id: 2, text: "Boost purchase", time: "Today • 11:09", amount: "-500 coins", color: "cyan" },
//     { id: 3, text: "View earnings", time: "Yesterday • 20:45", amount: "+₦1200", color: "green" },
//   ]);

//   const [tasks, setTasks] = useState([
//     { id: 1, title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 60 },
//     { id: 2, title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 30 },
//     { id: 3, title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0 },
//     { id: 4, title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
//   ]);

//   const token = localStorage.getItem("token");

//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         const res = await axios.get(`${API}/wallet/me`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
//         if (res.data) setBalance({ naira: res.data.naira || 15200, coins: res.data.coins || 1500 });
//       } catch {}
//     };
//     if (token) fetchData();
//   }, [token]);

//   // --- COIN MATH ---
//   const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
//   const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
//   const isUnlocked = balance.coins >= PAYOUT_LIMIT;

//   const handleClaim = (task) => {
//     if (task.done) return;
//     setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
//     setBalance(prev => ({ ...prev, coins: prev.coins + task.reward }));
//     setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
//     // Optional: save to backend later - same pattern as your app
//     // axios.post(${API}/wallet/claim, { task: task.title }, { headers: { Authorization: Bearer ${token} } })
//   };

//   const go = (page) => {
//     if (setPage) setPage(page);
//     else navigate(page === "dashboard" ? "/" : `/${page}`);
//   };

//   return (
//     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
        
//         {/* HEADER - MATURED */}
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
//           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>VibeHub Wallet</h1>
//           <div className="flex items-center gap-1">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//           </div>
//         </div>
// {/* COIN BALANCE - MAIN + $ + % - YOUR LOGIC */}
//         <div className="px-4 mt-2">
//           <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//             <div className="flex items-center gap-2">
//               <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
//               <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
//             </div>
//             <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>${usdValue} USD value • {percent}% to Payout</p>

//             {/* PROGRESS TO PAYOUT LIMIT */}
//             <div className="mt-4">
//               <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
//                 <span>{percent}% to Payout Limit</span>
//                 <span>{balance.coins.toLocaleString()} / {PAYOUT_LIMIT.toLocaleString()} Coins</span>
//               </div>
//               <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
//                 <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
//               </div>
//               <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
//                 <Lock size={11} /> {isUnlocked ? "Payout unlocked! You can now cashout." : `Reach ${PAYOUT_LIMIT.toLocaleString()} Coins to unlock cashout`}
//               </p>
//             </div>

//             <div className="grid grid-cols-2 gap-3 mt-4">
//               <button className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
//               <button disabled={!isUnlocked} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: isUnlocked ? T.text : T.muted, opacity: isUnlocked ? 1 : 0.6 }}>
//                 {isUnlocked ? "Cashout" : "Cashout • Locked"}
//               </button>
//             </div>
//           </div>

//           {/* NAIRA WALLET - KEPT FROM YOUR CODE */}
//           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
//             <div>
//               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
//               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
//             </div>
//             <button className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border} `}}>Buy Coins</button>
//           </div>
//         </div>

//         {/* TABS */}
//         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
//           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom: `2px solid ${T.accent}` }}>My Wallet</button>
//           <button onClick={() => go("leaderboard")}  className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
//         </div>

//         {/* EARN TASKS - NEW */}
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-3">
//             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
//             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
//           </div>
//           <div className="space-y-2.5">
//             {tasks.map(t => {
//               const Icon = t.icon;
//               return (
//                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
// <div className="flex items-center gap-3 flex-1">
//                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
//                     <div className="flex-1">
//                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
//                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins</p>
//                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
//                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
//                       </div>
//                     </div>
//                   </div>
//                   <button onClick={() => handleClaim(t)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : T.accent, color: t.done ? T.muted : "#121212" }}>
//                     {t.done ? "Claimed" : "Claim"}
//                   </button>
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* HISTORY - KEPT */}
//         <div className="p-4 pt-0">
//           <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
//           <div className="space-y-3">
//             {history.map(h => (
//               <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <div className="flex items-center gap-3.5">
//                   <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
//                   <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
//                 </div>
//                 <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* BOTTOM NAV - MATURED */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")}  className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>

//       </div>
//     </div>
//   );
// }




// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search } from "lucide-react";
// const API = "http://127.0.0.1:8000";
// export default function WalletPage() {
//   const navigate = useNavigate();
//   const [tab, setTab] = useState("wallet");
//   const [balance, setBalance] = useState({ naira: 15200, coins: 1500 });
//   const [history, setHistory] = useState([
//     { id: 1, text: "Gift received from maikobee", time: "Today • 14:32", amount: "+₦350", color: "green" },
//     { id: 2, text: "Boost purchase", time: "Today • 11:09", amount: "-500 coins", color: "cyan" },
//     { id: 3, text: "View earnings", time: "Yesterday • 20:45", amount: "+₦1200", color: "green" },
//   ]);
//   const token = localStorage.getItem("token");
//   useEffect(() => {
//     const fetchData = async () => {
//       try {
//         const res = await axios.get(`${API}/wallet/me`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
//         if(res.data) setBalance({ naira: res.data.naira || 15200, coins: res.data.coins || 1500 });
//       } catch {}
//     };
//     if(token) fetchData();
//   }, []);
//   return (
//     <div className="min-h-screen bg-[#121212] text-white flex justify-center">
//       <div className="w-full max-w-[430px] bg-[#121212] min-h-screen pb-[90px] relative">
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={()=>navigate("/")} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><ArrowLeft size={16}/></button>
//           <h1 className="font-bold text-[16px]">VibeHub Wallet</h1>
//           <div className="flex gap-1"><span className="text-[18px] font-black text-cyan-400" style={{textShadow:"0 0 10px #00FFFF"}}>VH</span><span className="text-[18px] font-black text-fuchsia-500" style={{textShadow:"0 0 10px #FF00FF"}}>VH</span></div>
//         </div>
//         <div className="px-4 grid grid-cols-2 gap-3 mt-3">
//           <div className="rounded-[20px] bg-[#1A1A1A] border border-[#00FF88]/60 p-4 flex flex-col items-center" style={{boxShadow:"0 0 20px rgba(0,255,136,0.15)"}}>
//             <div className="w-10 h-10 rounded-xl border border-[#00FF88]/50 flex items-center justify-center mb-2 bg-[#00FF88]/10 text-[#00FF88] font-bold">₦</div>
//             <span className="text-[11px] text-white/50">Naira Wallet</span>
//             <span className="text-[28px] font-black text-[#00FF88]">₦{balance.naira.toLocaleString()}</span>
//             <span className="text-[11px] text-white/40 mb-4">Available</span>
//             <button className="w-full border border-[#00FF88] text-[#00FF88] rounded-full py-2.5 text-[13px] font-bold">Cashout</button>
//           </div>
//           <div className="rounded-[20px] bg-[#1A1A1A] border border-cyan-400/60 p-4 flex flex-col items-center" style={{boxShadow:"0 0 20px rgba(0,200,255,0.15)"}}>
//             <div className="w-10 h-10 rounded-full border border-cyan-400/50 flex items-center justify-center mb-2 bg-cyan-400/10 text-cyan-400 font-bold">S</div>
//             <span className="text-[11px] text-white/50">Coins Wallet</span>
//             <span className="text-[22px] font-black text-cyan-400">{balance.coins.toLocaleString()} coins</span>
//             <span className="text-[11px] text-white/40 mb-4">≈ ₦{balance.coins.toLocaleString()}</span>
//             <button className="w-full border border-[#FF00FF] text-[#FF00FF] rounded-full py-2.5 text-[13px] font-bold">Buy Coins</button>
//           </div>
//         </div>
//         <div className="flex mt-7 border-b border-white/10">
//           <button className="flex-1 py-3.5 font-bold text-[14px] text-[#FF00FF] border-b-2 border-[#FF00FF]">My Wallet</button>
//           <button onClick={()=>navigate("/leaderboard")} className="flex-1 py-3.5 font-bold text-[14px] text-white/40">Leaderboard</button>
//  </div>


 
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-5"><h2 className="font-bold text-[16px]">Transaction History</h2><button className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/40"><Search size={16}/></button></div>
//           <div className="space-y-3">
//             {history.map(h=>(
//               <div key={h.id} className="flex items-center justify-between bg-[#1A1A1A] rounded-[14px] p-3.5 border border-white/[0.05]">
//                 <div className="flex items-center gap-3.5">
//                   <div className={`w-11 h-11 rounded-full border flex items-center justify-center ${h.color==="green" ? "border-[#00FF88]/50 text-[#00FF88] bg-[#00FF88]/10" : "border-cyan-400/50 text-cyan-400 bg-cyan-400/10"}`}>{h.color==="green" ? "+" : "−"}</div>
//                   <div><p className="text-[13px] font-bold">{h.text}</p><p className="text-[11px] text-white/40">{h.time}</p></div>
//                 </div>
//                 <span className={`font-bold text-[13px] ${h.color==="green" ? "text-[#00FF88]" : "text-cyan-400"}`}>{h.amount}</span>
//               </div>
//             ))}
//           </div>
//         </div>


//         <div className="fixed bottom-0 w-full max-w-[430px] bg-[#1A1A1A]/95 backdrop-blur-xl border-t border-white/10 flex justify-around items-center py-2.5 px-6 rounded-t-[24px]">
//           <button onClick={()=>setPage("dashboard")} className="flex flex-col items-center text-white/40"><Home size={20}/><span className="text-[9px] mt-1">Home</span></button>
//           <button className="flex flex-col items-center text-white/40"><Mail size={20}/><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-13 h-13 bg-gradient-to-br from-cyan-400 to-fuchsia-500 rounded-full flex items-center justify-center -mt-7 border-4 border-[#121212]"><Plus size={26} className="text-white"/></button>
//           <button onClick={() => setPage && setPage("wallet")} className="flex flex-col items-center text-[#FF00FF]"><Briefcase size={20}/><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage && setPage("profile")}  className="flex flex-col items-center text-white/40"><User size={20}/><span className="text-[9px] mt-1">Profile</span></button>
//         </div>
//       </div>
//     </div>
//   );
// }