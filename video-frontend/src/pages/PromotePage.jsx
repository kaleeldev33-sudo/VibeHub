import { useState, useEffect } from "react";
import axios from "axios";
import { ArrowLeft, Rocket, Eye, Heart, Check, ChevronRight, Wallet } from "lucide-react";

const API = "http://127.0.0.1:8000";

const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  accent: "#7FB3B0",
  like: "#E5484D",
};

export default function Promote({ user, token, setPage, videoId }) {
  const [video, setVideo] = useState(null);
  const [selected, setSelected] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [balance, setBalance] = useState(0);

  const t = token || localStorage.getItem("token");
  const headers = t ? { Authorization: `Bearer ${t}` } : {};

  const plans = [
    { id: 0, name: "Starter", price: 500, views: "1k - 3k", likes: "~100+", days: "1 Day", tag: null },
    { id: 1, name: "Popular", price: 1500, views: "5k - 10k", likes: "~500+", days: "3 Days", tag: "MOST POPULAR" },
    { id: 2, name: "Viral", price: 5000, views: "20k - 50k", likes: "~2k+", days: "7 Days", tag: "BEST VALUE" },
  ];

  useEffect(() => {
    const load = async () => {
      // Get video
      try {
        const r = await axios.get(`${API}/videos/${videoId}`, { headers });
        setVideo(r.data);
      } catch {
        try {
          const r2 = await axios.get(`${API}/videos/feed`, { headers });
          const found = (r2.data || []).find((v) => String(v.id) === String(videoId));
          if (found) setVideo(found);
        } catch {}
      }
      // Get wallet balance
      try {
        const w = await axios.get(`${API}/wallet/balance`, { headers });
        setBalance(w.data?.balance || w.data?.amount || 0);
      } catch {
        try {
          const w2 = await axios.get(`${API}/users/me`, { headers });
          setBalance(w2.data?.balance || w2.data?.wallet_balance || 0);
        } catch {}
      }
    };
    if (videoId) load();
    // eslint-disable-next-line
  }, [videoId]);

  const getVideoSrc = (v) => {
    if (!v?.video_url) return "";
    if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url;
    return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
  };

  const handlePromote = async () => {
    if (!videoId) return alert("No video selected");
    const plan = plans[selected];
    if (balance < plan.price) {
      if (confirm(`Balance low (₦${balance}). Go to Wallet to top up?`)) {
        setPage && setPage("wallet");
      }
      return;
    }
    setLoading(true);
    try {
      // Try 3 backend routes, use first wey work
      let ok = false;
      try {
        await axios.post(`${API}/videos/${videoId}/promote`, { plan: plan.name, amount: plan.price, days: plan.days }, { headers });
        ok = true;
      } catch {}
      if (!ok) {
        try {
          await axios.post(`${API}/promote/${videoId}`, { plan: plan.name, amount: plan.price }, { headers });
          ok = true;
        } catch {}
      }
      if (!ok) {
        try {
          await axios.post(`${API}/promotion/create`, { video_id: videoId, plan: plan.name, amount: plan.price }, { headers });
          ok = true;
        } catch {}
      }
      setDone(true);
    } catch (e) {
      alert("Promote failed, try again");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
        <div className="w-full max-w-[430px] min-h-screen flex flex-col items-center justify-center px-6 text-center" style={{ background: T.bg }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: T.accent }}>
            <Check size={36} style={{ color: "#121212" }} />
          </div>
          <h2 className="font-bold text-[22px] mt-5" style={{ color: T.text }}>Promotion Started!</h2>
          <p className="text-[13px] mt-2" style={{ color: T.muted }}>Your video go start to reach more people now. Check your video — e go show PROMOTED badge.</p>
          <button onClick={() => setPage && setPage("dashboard")} className="w-full py-3.5 rounded-full font-bold mt-8" style={{ background: T.text, color: "#121212" }}>Back to Feed</button>
          <button onClick={() => setPage && setPage("profile")} className="w-full py-3 rounded-full font-semibold mt-2" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>View My Profile</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen relative flex flex-col pb-24" style={{ background: T.bg }}>

        {/* TOP BAR - SAME AS PROFILE */}
        <div className="flex justify-between items-center p-4">
          <button onClick={() => setPage && setPage("dashboard")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
            <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>VibeHub</span>
          </div>
          <div className="w-9 h-9" />
        </div>

        <div className="px-5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}><Rocket size={20} style={{ color: T.accent }} /></div>
            <div>
              <h1 className="font-bold text-[20px] leading-none" style={{ color: T.text }}>Promote Video</h1>
              <p className="text-[12px] mt-1" style={{ color: T.muted }}>Reach more people, get more likes</p>
            </div>
          </div>

          {/* VIDEO PREVIEW */}
          {video && (
            <div className="mt-5 rounded-[16px] overflow-hidden flex gap-3 p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
              <div className="w-[80px] h-[100px] rounded-[12px] overflow-hidden shrink-0" style={{ background: "#000" }}>
                <video src={getVideoSrc(video)} className="w-full h-full object-cover" muted playsInline preload="metadata" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>@{video.owner_username || video.owner?.username || video.username || user || "Unknown"}</p>
                <p className="text-[12px] mt-1 line-clamp-2" style={{ color: T.muted }}>{video.title || video.caption || video.description || "Your video"}</p>
                <div className="flex gap-3 mt-2 text-[11px]" style={{ color: T.muted }}>
                  <span className="flex items-center gap-1"><Eye size={12} /> {video.view_count || 0}</span>
                  <span className="flex items-center gap-1"><Heart size={12} /> {video.like_count || video.likes || 0}</span>
                </div>
              </div>
            </div>
          )}

          {/* WALLET BALANCE */}
          <div className="mt-4 rounded-[16px] p-4 flex justify-between items-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <div className="flex items-center gap-2">
              <Wallet size={18} style={{ color: T.accent }} />
              <span className="text-[13px]" style={{ color: T.muted }}>Wallet Balance</span>
            </div>
            <span className="font-bold text-[15px]" style={{ color: T.text }}>₦{Number(balance).toLocaleString()}</span>
          </div>

          {/* PLANS */}
          <p className="font-bold text-[14px] mt-6 mb-3" style={{ color: T.text }}>Choose a plan</p>
          <div className="flex flex-col gap-3">
            {plans.map((p, i) => (
              <div key={p.id} onClick={() => setSelected(i)} className="rounded-[16px] p-4 cursor-pointer relative" style={{ background: selected === i ? T.card : "transparent", border: `1px solid ${selected === i ? T.accent : T.border}` }}>
                {p.tag && <span className="absolute -top-2 right-3 text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{p.tag}</span>}
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-[15px]" style={{ color: T.text }}>{p.name} <span className="text-[11px] font-normal" style={{ color: T.muted }}>• {p.days}</span></p>
                    <p className="text-[12px] mt-1" style={{ color: T.muted }}>~{p.views} views • {p.likes} likes</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[16px]" style={{ color: T.text }}>₦{p.price.toLocaleString()}</p>
                    <div className="w-5 h-5 rounded-full mt-1 ml-auto flex items-center justify-center" style={{ background: selected === i ? T.accent : "transparent", border: `1px solid ${selected === i ? T.accent : T.border}` }}>
                      {selected === i && <Check size={12} style={{ color: "#121212" }} />}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button onClick={handlePromote} disabled={loading} className="w-full py-3.5 rounded-full font-bold mt-6 flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212", opacity: loading ? 0.6 : 1 }}>
            {loading ? "Processing..." : `Promote for ₦${plans[selected].price.toLocaleString()}`} <ChevronRight size={18} />
          </button>
          <p className="text-[11px] text-center mt-3" style={{ color: T.muted }}>Money go comot for your wallet. Video go show PROMOTED badge.</p>
        </div>
      </div>
    </div>
  );
}





// import { useState } from "react"
// import { useParams, useNavigate } from "react-router-dom"
// import axios from "axios"
// import { Home, Mail, Plus, Briefcase, User, ArrowLeft, Play, Eye, Flame, Rocket } from "lucide-react"

// const API = "http://127.0.0.1:8000"

// // YOUR PACKAGES - I keep am, just restyle
// const packages = [
//   { views: 5000, price: 2000, desc: "Reach 5K people", sub: "Reach more users locally • ~2-3 days", icon: <Eye size={18} /> },
//   { views: 10000, price: 3500, desc: "Best value • Reach 10K people", sub: "Reach more users • ~5-7 days", icon: <Flame size={18} />, popular: true },
//   { views: 25000, price: 7000, desc: "Max reach • Reach 25K people", sub: "Maximize exposure • ~10-14 days", icon: <Rocket size={18} /> },
// ]

// export default function PromotePage() {
//   const { id } = useParams()
//   const navigate = useNavigate()
//   const [selected, setSelected] = useState(1) // default middle - Most Popular
//   const [loading, setLoading] = useState(false)

//   const handlePay = async () => {
//     setLoading(true)
//     const token = localStorage.getItem("token")
//     const pkg = packages[selected]
//     try {
//       const res = await axios.post(`${API}/videos/${id}/promote`,
//         { views: pkg.views, amount: pkg.price },
//         { headers: { Authorization: `Bearer ${token}` } }
//       )
//       if (res.data?.authorization_url) {
//         window.location.href = res.data.authorization_url
//       } else {
//         alert(`Promotion started for ${pkg.views.toLocaleString()} views!`)
//         navigate("/")
//       }
//     } catch (e) {
//       console.log("Backend not ready, demo mode")
//       alert(`Demo: You paid ₦${pkg.price.toLocaleString()} for ${pkg.views.toLocaleString()} views!\nNEPA go soon bring light 😅`)
//       navigate("/")
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="min-h-screen bg-[#121212] text-white flex justify-center">
//       <div className="w-full max-w-[430px] bg-[#121212] min-h-screen pb-[100px] relative">

//         {/* HEADER - Like Design */}
//         <div className="px-4 pt-4 flex items-center gap-3">
//           <button onClick={() => setPage("dashboard")} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
//             <ArrowLeft size={16} />
//           </button>
//           <h1 className="font-bold text-[20px] flex-1 text-center pr-8">Promote Your Video</h1>
//         </div>

//         {/* VIDEO PREVIEW CARD - Like Design */}
//         <div className="mx-4 mt-4 bg-[#1A1A1A] rounded-[18px] p-3 border border-white/5">
//           <div className="relative rounded-[14px] overflow-hidden h-[170px] bg-black">
//             <img src="/test.mp4" alt="" className="w-full h-full object-cover opacity-70" />
//             <div className="absolute inset-0 flex items-center justify-center">
//               <span className="w-[52px] h-[52px] rounded-full bg-[#7AC7BB] flex items-center justify-center">
//                 <Play size={22} className="text-black ml-1" />
//               </span>
//             </div>
//             <span className="absolute top-2 right-2 bg-black/60 rounded-md px-2 py-1 text-[11px]">🎥</span>
//             <span className="absolute bottom-2 left-2 bg-black/70 text-[12px] font-bold px-2 py-1 rounded-md">0:32</span>
//           </div>
//           <p className="text-[12px] text-white/50 mt-3">Your Video Preview</p>
//           <p className="text-[15px] font-bold mt-1">How I Built My Small Business — Day 12</p>
//           <p className="text-[11px] text-white/50 mt-1">Draft • 0 views • 0:32</p>
//         </div>

//         {/* CHOOSE BOOST */}
//         <h2 className="px-4 mt-5 font-bold text-[18px]">Choose Your Boost</h2>

//         <div className="px-4 mt-3 space-y-3">
//           {packages.map((pkg, i) => (
//             <button
//               key={i}
//               onClick={() => setSelected(i)}
//               className={`w-full text-left rounded-[16px] border p-4 flex items-center justify-between relative transition ${
//  selected === i
//                   ? "bg-[#1A1A1A] border-[#7AC7BB] ring-1 ring-[#7AC7BB]/50"
//                   : "bg-[#1A1A1A] border-[#7AC7BB]/40"
//               }`}
//             >
//               {pkg.popular && (
//                 <span className="absolute -top-2.5 right-4 bg-[#7AC7BB] text-black text-[11px] font-bold px-3 py-1 rounded-full">
//                   Most Popular
//                 </span>
//               )}
//               <div className="flex items-center gap-3">
//                 <span className="w-[48px] h-[48px] rounded-full bg-[#7AC7BB] flex items-center justify-center text-black shrink-0">
//                   {pkg.icon}
//                 </span>
//                 <div>
//                   <p className="font-bold text-[16px]">{pkg.views.toLocaleString()} Views</p>
//                   <p className="text-[12px] text-white/60">{pkg.desc}</p>
//                   <p className="text-[11px] text-white/40">{pkg.sub}</p>
//                 </div>
//               </div>
//               <span className="text-[#7AC7BB] font-bold text-[16px]">₦{pkg.price.toLocaleString()}</span>
//             </button>
//           ))}
//         </div>

//         {/* NOTE */}
//         <div className="px-4 mt-4 flex gap-2 items-start">
//           <span className="w-5 h-5 rounded-full border border-white/40 flex items-center justify-center text-[11px] text-white/60 shrink-0">i</span>
//           <p className="text-[12px] text-white/60">Boosts start within minutes. Results may vary based on audience.</p>
//         </div>

//         {/* PROMOTE BUTTON - White like Top Up in Wallet */}
//         <div className="px-4 mt-5">
//           <button
//             onClick={handlePay}
//             disabled={loading}
//             className="w-full bg-white text-black rounded-[14px] py-4 font-black text-[16px] active:scale-[0.98] transition disabled:opacity-60"
//           >
//             {loading ? "Processing..." : `Promote - ₦${packages[selected].price.toLocaleString()}`}
//           </button>
//           <p className="text-center text-white/30 text-[11px] mt-3">Payment is secure • Results delivered within 24h • You can pause anytime in Analytics</p>
//         </div>

//         {/* BOTTOM NAV - Same as Wallet / Leaderboard */}
//         <div className="fixed bottom-0 w-full max-w-[430px] bg-[#1A1A1A]/95 backdrop-blur-xl border-t border-white/10 flex justify-around items-center py-2.5 px-6 rounded-t-[24px]">
//           <button onClick={() => navigate("/")} className="flex flex-col items-center text-[#7AC7BB]">
//             <Home size={20} /><span className="text-[9px] mt-1">Home</span>
//           </button>
//           <button className="flex flex-col items-center text-white/40">
//             <Mail size={20} /><span className="text-[9px] mt-1">Message</span>
//           </button>
//           <button className="w-12 h-12 bg-[#7AC7BB] rounded-full flex items-center justify-center -mt-6 border-4 border-[#121212]">
//             <Plus size={24} className="text-black" />
//           </button>
//           <button onClick={() => navigate("/wallet")} className="flex flex-col items-center text-white/40">
//             <Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span>
//           </button>
//           <button className="flex flex-col items-center text-white/40">
//             <User size={20} /><span className="text-[9px] mt-1">Profile</span>
//           </button>
//         </div>

//       </div>
//     </div>
//   )
// }



