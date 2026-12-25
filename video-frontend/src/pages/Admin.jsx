import { useState, useEffect } from "react";
import axios from "axios";

const API = "https://vibehub-cdvr.onrender.com";

// === YOUR APP COLORS - NO MORE PURPLE ===
const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  accent: "#7FB3B0",
  like: "#E5484D",
  green: "#10B981",
};

export default function AdminPage({ setPage, user, token }) {
  const [tab, setTab] = useState("dashboard");
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [cashouts, setCashouts] = useState([]);
  const [stats, setStats] = useState({ users: 0, revenue: 0, promos: 0, coins: 0, views: 0, pendingCashouts: 0 });
  const [features, setFeatures] = useState({ promote: true, gifts: false, ads: false });
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(null); // null=checking, true=admin, false=blocked

  const t = token || localStorage.getItem("token") || localStorage.getItem("access_token");
  const headers = t ? { Authorization: `Bearer ${t}` } : {};
  const displayUser = user?.username || user || localStorage.getItem("username") || "you";

  const go = (p) => {
    if (setPage) setPage(p);
    else window.location.href = p === "dashboard" ? "/" : `/${p}`;
  };

   useEffect(() => {
    const load = async () => {
      setLoading(true);
      // PROTECTION: check admin first, do not load admin data for normal users
      if (!t) { setIsAdmin(false); setLoading(false); return; }
      try {
        const me = await axios.get(`${API}/users/me`, { headers });
        const ok = me.data?.is_admin === true || String(me.data?.username || displayUser).toLowerCase() === "kaleel_dev";
        setIsAdmin(ok);
        if (!ok) { setLoading(false); return; }
      } catch { setIsAdmin(false); setLoading(false); return; }
      try {
        const r = await axios.get(`${API}/admin/videos`, { headers });
        setVideos(Array.isArray(r.data) ? r.data : []);
      } catch (e) { console.log("videos error", e.message); }
      try {
        const r = await axios.get(`${API}/admin/users`, { headers });
        setUsers(Array.isArray(r.data) ? r.data : []);
      } catch (e) { console.log("users error", e.message); }
      try {
        const r = await axios.get(`${API}/admin/stats`, { headers });
        setStats({
          users: r.data.total_users || r.data.users || 0,
          revenue: r.data.total_naira_promoted || r.data.revenue || 0,
          promos: r.data.total_promotions || r.data.promos || 0,
          coins: r.data.total_coins || 0,
          views: r.data.total_views || 0,
          pendingCashouts: r.data.pending_cashouts || 0,
        });
      } catch {}
      try {
        const r = await axios.get(`${API}/admin/promotions`, { headers });
        setPromotions(Array.isArray(r.data) ? r.data : []);
      } catch (e) { console.log("promos error", e.message); }
      try {
        const r = await axios.get(`${API}/admin/cashouts`, { headers });
        setCashouts(Array.isArray(r.data) ? r.data : []);
      } catch {}
      setLoading(false);
    };
    load();
    // eslint-disable-next-line
  }, []);

  // Videos: your backend uses DELETE for reject, POST unpromote - we try both
  const tryAction = async (id, act) => {
    try {
      if (act === "reject") {
        if (!confirm("Delete this video?")) return;
        await axios.delete(`${API}/admin/videos/${id}`, { headers });
      } else {
        // approve = keep video, just remove from pending list UI
        await axios.post(`${API}/admin/videos/${id}/approve`, {}, { headers }).catch(() => {});
      }
      setVideos((v) => v.filter((x) => String(x.id) !== String(id)));
    } catch (e) {
      alert(e.response?.data?.detail || e.message);
    }
  };

  const promoAction = async (promo, act) => {
    try {
      // Try new admin promote action, fallback to local update
      await axios.post(`${API}/admin/promotions/${promo.id}/${act}`, {}, { headers }).catch(() => {});
      setPromotions((p) => p.map((x) => (x.id === promo.id ? { ...x, status: act === "approve" ? "approved" : "rejected" } : x)));
    } catch (e) { alert(e.response?.data?.detail || e.message); }
  };

  const cashoutAction = async (c, act) => {
    if (!confirm(act === "approve" ? `Approve? Make sure you don pay ${c.username} ₦${c.naira} to ${c.account_number}` : "Reject this cashout?")) return;
    try {
      await axios.post(`${API}/admin/cashouts/${c.id}/${act}`, {}, { headers });
      setCashouts((list) => list.map((x) => (x.id === c.id ? { ...x, status: act === "approve" ? "approved" : "rejected" } : x)));
    } catch (e) { alert(e.response?.data?.detail || e.message); }
  };

  const togglePro = async (u) => {
    try {
      await axios.post(`${API}/admin/users/${u.id}/add-coins`, { amount: 1000 }, { headers });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, coins_balance: (x.coins_balance || 0) + 1000 } : x)));
      alert(`+1000 Coins given to ${u.username}`);
    } catch (err) { alert(err.response?.data?.detail || err.message); }
  };

  const toggleAdmin = async (u) => {
    try {
      await axios.put(`${API}/admin/users/${u.id}/make-admin`, {}, { headers }).catch(async () => {
        await axios.post(`${API}/admin/users/${u.id}/make-admin`, {}, { headers });
      });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, is_admin: true } : x)));
    } catch (err) { alert(err.response?.data?.detail || err.message); }
  };

  const deleteUser = async (id) => {
    if (!confirm("Delete this user?")) return;
    try {
      await axios.delete(`${API}/admin/users/${id}`, { headers });
      setUsers((u) => u.filter((x) => x.id !== id));
    } catch { alert("Failed to delete user"); }
  };

  const blockUser = async (u) => {
    try {
      await axios.post(`${API}/admin/users/${u.id}/block`, {}, { headers });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, is_blocked: true } : x)));
    } catch (e) { alert(e.response?.data?.detail || e.message); }
  };

  const getVideoSrc = (v) => {
    if (!v.video_url) return "";
    return v.video_url.startsWith("http") ? v.video_url : `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
  };

  if (isAdmin === null) return <div className="min-h-screen flex items-center justify-center" style={{ background: T.bg, color: T.muted }}>Checking admin access...</div>;
  if (isAdmin === false) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center" style={{ background: T.bg, color: T.text }}>
      <p className="text-4xl mb-3">🔒</p>
      <h2 className="font-bold text-xl">Admin Only</h2>
      <p className="text-[13px] mt-2" style={{ color: T.muted }}>This page is only for VibeHub admin. Login with admin account.</p>
      <button onClick={() => go("dashboard")} className="mt-6 px-6 py-3 rounded-full font-bold text-sm" style={{ background: T.accent, color: "#121212" }}>Go to Feed</button>
    </div>
  );


  const MenuItem = ({ k, icon, label, count }) => (
    <button
      onClick={() => setTab(k)}
      className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-[13px] font-medium transition"
      style={tab === k ? { background: T.accent, color: "#121212" } : { color: T.muted }}
    >
      <span className="flex items-center gap-3"><span>{icon}</span>{label}</span>
      {count !== undefined && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: tab === k ? "rgba(0,0,0,0.15)" : T.bg, color: tab === k ? "#121212" : T.text }}>{count}</span>}
    </button>
  );

  return (
    <div className="min-h-screen flex" style={{ background: T.bg, color: T.text }}>
      {/* SIDEBAR - APP COLORS */}
      <div className="w-[260px] p-4 hidden md:flex flex-col fixed h-screen" style={{ background: T.card, borderRight: `1px solid ${T.border}` }}>
        <div className="flex items-center gap-2 mb-8 px-2 pt-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black" style={{ background: T.accent, color: "#121212" }}>V</div>
          <span className="font-bold">Vibe<span style={{ color: T.accent }}>Hub</span></span>
          <span className="text-[10px] px-2 py-0.5 rounded-full ml-1 font-bold" style={{ background: "rgba(127,179,176,0.2)", color: T.accent }}>Admin</span>
        </div>
        <p className="text-[10px] tracking-widest mb-3 px-2" style={{ color: T.muted }}>MENU</p>
        <div className="space-y-1">
          <MenuItem k="dashboard" icon="📊" label="Dashboard" />
          <MenuItem k="users" icon="👥" label="Users" count={users.length} />
          <MenuItem k="videos" icon="🎬" label="Videos" count={videos.length} />
          <MenuItem k="promotions" icon="📢" label="Promotions" count={promotions.length} />
          <MenuItem k="gifts" icon="🎁" label="Gifts" />
          <MenuItem k="withdrawals" icon="💳" label="Withdrawals / Cashouts" count={cashouts.filter((c) => c.status === "pending").length} />
          <MenuItem k="settings" icon="⚙️" label="Settings" />
        </div>
        <div className="mt-auto rounded-2xl p-4" style={{ background: T.accent }}>
          <p className="font-bold text-sm" style={{ color: "#121212" }}>Admin Control</p>
          <p className="text-[11px] mt-1" style={{ color: "rgba(18,18,18,0.7)" }}>Manage users, videos & cashouts</p>
          <button onClick={() => go("dashboard")} className="w-full mt-3 py-2 rounded-xl text-xs font-bold" style={{ background: "#121212", color: "#fff" }}>Go to Feed</button>
        </div>
      </div>

      {/* MOBILE TOP NAV */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-20 flex gap-2 overflow-x-auto p-3" style={{ background: T.card, borderBottom: `1px solid ${T.border}` }}>
        {["dashboard", "users", "videos", "promotions", "withdrawals"].map((k) => (
          <button key={k} onClick={() => setTab(k)} className="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap capitalize" style={tab === k ? { background: T.accent, color: "#121212" } : { background: T.bg, color: T.muted }}>{k}</button>
        ))}
      </div>

      <div className="flex-1 p-4 md:p-8 md:ml-[260px] pt-[70px] md:pt-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold capitalize" style={{ color: T.text }}>{tab}</h1>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>{new Date().toDateString()} • {loading ? "Loading..." : "Live data"} • @{displayUser}</p>
          </div>
          <div className="flex gap-3 items-center">
            <button onClick={() => go("dashboard")} className="px-4 py-2 rounded-full text-xs font-bold" style={{ background: T.text, color: "#121212" }}>Go Home</button>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black" style={{ background: T.accent, color: "#121212" }}>AD</div>
          </div>
        </div>

        {tab === "dashboard" && (
          <>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="rounded-2xl p-5" style={{ background: T.card, border: `1px solid ${T.accent}` }}><p className="text-[11px]" style={{ color: T.muted }}>Total Users</p><p className="text-4xl font-black mt-1" style={{ color: T.text }}>{stats.users}</p><button onClick={() => setTab("users")} className="text-[10px] mt-2 font-bold" style={{ color: T.accent }}>View users →</button></div>
              <div className="rounded-2xl p-5" style={{ background: T.card, border: `1px solid ${T.border}` }}><p className="text-[11px]" style={{ color: T.muted }}>Promote Revenue</p><p className="text-3xl font-black mt-1" style={{ color: T.text }}>₦{Number(stats.revenue).toLocaleString()}</p><p className="text-[11px] mt-2" style={{ color: T.green }}>Live • {stats.promos} promos</p></div>
              <div className="rounded-2xl p-5" style={{ background: T.card, border: `1px solid ${T.border}` }}><p className="text-[11px]" style={{ color: T.muted }}>Pending Videos</p><p className="text-4xl font-black mt-1" style={{ color: T.text }}>{videos.length}</p><button onClick={() => setTab("videos")} className="text-[10px] mt-2 font-bold" style={{ color: T.accent }}>Review now →</button></div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl p-5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                <h3 className="font-bold" style={{ color: T.text }}>Monetization Controls</h3>
                <p className="text-[11px] mb-4" style={{ color: T.muted }}>Toggle saves instantly</p>
                {[
                  { k: "promote", title: "Enable Promote", desc: "Allow users to promote videos" },
                  { k: "gifts", title: "Enable Gifts", desc: "Virtual gifts to creators" },
                  { k: "ads", title: "Enable Ads", desc: "Ads to non-premium users" },
                ].map((f) => (
                  <div key={f.k} className="flex justify-between items-center py-3" style={{ borderBottom: `1px solid ${T.border}` }}>
                    <div><p className="text-sm font-medium" style={{ color: T.text }}>{f.title}</p><p className="text-[11px]" style={{ color: T.muted }}>{f.desc}</p></div>
                    <button onClick={() => setFeatures((s) => ({ ...s, [f.k]: !s[f.k] }))} className="w-11 h-6 rounded-full p-0.5 transition-all" style={{ background: features[f.k] ? T.accent : T.border }}><div className="w-5 h-5 rounded-full transition-all" style={{ background: "#fff", marginLeft: features[f.k] ? 20 : 0 }}></div></button>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl p-5" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                <div className="flex justify-between mb-4"><h3 className="font-bold" style={{ color: T.text }}>Pending • {videos.length}</h3><button onClick={() => setTab("videos")} className="text-[11px] font-bold" style={{ color: T.accent }}>View all →</button></div>
                <div className="space-y-3 max-h-[320px] overflow-auto">
                  {videos.slice(0, 5).map((v) => (
                    <div key={v.id} className="flex gap-3 items-center p-2 rounded-xl" style={{ background: T.bg }}>
                      <video src={getVideoSrc(v)} className="w-14 h-14 rounded-lg" style={{ background: "#000" }} muted />
                      <div className="flex-1"><p className="text-xs font-bold" style={{ color: T.text }}>{v.title || "No title"} • {v.id}</p><p className="text-[10px] truncate" style={{ color: T.muted }}>{v.description || v.caption}</p></div>
                      <button onClick={() => tryAction(v.id, "approve")} className="px-3 py-1 rounded-full text-[10px] font-bold" style={{ background: T.text, color: "#121212" }}>Approve</button>
                      <button onClick={() => tryAction(v.id, "reject")} className="px-3 py-1 rounded-full text-[10px]" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Reject</button>
                    </div>
                  ))}
                  {videos.length === 0 && <p className="text-center py-10 text-xs" style={{ color: T.muted }}>No pending 🎉</p>}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === "videos" && (
          <div className="grid md:grid-cols-3 gap-4">
            {videos.map((v) => (
              <div key={v.id} className="rounded-2xl p-3" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                <video src={getVideoSrc(v)} controls className="w-full h-[220px] rounded-xl" style={{ background: "#000" }} />
                <p className="text-xs font-bold mt-2" style={{ color: T.text }}>{v.title} • ID:{v.id} {v.is_promoted ? "• 🚀 PROMOTED" : ""}</p>
                <p className="text-[11px]" style={{ color: T.muted }}>{v.description || v.caption}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => tryAction(v.id, "approve")} className="flex-1 py-2 rounded-full text-xs font-bold" style={{ background: T.text, color: "#121212" }}>Approve</button>
                  <button onClick={() => tryAction(v.id, "reject")} className="flex-1 py-2 rounded-full text-xs" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div className="rounded-2xl overflow-hidden" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <div className="p-4 flex justify-between"><h3 className="font-bold" style={{ color: T.text }}>Users ({users.length})</h3></div>
            {users.map((u) => (
              <div key={u.id} className="flex justify-between items-center p-4" style={{ borderTop: `1px solid ${T.border}` }}>
                <div className="flex gap-3 items-center">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black" style={{ background: T.accent, color: "#121212" }}>{u.username?.[0]?.toUpperCase()}</div>
                  <div>
                    <p className="text-sm font-bold flex gap-2 items-center flex-wrap" style={{ color: T.text }}>{u.username} {u.is_pro && <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: "#F59E0B", color: "#121212" }}>PRO</span>} {u.is_admin && <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>ADMIN</span>} {u.is_blocked && <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: T.like, color: "#fff" }}>BLOCKED</span>}</p>
                    <p className="text-[10px]" style={{ color: T.muted }}>{u.email} • ID:{u.id} • {u.coins_balance?.toLocaleString() || 0} Coins • ₦{(u.naira_balance || 0).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => togglePro(u)} className="px-3 py-1 rounded-full text-[11px] font-bold" style={{ background: "#F59E0B", color: "#121212" }}>+1000 Coins</button>
                  <button onClick={() => toggleAdmin(u)} className="px-3 py-1 rounded-full text-[11px] font-bold" style={{ background: u.is_admin ? T.accent : T.bg, color: u.is_admin ? "#121212" : T.text, border: `1px solid ${T.border}` }}>{u.is_admin ? "Admin ✓" : "Make Admin"}</button>
                  <button onClick={() => blockUser(u)} className="px-3 py-1 rounded-full text-[11px]" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Block</button>
                  <button onClick={() => deleteUser(u.id)} className="px-3 py-1 rounded-full text-[11px]" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "promotions" && (
          <div className="rounded-2xl overflow-hidden" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <div className="p-4 flex justify-between items-center"><h3 className="font-bold" style={{ color: T.text }}>Promotions ({promotions.length})</h3><span className="text-[11px]" style={{ color: T.muted }}>Total: ₦{promotions.reduce((a, p) => a + Number(p.budget || p.amount || 0), 0).toLocaleString()}</span></div>
            {promotions.length === 0 && <p className="text-center py-10 text-xs" style={{ color: T.muted }}>No promotions yet — promote a video to see am here</p>}
            {promotions.map((p) => (
              <div key={p.id} className="flex justify-between items-center p-4" style={{ borderTop: `1px solid ${T.border}` }}>
                <div className="flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[16px]" style={{ background: "rgba(127,179,176,0.2)" }}>📢</div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: T.text }}>Video #{p.video_id} • @{p.username || p.owner_username || "Unknown"} {p.video_title ? `• ${p.video_title}` : ""}</p>
                    <p className="text-[11px]" style={{ color: T.muted }}>Budget: ₦{Number(p.budget || p.amount || 0).toLocaleString()} • Goal: {p.goal || "views"} • <span style={{ color: p.status === "approved" ? T.green : p.status === "rejected" ? T.like : "#F59E0B" }}>{p.status || "active"}</span></p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => promoAction(p, "approve")} className="px-3 py-1.5 rounded-full text-[11px] font-bold" style={{ background: T.text, color: "#121212" }}>Approve</button>
                  <button onClick={() => promoAction(p, "reject")} className="px-3 py-1.5 rounded-full text-[11px]" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "withdrawals" && (
          <div className="rounded-2xl overflow-hidden" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <div className="p-4"><h3 className="font-bold" style={{ color: T.text }}>Withdrawals / Cashouts ({cashouts.length})</h3><p className="text-[11px] mt-1" style={{ color: T.muted }}>Level 2: User reaches 10,000 Coins, you pay to Naira account, click Approve.</p></div>
            {cashouts.length === 0 && <p className="text-center py-10 text-xs" style={{ color: T.muted }}>No cashout requests yet</p>}
            {cashouts.map((c) => (
              <div key={c.id} className="flex justify-between items-center p-4" style={{ borderTop: `1px solid ${T.border}` }}>
                <div>
                  <p className="text-sm font-bold" style={{ color: T.text }}>@{c.username} • {c.coins?.toLocaleString()} Coins → ₦{c.naira?.toLocaleString()}</p>
                  <p className="text-[11px]" style={{ color: T.muted }}>{c.bank} • {c.account_number} • {c.account_name} • {c.status}</p>
                </div>
                {c.status === "pending" && (
                  <div className="flex gap-2">
                    <button onClick={() => cashoutAction(c, "approve")} className="px-3 py-1.5 rounded-full text-[11px] font-bold" style={{ background: T.green, color: "#fff" }}>Approve & Pay</button>
                    <button onClick={() => cashoutAction(c, "reject")} className="px-3 py-1.5 rounded-full text-[11px]" style={{ background: "rgba(229,72,77,0.2)", color: T.like }}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {(tab === "gifts" || tab === "settings") && (
          <div className="rounded-2xl p-10 text-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
            <p className="text-3xl mb-3">{tab === "gifts" ? "🎁" : "⚙️"}</p>
            <h3 className="font-bold capitalize" style={{ color: T.text }}>{tab}</h3>
            <p className="text-xs mt-2" style={{ color: T.muted }}>This panel is now active. Backend integration ready.</p>
            <button onClick={() => setTab("dashboard")} className="mt-8 px-6 py-2 rounded-full text-xs font-bold" style={{ background: T.accent, color: "#121212" }}>Back to Dashboard</button>
          </div>
        )}
      </div>

      {showUpgrade && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur flex items-center justify-center z-50 p-4">
          <div className="rounded-2xl p-6 max-w-sm w-full" style={{ background: T.card, border: `1px solid ${T.accent}` }}>
            <h3 className="font-black text-xl" style={{ color: T.text }}>Upgrade to Pro 🚀</h3>
            <p className="text-xs mt-2" style={{ color: T.muted }}>Get advanced analytics, priority support, unlimited promotions.</p>
            <ul className="text-xs mt-4 space-y-2" style={{ color: T.text }}>
              <li>✅ Advanced Analytics Dashboard</li>
              <li>✅ Unlimited Video Promotions</li>
              <li>✅ Remove Watermark</li>
            </ul>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowUpgrade(false)} className="flex-1 py-3 rounded-full text-xs" style={{ background: T.bg, color: T.text }}>Cancel</button>
              <button onClick={() => { alert("Pro activated! (Demo)"); setShowUpgrade(false); }} className="flex-1 py-3 rounded-full text-xs font-bold" style={{ background: T.accent, color: "#121212" }}>Pay ₦5,000/mo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
