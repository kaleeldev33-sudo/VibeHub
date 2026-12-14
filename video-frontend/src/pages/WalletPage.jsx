// // import { useState, useEffect } from "react";
// // import { useNavigate } from "react-router-dom";
// // import axios from "axios";
// // import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins } from "lucide-react";

// // const API = "http://127.0.0.1:8000";
// // const T = {
// //   bg: "#121212",
// //   card: "#1C1C1C",
// //   border: "#2A2A2A",
// //   text: "#FFFFFF",
// //   muted: "#A8A8A8",
// //   accent: "#7FB3B0",
// //   green: "#4ADE80",
// //   red: "#E5484D",
// // };
// // const COINS_PER_DOLLAR = 1000;
// // const PAYOUT_LIMIT = 10000;
// // const TASK_ICONS = { watch_5: Play, like_10: Heart, invite_friend: UserPlus, daily_checkin: CalendarCheck };

// // export default function WalletPage({ setPage }) {
// //   const navigate = useNavigate();
// //   const [balance, setBalance] = useState({ naira: 0, coins: 0 });
// //   const [history, setHistory] = useState([]);
// //   const [loading, setLoading] = useState(true);
// //   const [msg, setMsg] = useState("");
// //   const [claiming, setClaiming] = useState(null);
// //   const [tasks, setTasks] = useState([
// //     { id: 1, key: "watch_5", title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 0, watched: 0, needed: 5 },
// //     { id: 2, key: "like_10", title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 0, watched: 0, needed: 10 },
// //     { id: 3, key: "invite_friend", title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0, locked: true },
// //     { id: 4, key: "daily_checkin", title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
// //   ]);
// //   const token = localStorage.getItem("token");
// //   const headers = token ? { Authorization: `Bearer ${token}` } : {};

// //   const loadTasks = async () => {
// //     try {
// //       const taskRes = await axios.get(`${API}/wallet/tasks`, { headers });
// //       if (taskRes.data && taskRes.data.length > 0) {
// //         setTasks(prev => prev.map(p => {
// //           const b = taskRes.data.find(x => x.key === p.key);
// //           return b ? { ...p, ...b, icon: p.icon, watched: b.watched ?? b.count ?? p.watched ?? 0, needed: b.needed ?? p.needed ?? 5 } : p;
// //         }));
// //       }
// //     } catch(e) { console.log("tasks load failed", e.response?.data || e.message); }
// //   };

// //   useEffect(() => {
// //     let cancelled = false;
// //     const load = async () => {
// //       if (!token) { setLoading(false); return; }
// //       try {
// //         const res = await axios.get(`${API}/wallet/all`, { headers });
// //         if (cancelled) return;
// //         setBalance({ naira: res.data.naira || 0, coins: res.data.coins || 0 });
// //         const formatted = (res.data.history || []).map((t) => ({
// //           id: t.id, text: t.description || t.type,
// //           time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
// //           amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
// //           color: t.amount >= 0 ? "green" : "cyan",
// //         }));
// //         setHistory(formatted);
// //         await loadTasks();
// //       } catch(e) { console.log("wallet load failed", e.message); }
// //       finally { if (!cancelled) setLoading(false); }
// //     };
// //     load();
// //     const interval = setInterval(() => { if (!cancelled) loadTasks(); }, 10000);
// //     return () => { cancelled = true; clearInterval(interval); };
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, []);

// //   const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
// //   const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
// //   const isUnlocked = balance.coins >= PAYOUT_LIMIT;

// //   const handleClaim = async (task) => {
// //     if (task.done) { setMsg("You don claim am already"); return; }
// //     if (task.locked) { setMsg("Invite Friend need invite tracking - coming in V2"); return; }
// //     if (task.key === "watch_5" && (task.watched ?? 0) < 5) {
// //       setMsg(`Watch ${5 - (task.watched ?? 0)} more videos to claim. You watched ${task.watched ?? 0}/5`);
// //       return;
// //     }
// //     if (task.progress < 100) { setMsg(`Complete this task first - ${task.progress}% done`); return; }
// //     setClaiming(task.key);
// //     setMsg("Claiming...");
// //     try {
// //       const res = await axios.post(`${API}/wallet/claim/${task.key}`, {}, { headers });
// //       setBalance(prev => ({ ...prev, coins: res.data.coins ?? prev.coins, naira: res.data.naira ?? prev.naira }));
// //       setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
// //       setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
// //       setMsg(res.data.message || `Claimed ${task.reward} coins for ${task.title}`);
// //     } catch(e) {
// //       console.log("Claim failed", e.response?.data || e.message);
// //       setMsg(e.response?.data?.detail || "Claim failed - you never complete task yet");
// //       await loadTasks();
// //     } finally { setClaiming(null); }
// //   };

// //   const go = (page) => {
// //     if (setPage) setPage(page);
// //     else navigate(page === "dashboard" ? "/" : `/${page}`);
// //   };

// //   if (loading) {
// //     return (
// //       <div className="min-h-screen flex items-center justify-center text-white" style={{ background: T.bg }}>
// //         <p style={{ color: T.muted }}>Loading wallet...</p>
// //       </div>
// //     );
// //   }
// //   return (
// //     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
// //       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
// //         <div className="p-4 flex items-center justify-between">
// //           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
// //           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>Vibe<span style={{ color: T.accent,}}>Hub</span> Wallet</h1>
// //           <div className="flex items-center gap-1">
// //             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
// //           </div>
// //         </div>
// //         {msg && <p className="px-4 text-[12px]" style={{ color: T.accent }}>{msg}</p>}
// //         <div className="px-4 mt-2">
// //           <div className="rounded-[20px] p-4" style={{ background: T.card, border: `1px solid ${T.border}`}}>
// //             <div className="flex items-center gap-2">
// //               <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.18)" }}><Coins size={18} style={{ color: T.accent }} /></div>
// //               <span className="text-[28px] font-black" style={{ color: T.text }}>{balance.coins.toLocaleString()} Coins</span>
// //             </div>
// //             <p className="text-[13px] mt-1 ml-11" style={{ color: T.muted }}>${usdValue} USD value • {percent}% to Payout</p>
// //             <div className="mt-4">
// //               <div className="flex justify-between text-[11px] mb-1.5" style={{ color: T.muted }}>
// //                 <span>{percent}% to Payout Limit</span>
// //                 <span>{balance.coins.toLocaleString()} / {PAYOUT_LIMIT.toLocaleString()} Coins</span>
// //               </div>
// //               <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
// //                 <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: T.accent }} />
// //               </div>
// //               <p className="flex items-center gap-1.5 text-[11px] mt-2" style={{ color: isUnlocked ? T.accent : T.muted }}>
// //                 <Lock size={11} /> {isUnlocked ? "Payout unlocked! V2 cashout coming." : `Reach ${PAYOUT_LIMIT.toLocaleString()} Coins to unlock cashout`}
// //               </p>
// //             </div>
// //             <div className="grid grid-cols-2 gap-3 mt-4">
// //               <button className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
// //               <button disabled className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted, opacity: 0.6 }}>Cashout • Locked (V2)</button>
// //             </div>
// //           </div>
// //           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
// //             <div>
// //               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
// //               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
// //             </div>
// //             <button className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}`}}>Buy Coins</button>
// //           </div>
// //         </div>
// //         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
// //           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom:`2px solid ${T.accent}` }}>My Wallet</button>
// //           <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
// //         </div>
// //         <div className="p-4">
// //           <div className="flex justify-between items-center mb-3">
// //             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
// //             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets</span>
// //           </div>
// //           <div className="space-y-2.5">
// //             {tasks.map(t => {
// //               const Icon = t.icon || TASK_ICONS[t.key] || Play;
// //               const canClaim = !t.done && !t.locked && t.progress >= 100;
// //               const remaining = t.key === "watch_5" ? Math.max(0, 5 - (t.watched || 0)) : t.key === "like_10" ? Math.max(0, 10 - (t.watched || 0)) : 0;
// //               return (
// //                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border} `}}>
// //                   <div className="flex items-center gap-3 flex-1">
// //                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
// //                     <div className="flex-1">
// //                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
// //                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins {t.key === "watch_5" ? `• ${t.watched || 0}/5 watched` : ""}</p>
// //                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
// //                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
// //                       </div>
// //                     </div>
// //                   </div>
// //                   <button onClick={() => handleClaim(t)} disabled={claiming === t.key || (t.done) || (!canClaim && !t.locked)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : canClaim ? T.accent : "#2A2A2A", color: t.done || !canClaim ? T.muted : "#121212", opacity: claiming === t.key ? 0.6 : 1 }}>
// //                     {t.done ? "Claimed" : t.locked ? "Soon" : claiming === t.key ? "Claiming..." : canClaim ? "Claim" : t.key === "watch_5" ? `Watch ${remaining} more` : `${t.progress}%`}
// //                   </button>
// //                 </div>
// //               );
// //             })}
// //           </div>
// //         </div>
// //         <div className="p-4 pt-0">
// //           <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-[16px]" style={{ color: T.text }}>Transaction History</h2><button className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted }}><Search size={16} /></button></div>
// //           {history.length === 0 ? (
// //             <p className="text-[13px]" style={{ color: T.muted }}>No transactions yet. Complete a task to earn coins.</p>
// //           ) : (
// //             <div className="space-y-3">
// //               {history.map(h => (
// //                 <div key={h.id} className="flex items-center justify-between rounded-[14px] p-3.5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
// //                   <div className="flex items-center gap-3.5">
// //                     <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: "rgba(127,179,176,0.12)", color: T.accent }}>{h.color === "green" ? "+" : "−"}</div>
// //                     <div><p className="text-[13px] font-bold" style={{ color: T.text }}>{h.text}</p><p className="text-[11px]" style={{ color: T.muted }}>{h.time}</p></div>
// //                   </div>
// //                   <span className="font-bold text-[13px]" style={{ color: h.color === "green" ? T.green : T.accent }}>{h.amount}</span>
// //                 </div>
// //               ))}
// //             </div>
// //           )}
// //         </div>
// //         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}`}}>
// //           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
// //           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
// //           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
// //           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
// //           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }



// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins, X } from "lucide-react";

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
// const COINS_PER_DOLLAR = 1000;
// const PAYOUT_LIMIT = 10000;
// const TASK_ICONS = { watch_5: Play, like_10: Heart, invite_friend: UserPlus, daily_checkin: CalendarCheck };
// // ADDED: Top Up packages - same as backend
// const PACKAGES = [
//   { id: "p500", naira: 500, coins: 350, tag: "" },
//   { id: "p1000", naira: 1000, coins: 750, tag: "Popular" },
//   { id: "p2500", naira: 2500, coins: 2000, tag: "Best Value" },
//   { id: "p5000", naira: 5000, coins: 4500, tag: "Whale +35%" },
// ];

// export default function WalletPage({ setPage }) {
//   const navigate = useNavigate();
//   const [balance, setBalance] = useState({ naira: 0, coins: 0 });
//   const [history, setHistory] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [msg, setMsg] = useState("");
//   const [claiming, setClaiming] = useState(null);
//   // ADDED: Only new state for Top Up modal
//   const [showTopUp, setShowTopUp] = useState(false);
//   const [topUpLoading, setTopUpLoading] = useState(null);
//   const [tasks, setTasks] = useState([
//     { id: 1, key: "watch_5", title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 0, watched: 0, needed: 5 },
//     { id: 2, key: "like_10", title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 0, watched: 0, needed: 10 },
//     { id: 3, key: "invite_friend", title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0, locked: true },
//     { id: 4, key: "daily_checkin", title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
//   ]);
//   const token = localStorage.getItem("token");
//   const headers = token ? { Authorization: `Bearer ${token}` } : {};

//   const loadTasks = async () => {
//     try {
//       const taskRes = await axios.get(`${API}/wallet/tasks`, { headers });
//       // KEPT your old logic + support backend returning {tasks: [...]} or [...]
//       const list = Array.isArray(taskRes.data) ? taskRes.data : (taskRes.data.tasks || []);
//       if (list.length > 0) {
//         setTasks(prev => prev.map(p => {
//           const b = list.find(x => x.key === p.key);
//           return b ? { ...p, ...b, icon: p.icon, watched: b.watched ?? b.count ?? p.watched ?? 0, needed: b.needed ?? p.needed ?? 5 } : p;
//         }));
//       }
//     } catch(e) { console.log("tasks load failed", e.response?.data || e.message); }
//   };

//   const loadWallet = async () => {
//     try {
//       const res = await axios.get(`${API}/wallet/all`, { headers });
//       setBalance({ naira: res.data.naira || 0, coins: res.data.coins || 0 });
//       const formatted = (res.data.history || []).map((t) => ({
//         id: t.id, text: t.description || t.type,
//         time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
//         amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
//         color: t.amount >= 0 ? "green" : "cyan",
//       }));
//       setHistory(formatted);
//     } catch(e) { console.log("wallet load failed", e.message); }
//   };

//   useEffect(() => {
//     let cancelled = false;
//     const load = async () => {
//       if (!token) { setLoading(false); return; }
//       try {
//         // ADDED: If Paystack return with ?reference=..., verify am once
//         const ref = new URLSearchParams(window.location.search).get("reference");
//         if (ref) {
//           try { await axios.post(`${API}/wallet/topup-coins/verify`, { reference: ref }, { headers }); setMsg("Coins Added!"); window.history.replaceState({}, "", "/wallet"); } catch(e) { console.log("verify failed", e.response?.data); }
//         }
//         const res = await axios.get(`${API}/wallet/all`, { headers });
//         if (cancelled) return;
//         setBalance({ naira: res.data.naira || 0, coins: res.data.coins || 0 });
//         const formatted = (res.data.history || []).map((t) => ({
//           id: t.id, text: t.description || t.type,
//           time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
//           amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
//           color: t.amount >= 0 ? "green" : "cyan",
//         }));
//         setHistory(formatted);
//         await loadTasks();
//       } catch(e) { console.log("wallet load failed", e.message); }
//       finally { if (!cancelled) setLoading(false); }
//     };
//     load();
//     const interval = setInterval(() => { if (!cancelled) loadTasks(); }, 10000);
//     return () => { cancelled = true; clearInterval(interval); };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
//   const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
//   const isUnlocked = balance.coins >= PAYOUT_LIMIT;

//   const handleClaim = async (task) => {
//     if (task.done) { setMsg("You don claim am already"); return; }
//     if (task.locked) { setMsg("Invite Friend need invite tracking - coming in V2"); return; }
//     if (task.key === "watch_5" && (task.watched ?? 0) < 5) {
//       setMsg(`Watch ${5 - (task.watched ?? 0)} more videos to claim. You watched ${task.watched ?? 0}/5`);
//       return;
//     }
//     if (task.progress < 100) { setMsg(`Complete this task first - ${task.progress}% done`); return; }
//     setClaiming(task.key);
//     setMsg("Claiming...");
//     try {
//       const res = await axios.post(`${API}/wallet/claim/${task.key}`, {}, { headers });
//       setBalance(prev => ({ ...prev, coins: res.data.coins ?? prev.coins, naira: res.data.naira ?? prev.naira }));
//       setTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: true, progress: 100 } : t));
//       setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
//       setMsg(res.data.message || `Claimed ${task.reward} coins for ${task.title}`);
//     } catch(e) {
//       console.log("Claim failed", e.response?.data || e.message);
//       setMsg(e.response?.data?.detail || "Claim failed - you never complete task yet");
//       await loadTasks();
//     } finally { setClaiming(null); }
//   };

//   // ADDED: Top Up - only new function, nothing else changed
//   const doTopUp = async (pkg) => {
//     setTopUpLoading(pkg.id);
//     try {
//       const r = await axios.post(`${API}/wallet/topup-coins/init`, { package_id: pkg.id }, { headers });
//       if (r.data.demo) {
//         const v = await axios.post(`${API}/wallet/topup-coins/verify`, { reference: r.data.reference, demo: true }, { headers });
//         if (typeof v.data.coins === "number") setBalance(prev => ({ ...prev, coins: v.data.coins, naira: v.data.naira ?? prev.naira }));
//         setMsg(`+${pkg.coins} Coins Added`);
//         await loadWallet();
//         setShowTopUp(false);
//         return;
//       }
//       window.location.href = r.data.auth_url;
//     } catch(e) { setMsg(e.response?.data?.detail || "Top Up failed"); }
//     finally { setTopUpLoading(null); }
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
//   return (
//     <div className="min-h-screen text-white flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen pb-[90px] relative" style={{ background: T.bg }}>
//         <div className="p-4 flex items-center justify-between">
//           <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
//           <h1 className="font-bold text-[16px]" style={{ color: T.text }}>Vibe<span style={{ color: T.accent,}}>Hub</span> Wallet</h1>
//           <div className="flex items-center gap-1">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//           </div>
//         </div>
//         {msg && <p className="px-4 text-[12px]" style={{ color: T.accent }}>{msg}</p>}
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
//               {/* CHANGED: Only added onClick - Top Up now opens modal */}
//               <button onClick={() => setShowTopUp(true)} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
//               <button disabled className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted, opacity: 0.6 }}>Cashout • Locked (V2)</button>
//             </div>
//           </div>
//           <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
//             <div>
//               <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
//               <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
//             </div>
//             {/* CHANGED: Only added onClick */}
//             <button onClick={() => setShowTopUp(true)} className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}`}}>Buy Coins</button>
//           </div>
//         </div>
//         <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
//           <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom:`2px solid ${T.accent}` }}>My Wallet</button>
//           <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
//         </div>
//         <div className="p-4">
//           <div className="flex justify-between items-center mb-3">
//             <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
//             <span className="text-[11px]" style={{ color: T.muted }}>Daily resets • Scroll ↓</span>
//           </div>
//           {/* CHANGED: Only added scroll wrapper - tasks list inside unchanged */}
//           <div style={{ maxHeight: 320, overflowY: "auto", paddingRight: 4, display: "flex", flexDirection: "column", gap: 10 }}>
//             {tasks.map(t => {
//               const Icon = t.icon || TASK_ICONS[t.key] || Play;
//               const canClaim = !t.done && !t.locked && t.progress >= 100;
//               const remaining = t.key === "watch_5" ? Math.max(0, 5 - (t.watched || 0)) : t.key === "like_10" ? Math.max(0, 10 - (t.watched || 0)) : 0;
//               return (
//                 <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border} `}}>
//                   <div className="flex items-center gap-3 flex-1">
//                     <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
//                     <div className="flex-1">
//                       <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
//                       <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins {t.key === "watch_5" ? `• ${t.watched || 0}/5 watched` : ""}</p>
//                       <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
//                         <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
//                       </div>
//                     </div>
//                   </div>
//                   <button onClick={() => handleClaim(t)} disabled={claiming === t.key || (t.done) || (!canClaim && !t.locked)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : canClaim ? T.accent : "#2A2A2A", color: t.done || !canClaim ? T.muted : "#121212", opacity: claiming === t.key ? 0.6 : 1 }}>
//                     {t.done ? "Claimed" : t.locked ? "Soon" : claiming === t.key ? "Claiming..." : canClaim ? "Claim" : t.key === "watch_5" ? `Watch ${remaining} more` : `${t.progress}%`}
//                   </button>
//                 </div>
//               );
//             })}
//           </div>
//         </div>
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

//         {/* ADDED: Top Up Modal - only new UI, nothing else changed */}
//         {showTopUp && (
//           <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
//             <div className="w-full max-w-[430px] rounded-t-[20px] p-5" style={{ background: T.card, border: `1px solid ${T.border}`, maxHeight: "85vh", overflowY: "auto" }}>
//               <div className="flex justify-between items-center"><h3 className="font-bold text-[16px]" style={{ color: T.text }}>Top Up Coins</h3><button onClick={() => setShowTopUp(false)}><X size={18} style={{ color: T.text }} /></button></div>
//               <p className="text-[12px] mt-1" style={{ color: T.muted }}>Pay with Card / Transfer / USSD via Paystack. Coins enter instantly.</p>
//               {PACKAGES.map((p) => (
//                 <div key={p.id} onClick={() => doTopUp(p)} className="flex justify-between items-center rounded-[14px] p-3.5 mt-2 cursor-pointer" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
//                   <div><b className="text-[14px]" style={{ color: T.text }}>{p.coins} Coins</b> {p.tag && <span className="text-[11px] ml-2 px-2 py-0.5 rounded-full font-bold" style={{ background: "#FACC15", color: "#000" }}>{p.tag}</span>}</div>
//                   <b style={{ color: T.text }}>₦{p.naira.toLocaleString()}</b>
//                 </div>
//               ))}
//               <p className="text-[11px] mt-3 text-center" style={{ color: T.muted }}>{topUpLoading ? "Processing..." : "Demo mode: No Paystack key yet - coins add instantly for testing"}</p>
//               <button onClick={() => setShowTopUp(false)} className="w-full py-2.5 mt-2 text-[13px]" style={{ color: T.muted }}>Cancel</button>
//             </div>
//           </div>
//         )}

//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}`}}>
//           <button onClick={() => go("dashboard")} className="flex flex-col items-center" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => go("message")} className="flex flex-col items-center" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => go("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => go("wallet")} className="flex flex-col items-center" style={{ color: T.text }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//           <button onClick={() => go("profile")} className="flex flex-col items-center" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>
//       </div>
//     </div>
//   );
// }


import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Search, Play, Heart, UserPlus, CalendarCheck, Lock, Coins, X } from "lucide-react";

const API = "https://vibehub-cdvr.onrender.com";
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
const COINS_PER_DOLLAR = 1000;
const PAYOUT_LIMIT = 10000;
// UPDATED: Icons for new tasks
const TASK_ICONS = { watch_5: Play, like_10: Heart, invite_friend: UserPlus, daily_checkin: CalendarCheck, post_1: Play, comment_3: Heart, share_1: UserPlus, follow_2: UserPlus };
const PACKAGES = [
  { id: "p500", naira: 500, coins: 350, tag: "" },
  { id: "p1000", naira: 1000, coins: 750, tag: "Popular" },
  { id: "p2500", naira: 2500, coins: 2000, tag: "Best Value" },
  { id: "p5000", naira: 5000, coins: 4500, tag: "Whale +35%" },
];

export default function WalletPage({ setPage }) {
  const navigate = useNavigate();
  const [balance, setBalance] = useState({ naira: 0, coins: 0 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [claiming, setClaiming] = useState(null);
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpLoading, setTopUpLoading] = useState(null);
  const [tasks, setTasks] = useState([
    { id: 1, key: "watch_5", title: "Watch 5 Videos", reward: 200, icon: Play, done: false, progress: 0, watched: 0, needed: 5 },
    { id: 2, key: "like_10", title: "Like 10 Videos", reward: 150, icon: Heart, done: false, progress: 0, watched: 0, needed: 10 },
    { id: 3, key: "invite_friend", title: "Invite Friend", reward: 500, icon: UserPlus, done: false, progress: 0, locked: true },
    { id: 4, key: "daily_checkin", title: "Daily Check-In", reward: 50, icon: CalendarCheck, done: false, progress: 100 },
    // ADDED: 4 new tasks - key must match backend exactly
    { id: 5, key: "post_1", title: "Post 1 Video", reward: 300, icon: Play, done: false, progress: 0, watched: 0, needed: 1 },
    { id: 6, key: "comment_3", title: "Comment on 3 Videos", reward: 100, icon: Heart, done: false, progress: 0, watched: 0, needed: 3 },
    { id: 7, key: "share_1", title: "Share 1 Video", reward: 80, icon: UserPlus, done: false, progress: 100, watched: 1, needed: 1 },
    { id: 8, key: "follow_2", title: "Follow 2 Creators", reward: 120, icon: UserPlus, done: false, progress: 0, watched: 0, needed: 2 },
  ]);
  const token = localStorage.getItem("token");
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const loadTasks = async () => {
    try {
      const taskRes = await axios.get(`${API}/wallet/tasks`, { headers });
      const list = Array.isArray(taskRes.data) ? taskRes.data : (taskRes.data.tasks || []);
      if (list.length > 0) {
        setTasks(prev => {
          // UPDATED: Update old tasks + ADD any new task wey backend send
          const merged = prev.map(p => {
            const b = list.find(x => x.key === p.key);
            return b ? { ...p, ...b, icon: p.icon, watched: b.watched ?? b.count ?? p.watched ?? 0, needed: b.needed ?? p.needed ?? 5 } : p;
          });
          list.forEach(b => {
            if (!merged.find(m => m.key === b.key)) {
              merged.push({ id: b.id, key: b.key, title: b.title, reward: b.reward, icon: TASK_ICONS[b.key] || Play, done: b.done || false, progress: b.progress || 0, watched: b.watched ?? b.count ?? 0, needed: b.needed ?? 1, locked: b.locked || false });
            }
          });
          return merged;
        });
      }
    } catch(e) { console.log("tasks load failed", e.response?.data || e.message); }
  };

  const loadWallet = async () => {
    try {
      const res = await axios.get(`${API}/wallet/all`, { headers });
      setBalance({ naira: res.data.naira || 0, coins: res.data.coins || 0 });
      const formatted = (res.data.history || []).map((t) => ({
        id: t.id, text: t.description || t.type,
        time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
        amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
        color: t.amount >= 0 ? "green" : "cyan",
      }));
      setHistory(formatted);
    } catch(e) { console.log("wallet load failed", e.message); }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!token) { setLoading(false); return; }
      try {
        const ref = new URLSearchParams(window.location.search).get("reference");
        if (ref) {
          try { await axios.post(`${API}/wallet/topup-coins/verify`, { reference: ref }, { headers }); setMsg("Coins Added!"); window.history.replaceState({}, "", "/wallet"); } catch(e) { console.log("verify failed", e.response?.data); }
        }
        const res = await axios.get(`${API}/wallet/all`, { headers });
        if (cancelled) return;
        setBalance({ naira: res.data.naira || 0, coins: res.data.coins || 0 });
        const formatted = (res.data.history || []).map((t) => ({
          id: t.id, text: t.description || t.type,
          time: t.created_at ? new Date(t.created_at).toLocaleString() : "Just now",
          amount: t.amount >= 0 ? `+${t.amount} coins` : `${t.amount} coins`,
          color: t.amount >= 0 ? "green" : "cyan",
        }));
        setHistory(formatted);
        await loadTasks();
      } catch(e) { console.log("wallet load failed", e.message); }
      finally { if (!cancelled) setLoading(false); }
    };
    load();
    const interval = setInterval(() => { if (!cancelled) loadTasks(); }, 10000);
    return () => { cancelled = true; clearInterval(interval); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const usdValue = (balance.coins / COINS_PER_DOLLAR).toFixed(2);
  const percent = Math.min(100, Math.round((balance.coins / PAYOUT_LIMIT) * 100));
  const isUnlocked = balance.coins >= PAYOUT_LIMIT;

  const handleClaim = async (task) => {
    if (task.done) { setMsg("You don claim am already"); return; }
    if (task.locked) { setMsg("Invite Friend need invite tracking - coming in V2"); return; }
    if (task.key === "watch_5" && (task.watched ?? 0) < 5) {
      setMsg(`Watch ${5 - (task.watched ?? 0)} more videos to claim. You watched ${task.watched ?? 0}/5`);
      return;
    }
    if (task.key === "like_10" && (task.watched ?? 0) < 10) {
      setMsg(`Like ${10 - (task.watched ?? 0)} more videos. You like ${task.watched ?? 0}/10`);
      return;
    }
    // ADDED: Checks for new tasks
    if (task.key === "post_1" && (task.watched ?? 0) < 1) {
      setMsg(`Post 1 video today first. You post ${task.watched ?? 0}/1`);
      return;
    }
    if (task.key === "comment_3" && (task.watched ?? 0) < 3) {
      setMsg(`Comment ${3 - (task.watched ?? 0)} more times. You comment ${task.watched ?? 0}/3`);
      return;
    }
    if (task.key === "follow_2" && (task.watched ?? 0) < 2) {
      setMsg(`Follow ${2 - (task.watched ?? 0)} more creators. You follow ${task.watched ?? 0}/2`);
      return;
    }
    if (task.progress < 100) { setMsg(`Complete this task first - ${task.progress}% done`); return; }
    setClaiming(task.key);
    setMsg("Claiming...");
    try {
      const res = await axios.post(`${API}/wallet/claim/${task.key}`, {}, { headers });
      setBalance(prev => ({ ...prev, coins: res.data.coins ?? prev.coins, naira: res.data.naira ?? prev.naira }));
      setTasks(prev => prev.map(t => t.key === task.key ? { ...t, done: true, progress: 100 } : t));
      setHistory(prev => [{ id: Date.now(), text: `Task: ${task.title}`, time: "Just now", amount: `+${task.reward} coins`, color: "cyan" }, ...prev]);
      setMsg(res.data.message || `Claimed ${task.reward} coins for ${task.title}`);
    } catch(e) {
      console.log("Claim failed", e.response?.data || e.message);
      setMsg(e.response?.data?.detail || "Claim failed - you never complete task yet");
      await loadTasks();
    } finally { setClaiming(null); }
  };

  const doTopUp = async (pkg) => {
    setTopUpLoading(pkg.id);
    try {
      const r = await axios.post(`${API}/wallet/topup-coins/init`, { package_id: pkg.id }, { headers });
      if (r.data.demo) {
        const v = await axios.post(`${API}/wallet/topup-coins/verify`, { reference: r.data.reference, demo: true }, { headers });
        if (typeof v.data.coins === "number") setBalance(prev => ({ ...prev, coins: v.data.coins, naira: v.data.naira ?? prev.naira }));
        setMsg(`+${pkg.coins} Coins Added`);
        await loadWallet();
        setShowTopUp(false);
        return;
      }
      window.location.href = r.data.auth_url;
    } catch(e) { setMsg(e.response?.data?.detail || "Top Up failed"); }
    finally { setTopUpLoading(null); }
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
        <div className="p-4 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><ArrowLeft size={16} /></button>
          <h1 className="font-bold text-[16px]" style={{ color: T.text }}>Vibe<span style={{ color: T.accent,}}>Hub</span> Wallet</h1>
          <div className="flex items-center gap-1">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
          </div>
        </div>
        {msg && <p className="px-4 text-[12px]" style={{ color: T.accent }}>{msg}</p>}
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
              <button onClick={() => setShowTopUp(true)} className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.text, color: "#121212" }}>Top Up</button>
              <button disabled className="rounded-full py-2.5 text-[13px] font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.muted, opacity: 0.6 }}>Cashout • Locked (V2)</button>
            </div>
          </div>
          <div className="flex justify-between items-center rounded-[16px] p-3.5 mt-3" style={{ background: T.card, border: `1px solid ${T.border}`}}>
            <div>
              <p className="text-[11px]" style={{ color: T.muted }}>Naira Wallet • Available</p>
              <p className="text-[20px] font-black" style={{ color: T.text }}>₦{balance.naira.toLocaleString()}</p>
            </div>
            <button onClick={() => setShowTopUp(true)} className="px-4 py-2 rounded-full text-[12px] font-bold" style={{ background: "rgba(127,179,176,0.15)", color: T.accent, border: `1px solid ${T.border}`}}>Buy Coins</button>
          </div>
        </div>
        <div className="flex mt-6 border-b" style={{ borderColor: T.border }}>
          <button className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.text, borderBottom:`2px solid ${T.accent}` }}>My Wallet</button>
          <button onClick={() => go("leaderboard")} className="flex-1 py-3.5 font-bold text-[14px]" style={{ color: T.muted }}>Leaderboard</button>
        </div>
        <div className="p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-[16px]" style={{ color: T.text }}>Earn Tasks</h2>
            <span className="text-[11px]" style={{ color: T.muted }}>Daily resets • Scroll ↓</span>
          </div>
          <div style={{ maxHeight: 320, overflowY: "auto", paddingRight: 4, display: "flex", flexDirection: "column", gap: 10 }}>
            {tasks.map(t => {
              const Icon = t.icon || TASK_ICONS[t.key] || Play;
              const canClaim = !t.done && !t.locked && t.progress >= 100;
              const remaining = t.key === "watch_5" ? Math.max(0, 5 - (t.watched || 0)) : t.key === "like_10" ? Math.max(0, 10 - (t.watched || 0)) : t.key === "comment_3" ? Math.max(0, 3 - (t.watched || 0)) : t.key === "follow_2" ? Math.max(0, 2 - (t.watched || 0)) : t.key === "post_1" ? Math.max(0, 1 - (t.watched || 0)) : 0;
              const subText = t.key === "watch_5" ? `• ${t.watched || 0}/5 watched` : t.key === "like_10" ? `• ${t.watched || 0}/10 liked` : t.key === "post_1" ? `• ${t.watched || 0}/1 posted` : t.key === "comment_3" ? `• ${t.watched || 0}/3 commented` : t.key === "follow_2" ? `• ${t.watched || 0}/2 followed` : t.key === "share_1" ? `• Share to claim` : "";
              return (
                <div key={t.id} className="flex items-center justify-between rounded-[14px] p-3" style={{ background: T.card, border: `1px solid ${T.border} `}}>
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(127,179,176,0.15)" }}><Icon size={17} style={{ color: T.accent }} /></div>
                    <div className="flex-1">
                      <p className="text-[13px] font-bold" style={{ color: T.text }}>{t.title}</p>
                      <p className="text-[11px]" style={{ color: T.muted }}>Earn {t.reward} Coins {subText}</p>
                      <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: "#2A2A2A" }}>
                        <div className="h-full rounded-full" style={{ width: `${t.progress}%`, background: T.accent }} />
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleClaim(t)} disabled={claiming === t.key || (t.done) || (!canClaim && !t.locked)} className="ml-3 px-4 py-2 rounded-full text-[12px] font-bold shrink-0" style={{ background: t.done ? "#2A2A2A" : canClaim ? T.accent : "#2A2A2A", color: t.done || !canClaim ? T.muted : "#121212", opacity: claiming === t.key ? 0.6 : 1 }}>
                    {t.done ? "Claimed" : t.locked ? "Soon" : claiming === t.key ? "Claiming..." : canClaim ? "Claim" : remaining > 0 ? `${remaining} more` : `${t.progress}%`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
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

        {showTopUp && (
          <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
            <div className="w-full max-w-[430px] rounded-t-[20px] p-5" style={{ background: T.card, border: `1px solid ${T.border}`, maxHeight: "85vh", overflowY: "auto" }}>
              <div className="flex justify-between items-center"><h3 className="font-bold text-[16px]" style={{ color: T.text }}>Top Up Coins</h3><button onClick={() => setShowTopUp(false)}><X size={18} style={{ color: T.text }} /></button></div>
              <p className="text-[12px] mt-1" style={{ color: T.muted }}>Pay with Card / Transfer / USSD via Paystack. Coins enter instantly.</p>
              {PACKAGES.map((p) => (
                <div key={p.id} onClick={() => doTopUp(p)} className="flex justify-between items-center rounded-[14px] p-3.5 mt-2 cursor-pointer" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                  <div><b className="text-[14px]" style={{ color: T.text }}>{p.coins} Coins</b> {p.tag && <span className="text-[11px] ml-2 px-2 py-0.5 rounded-full font-bold" style={{ background: "#FACC15", color: "#000" }}>{p.tag}</span>}</div>
                  <b style={{ color: T.text }}>₦{p.naira.toLocaleString()}</b>
                </div>
              ))}
              <p className="text-[11px] mt-3 text-center" style={{ color: T.muted }}>{topUpLoading ? "Processing..." : "Demo mode: No Paystack key yet - coins add instantly for testing"}</p>
              <button onClick={() => setShowTopUp(false)} className="w-full py-2.5 mt-2 text-[13px]" style={{ color: T.muted }}>Cancel</button>
            </div>
          </div>
        )}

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