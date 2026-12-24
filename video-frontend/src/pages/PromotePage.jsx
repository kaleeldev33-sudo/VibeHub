import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, Rocket, Eye, Heart, Check, ChevronRight, Wallet } from "lucide-react";

const API = "https://vibehub-cdvr.onrender.com";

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
  const params = useParams();
  const navigate = useNavigate();
  const routeVideoId = videoId || params.id || params.videoId || null;
  const [video, setVideo] = useState(null);
  const [myVideos, setMyVideos] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(routeVideoId);
  const [selected, setSelected] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState("");

  const t = token || localStorage.getItem("token") || localStorage.getItem("access_token");
  const headers = t ? { Authorization: `Bearer ${t}` } : {};
  const displayUser = user?.username || user || localStorage.getItem("username") || "you";

  const plans = [
    { id: 0, name: "Starter", price: 500, views: "1k - 3k", likes: "~100+", days: "1 Day", tag: null, goal: "views" },
    { id: 1, name: "Popular", price: 1500, views: "5k - 10k", likes: "~500+", days: "3 Days", tag: "MOST POPULAR", goal: "views" },
    { id: 2, name: "Viral", price: 5000, views: "20k - 50k", likes: "~2k+", days: "7 Days", tag: "BEST VALUE", goal: "views" },
  ];

  useEffect(() => {
    if (routeVideoId) setSelectedVideoId(routeVideoId);
  }, [routeVideoId]);

  useEffect(() => {
    const load = async () => {
      // 1. BALANCE - Naira Wallet (for Promote, NOT Coins)
      try {
        const w = await axios.get(`${API}/wallet/balance`, { headers });
        setBalance(w.data?.naira_balance ?? w.data?.balance ?? w.data?.amount ?? w.data?.naira_wallet ?? 0);
      } catch {
        try {
          const w2 = await axios.get(`${API}/users/me`, { headers });
          setBalance(w2.data?.naira_balance ?? w2.data?.balance ?? w2.data?.wallet_balance ?? 0);
        } catch {}
      }
      // 2. MY VIDEOS - for picker if no videoId
      try {
        const r = await axios.get(`${API}/videos/feed`, { headers });
        const arr = Array.isArray(r.data) ? r.data : r.data?.videos || [];
        const mine = arr.filter((v) => {
          const owner = v.owner_username || v.owner?.username || v.username;
          return owner === displayUser;
        });
        const list = mine.length > 0 ? mine : arr;
        setMyVideos(list);
        if (selectedVideoId) {
          const found = list.find((v) => String(v.id) === String(selectedVideoId));
          if (found) setVideo(found);
        } else if (list.length > 0) {
          // Auto-pick first video if user never pick one
          setVideo(list[0]);
          setSelectedVideoId(list[0].id);
        }
      } catch {}
      // 3. SINGLE VIDEO if videoId dey
      if (selectedVideoId) {
        try {
          const r = await axios.get(`${API}/videos/${selectedVideoId}`, { headers });
          setVideo(r.data);
        } catch {}
      }
    };
    load();
    // eslint-disable-next-line
  }, [selectedVideoId, displayUser]);

  const getVideoSrc = (v) => {
    if (!v?.video_url) return "";
    if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url;
    return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
  };

  const handlePromote = async () => {
    const vid = selectedVideoId || video?.id;
    if (!vid) return alert("Pick a video first");
    const plan = plans[selected];
    if (balance < plan.price) {
      if (confirm(`Balance low (₦${balance}). Go to Wallet to top up?`)) {
        setPage && setPage("wallet");
      }
      return;
    }
    setLoading(true);
    setError("");
    try {
      const payload = {
        budget: plan.price,
        amount: plan.price,
        price: plan.price,
        goal: plan.goal,
        plan: plan.name,
        views: plan.views,
        days: plan.days,
        video_id: vid,
      };
      let ok = false;
      let lastErr = null;
      // Try your real endpoints in order - like Leaderboard, we try wallet first
      const tries = [
        `${API}/promote/${vid}`,
        `${API}/wallet/promote`,
        `${API}/videos/${vid}/promote`,
        `${API}/promotion/create`,
      ];
      for (const url of tries) {
        try {
          await axios.post(url, payload, { headers });
          ok = true;
          break;
        } catch (e) {
          lastErr = e;
          if (e.response?.status && e.response.status !== 404) break;
        }
      }
      if (!ok) throw lastErr;
      setBalance((b) => b - plan.price);
      setDone(true);
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || "Promote failed, try again";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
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
          <button onClick={() => navigate("/")} className="w-full py-3.5 rounded-full font-bold mt-8" style={{ background: T.text, color: "#121212" }}>Back to Feed</button>
          <button onClick={() => { localStorage.setItem("returnTo","profile"); navigate("/"); }}className="w-full py-3 rounded-full font-semibold mt-2" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>View My Profile</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen relative flex flex-col pb-24" style={{ background: T.bg }}>
        <div className="flex justify-between items-center p-4">
          <button onClick={() => navigate("/")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
            <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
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

          {/* PICK VIDEO - NEW: if you open Promote without video, pick here */}
          {myVideos.length > 0 && (
            <div className="mt-4">
              <p className="font-bold text-[13px] mb-2" style={{ color: T.text }}>Pick video to promote</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {myVideos.slice(0, 10).map((v) => (
                  <div
                    key={v.id}
                    onClick={() => { setSelectedVideoId(v.id); setVideo(v); }}
                    className="w-[70px] shrink-0 cursor-pointer rounded-[12px] overflow-hidden relative"
                    style={{ border: `2px solid ${String(selectedVideoId) === String(v.id) ? T.accent : T.border}`, background: "#000" }}
                  >
                    <video src={getVideoSrc(v)} className="w-full h-[90px] object-cover" muted playsInline preload="metadata" />
                    {String(selectedVideoId) === String(v.id) && (
                      <div className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: T.accent }}><Check size={12} style={{ color: "#121212" }} /></div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {video && (
            <div className="mt-5 rounded-[16px] overflow-hidden flex gap-3 p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
              <div className="w-[80px] h-[100px] rounded-[12px] overflow-hidden shrink-0" style={{ background: "#000" }}>
                <video src={getVideoSrc(video)} className="w-full h-full object-cover" muted playsInline preload="metadata" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[14px] truncate" style={{ color: T.text }}>@{video.owner_username || video.owner?.username || video.username || displayUser || "Unknown"}</p>
                <p className="text-[12px] mt-1 line-clamp-2" style={{ color: T.muted }}>{video.title || video.caption || video.description || "Your video"}</p>
                <div className="flex gap-3 mt-2 text-[11px]" style={{ color: T.muted }}>
                  <span className="flex items-center gap-1"><Eye size={12} /> {video.view_count || video.views || 0}</span>
                  <span className="flex items-center gap-1"><Heart size={12} /> {video.like_count || video.likes || 0}</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 rounded-[16px] p-4 flex justify-between items-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <div className="flex items-center gap-2">
              <Wallet size={18} style={{ color: T.accent }} />
              <span className="text-[13px]" style={{ color: T.muted }}>Naira Wallet Balance</span>
            </div>
            <span className="font-bold text-[15px]" style={{ color: T.text }}>₦{Number(balance).toLocaleString()}</span>
          </div>

          {error && <p className="text-[12px] text-center mt-3" style={{ color: "#E5484D" }}>{error}</p>}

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
          <p className="text-[11px] text-center mt-3" style={{ color: T.muted }}>Money go comot for your Naira Wallet. Video go show PROMOTED badge.</p>
        </div>
      </div>
    </div>
  );
}
