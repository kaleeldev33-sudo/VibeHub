import { useState, useEffect } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus, UserCheck,
  Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye, Check
} from "lucide-react"

// const API = "http://127.0.0.1:8000"
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";
// --- MATCHED WITH FEED - SAME TOKENS ---
const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  faint: "rgba(255,255,255,0.30)",
  accent: "#7FB3B0",
  like: "#E5484D",
}

// === MATCHED WITH FEED - SAME INITIALS + SAME COLORS ===
const getInitials = (name) => {
  if (!name) return "VH"
  const clean = name.replace("@", "").replace("_", " ").trim()
  if (!clean) return "VH"
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}

// Same color logic as Feed - kaleel always get same color everywhere
const getAvatarColor = (name) => {
  const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"]
  let sum = 0
  for (let c of (name || "?")) sum += c.charCodeAt(0)
  return colors[sum % colors.length]
}

export default function Profile({ user, token, setPage, onLogout, videos: propVideos }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState("videos")
  const [myVideos, setMyVideos] = useState(propVideos || [])
  const [likedVideos, setLikedVideos] = useState([])
  const [savedVideos, setSavedVideos] = useState([])
  const [playingVideo, setPlayingVideo] = useState(null)
  const [profileData, setProfileData] = useState(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showShareToast, setShowShareToast] = useState(false)
  const [editForm, setEditForm] = useState({ username: "", bio: "" })
  const [saving, setSaving] = useState(false)
  const [likedInPlayer, setLikedInPlayer] = useState(false)

  const t = token || localStorage.getItem("token")
  const headers = t ? { Authorization: `Bearer ${t}` } : {}

  useEffect(() => { if (propVideos?.length) setMyVideos(propVideos) }, [propVideos])

  useEffect(() => {
    if (!user) return
    const load = async () => {
      try {
        const r = await axios.get(`${API}/users/${user}`, { headers })
        setProfileData(r.data)
        setEditForm({ username: r.data.username || user, bio: r.data.bio || "" })
        setIsFollowing(!!r.data.is_following)
      } catch {
        try {
          const r2 = await axios.get(`${API}/users/me`, { headers })
          setProfileData(r2.data)
          setEditForm({ username: r2.data.username || user, bio: r2.data.bio || "" })
        } catch {}
      }
      try {
        const res = await axios.get(`${API}/videos/user/${user}`, { headers })
        if (res.data?.length) setMyVideos(res.data)
      } catch {
        try {
          const res2 = await axios.get(`${API}/users/${user}/videos`, { headers })
          if (res2.data) setMyVideos(res2.data)
        } catch {}
      }
      try {
        const l = await axios.get(`${API}/users/${user}/liked`, { headers })
        setLikedVideos(l.data || [])
      } catch {
        try { const l2 = await axios.get(`${API}/videos/liked`, { headers }); setLikedVideos(l2.data || []) } catch {}
      }
      try {
        const s = await axios.get(`${API}/users/${user}/saved`, { headers })
        setSavedVideos(s.data || [])
      } catch {
        try { const s2 = await axios.get(`${API}/videos/saved`, { headers }); setSavedVideos(s2.data || []) } catch {}
      }
    }
    load()
  }, [user, token])

  const displayUser = profileData?.username || user || "VibeHub"
  const handleUser = `@${(displayUser || "vibehub").toLowerCase()}`
  const initials = getInitials(displayUser)
  const avatarColor = getAvatarColor(displayUser)
  const isVerified = profileData?.is_verified ?? true
  const followingCount = profileData?.following_count ?? profileData?.following ?? 891
  const totalLikes = profileData?.total_likes ?? myVideos.reduce((a, v) => a + (v.like_count || v.likes || 0), 0)

  const filteredVideos = tab === "videos" ? myVideos : tab === "liked" ? likedVideos : savedVideos

  const getVideoSrc = (v) => {
    if (!v?.video_url) return ""
    if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url
    return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`
  }

  const handleShare = async () => {
    const link = `${window.location.origin}/profile/${displayUser}`
    try { await navigator.clipboard.writeText(link) } catch { prompt("Copy profile link:", link) }
    setShowShareToast(true); setShowMenu(false)
    setTimeout(() => setShowShareToast(false), 2000)
  }

  const handleFollow = async () => {
    const next = !isFollowing; setIsFollowing(next)
    try { await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers }) }
    catch { try { await axios.post(`${API}/users/${displayUser}/${next ? "follow" : "unfollow"}`, {}, { headers }) } catch {} }
  }

  const saveProfile = async () => {
    setSaving(true)
    try {
      const res = await axios.put(`${API}/users/me`, editForm, { headers })
      setProfileData(prev => ({ ...prev, ...res.data, ...editForm }))
    } catch {
      setProfileData(prev => ({ ...prev, ...editForm }))
    } finally { setSaving(false); setShowEdit(false) }
  }

  const openPlayer = (v) => { setPlayingVideo(v); setLikedInPlayer(!!v.is_liked) }
  const likeInPlayer = async () => {
    const next = !likedInPlayer; setLikedInPlayer(next)
    setPlayingVideo(p => ({ ...p, like_count: (p.like_count || p.likes || 0) + (next ? 1 : -1) }))
    try { await axios.post(`${API}/videos/${playingVideo.id}/like`, {}, { headers }) } catch {}
  }

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>

        {/* TOP BAR */}
        <div className="flex justify-between items-center p-4">
          <button onClick={() => setPage("dashboard")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
            <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>VibeHub</span>
          </div>
          <div className="flex gap-2 relative">
            <button onClick={handleShare} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
            <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
            {showMenu && (
              <div className="absolute right-0 top-11 w-[160px] rounded-[14px] p-2 z-30" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                <button onClick={handleShare} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Copy Profile Link</button>
                <button onClick={() => { setShowMenu(false); setShowEdit(true) }} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Edit Profile</button>
                <button onClick={onLogout} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.like }}>Log Out</button>
              </div>
            )}
          </div>
        </div>

        {showShareToast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> Link copied!</div>}

        <div className="flex flex-col items-center mt-2">
          <div className="relative">
            {/* MATCHED: Now colored like Feed - KA no be grey again */}
            <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: avatarColor }}>
              <span className="font-black text-[32px] tracking-tighter" style={{ color: "#FFFFFF" }}>{initials}</span>
            </div>
            {isVerified && (
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
                <BadgeCheck size={16} style={{ color: "#121212" }} />
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-3">
            <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
            <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
          </div>
          <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
          {profileData?.bio && <p className="text-[13px] mt-1 px-8 text-center" style={{ color: T.muted }}>{profileData.bio}</p>}
        </div>

        {/* STATS */}
        <div className="grid grid-cols-3 mt-6 px-6">
          <div className="text-center">
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
          </div>
          <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{followingCount}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Following</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{totalLikes >= 1000000 ? (totalLikes/1000000).toFixed(1)+"M" : totalLikes >= 1000 ? (totalLikes/1000).toFixed(1)+"k" : totalLikes}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
          </div>
        </div>

        <div className="flex gap-3 justify-center mt-5 px-6">
          <button onClick={() => setShowEdit(true)} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
          <button onClick={handleFollow} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.card, border: `1px solid ${T.border}`, color: isFollowing ? "#121212" : T.text }}>{isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}</button>
        </div>

        <div className="flex gap-2 mt-6 px-3">
          <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
          <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
          <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved</button>
        </div>

        {/* GRID */}
        <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
          {filteredVideos.length === 0 ? (
            <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
              <p>{tab === "videos" ? "No videos yet" : tab === "liked" ? "No liked videos yet" : "No saved videos yet"}</p>
              {tab === "videos" && <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>}
            </div>
          ) : (
            filteredVideos.map((v, i) => (
              <div key={v.id || i} onClick={() => openPlayer(v)} className="relative aspect-[3/4] overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform" style={{ background: T.card }}>
                <video src={getVideoSrc(v)} className="w-full h-full object-cover" muted loop playsInline preload="metadata" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent 50%)" }} />
                <div className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full px-1.5 py-0.5" style={{ background: "rgba(0,0,0,0.6)" }}>
                  <Play size={10} style={{ color: T.text, fill: T.text }} />
                  <span className="text-[10px] font-bold" style={{ color: T.text }}>{v.like_count || v.likes || 0}</span>
                </div>
                {v.is_promoted === 1 && (
                  <div className="absolute top-1 left-1 text-[7px] px-1.5 py-0.5 rounded-full font-bold tracking-wider" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</div>
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.5)" }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}><Play size={16} style={{ color: T.text, fill: T.text }} /></div>
                  <span className="text-[10px] font-bold" style={{ color: T.text }}>Play</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* EDIT MODAL - FIXED: Was accent bg before, now dark like Feed */}
        {showEdit && (
          <div className="fixed inset-0 z-[110] flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowEdit(false)}>
            <div className="w-full max-w-[430px] rounded-t-[24px] p-5" style={{ background: T.card, borderTop: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4"><h3 className="font-bold" style={{ color: T.text }}>Edit Profile</h3><button onClick={() => setShowEdit(false)}><X size={20} style={{ color: T.muted }} /></button></div>
              <label className="text-[11px] font-bold" style={{ color: T.muted }}>USERNAME</label>
              <input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full mt-1 mb-3 px-4 py-3 rounded-[12px] outline-none text-[14px]" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
              <label className="text-[11px] font-bold" style={{ color: T.muted }}>BIO</label>
              <textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} className="w-full mt-1 mb-4 px-4 py-3 rounded-[12px] outline-none text-[14px] h-[80px] resize-none" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
              <button onClick={saveProfile} disabled={saving} className="w-full py-3 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{saving ? "Saving..." : "Save Changes"}</button>
            </div>
          </div>
        )}

        {/* BOTTOM NAV */}
        <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
          <button onClick={() => setPage("dashboard")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
          <button onClick={() => setPage("message")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
          <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
          <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
          <button onClick={() => setPage && setPage("profile")} className="flex flex-col items-center transition" style={{ color: T.text }}><User size={20} /><span className="text-[9px] mt-1">Profile</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
        </div>

        {/* PLAYER - FIXED: Promote now uses navigate, no be setPage */}
        {playingVideo && (
          <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: "#000" }}>
            <div className="flex justify-between items-center p-4 absolute top-0 left-0 right-0 z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)" }}>
              <button onClick={() => setPlayingVideo(null)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}><X size={20} /></button>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
                <span className="font-bold text-[13px]" style={{ color: T.text }}>VibeHub</span>
              </div>
              <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); navigate(`/promote/${id}`) }} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}><Rocket size={16} /></button>
            </div>

            <div className="flex-1 flex items-center justify-center bg-black">
              <video src={getVideoSrc(playingVideo)} className="w-full h-full object-contain max-h-screen" autoPlay loop controls playsInline />
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4" style={{ background: "linear-gradient(to top, #000, rgba(0,0,0,0.7), transparent)" }}>
              <p className="font-bold text-[15px]" style={{ color: T.text }}>@{playingVideo.owner_username || playingVideo.owner?.username || playingVideo.username || "Unknown"}</p>
              <p className="text-[13px] mt-1" style={{ color: "rgba(255,255,255,0.8)" }}>{playingVideo.title || playingVideo.caption || playingVideo.description}</p>
              <div className="flex items-center gap-4 mt-3">
                <button onClick={likeInPlayer} className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Heart size={16} style={{ color: T.like, fill: likedInPlayer ? T.like : "transparent" }} /> {playingVideo.like_count || playingVideo.likes || 0} likes</button>
                <span className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Eye size={14} /> {playingVideo.view_count || 0} views</span>
                {playingVideo.is_promoted === 1 && <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</span>}
              </div>
              <div className="flex gap-3 mt-4">
                <button onClick={() => setPlayingVideo(null)} className="flex-1 rounded-full py-3 font-semibold text-[14px]" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}>Close</button>
                <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); navigate(`/promote/${id}`) }} className="flex-1 rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212" }}><Rocket size={16} /> Promote</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}





// import { useState, useEffect } from "react"
// import axios from "axios"
// import {
//   ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus, UserCheck,
//   Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye, Check
// } from "lucide-react"

// const API = "http://127.0.0.1:8000"

// // --- MATURED TOKENS - SAME AS VIDEO FEED - NO CHANGE ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
// }

// const getInitials = (name) => {
//   if (!name) return "VH"
//   const clean = name.trim()
//   if (!clean) return "VH"
//   const parts = clean.split(/\s+/)
//   if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
//   return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
// }

// export default function Profile({ user, token, setPage, onLogout, videos: propVideos }) {
//   const [tab, setTab] = useState("videos")
//   const [myVideos, setMyVideos] = useState(propVideos || [])
//   const [likedVideos, setLikedVideos] = useState([])
//   const [savedVideos, setSavedVideos] = useState([])
//   const [playingVideo, setPlayingVideo] = useState(null)
//   const [profileData, setProfileData] = useState(null)
//   const [isFollowing, setIsFollowing] = useState(false)
//   const [showEdit, setShowEdit] = useState(false)
//   const [showMenu, setShowMenu] = useState(false)
//   const [showShareToast, setShowShareToast] = useState(false)
//   const [editForm, setEditForm] = useState({ username: "", bio: "" })
//   const [saving, setSaving] = useState(false)
//   const [likedInPlayer, setLikedInPlayer] = useState(false)

//   const t = token || localStorage.getItem("token")
//   const headers = t ? { Authorization: `Bearer ${t}` } : {}

//   // Keep prop videos in sync
//   useEffect(() => { if (propVideos?.length) setMyVideos(propVideos) }, [propVideos])

//   // --- 1. FETCH PROFILE + MY VIDEOS + LIKED + SAVED ---
//   useEffect(() => {
//     if (!user) return
//     const load = async () => {
//       // Profile info - try 3 routes, use first that works
//       try {
//         const r = await axios.get(`${API}/users/${user}`, { headers })
//         setProfileData(r.data)
//         setEditForm({ username: r.data.username || user, bio: r.data.bio || "" })
//         setIsFollowing(!!r.data.is_following)
//       } catch {
//         try {
//           const r2 = await axios.get(`${API}/users/me`, { headers })
//           setProfileData(r2.data)
//           setEditForm({ username: r2.data.username || user, bio: r2.data.bio || "" })
//         } catch {}
//       }

//       // My videos - your original 2 routes
//       try {
//         const res = await axios.get(`${API}/videos/user/${user}`, { headers })
//         if (res.data?.length) setMyVideos(res.data)
//       } catch {
//         try {
//           const res2 = await axios.get(`${API}/users/${user}/videos`, { headers })
//           if (res2.data) setMyVideos(res2.data)
//         } catch {}
//       }

//       // Liked
//       try {
//         const l = await axios.get(`${API}/users/${user}/liked`, { headers })
//         setLikedVideos(l.data || [])
//       } catch {
//         try { const l2 = await axios.get(`${API}/videos/liked`, { headers }); setLikedVideos(l2.data || []) } catch {}
//       }
//       // Saved
//       try {
//         const s = await axios.get(`${API}/users/${user}/saved`, { headers })
//         setSavedVideos(s.data || [])
//       } catch {
//         try { const s2 = await axios.get(`${API}/videos/saved`, { headers }); setSavedVideos(s2.data || []) } catch {}
//       }
//     }
//     load()
//   }, [user, token])

//   const displayUser = profileData?.username || user || "VibeHub"
//   const handleUser = `@${(displayUser || "vibehub").toLowerCase()}`
//   const initials = getInitials(displayUser)
//   const isVerified = profileData?.is_verified ?? true
//   const followingCount = profileData?.following_count ?? profileData?.following ?? 891
//   const totalLikes = profileData?.total_likes ?? myVideos.reduce((a, v) => a + (v.like_count || v.likes || 0), 0)

//   const filteredVideos = tab === "videos" ? myVideos : tab === "liked" ? likedVideos : savedVideos

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return ""
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`
//   }

//   // --- 2. ALL BUTTONS NOW WORK ---
//   const handleShare = async () => {
//     const link = `${window.location.origin}/profile/${displayUser}`
//     try { await navigator.clipboard.writeText(link) } catch { prompt("Copy profile link:", link) }
//     setShowShareToast(true); setShowMenu(false)
//     setTimeout(() => setShowShareToast(false), 2000)
//   }

//   const handleFollow = async () => {
//     const next = !isFollowing; setIsFollowing(next)
//     try { await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers }) }
//     catch { try { await axios.post(`${API}/users/${displayUser}/${next ? "follow" : "unfollow"}`, {}, { headers }) } catch {} }
//   }

//   const saveProfile = async () => {
//     setSaving(true)
//     try {
//       const res = await axios.put(`${API}/users/me`, editForm, { headers })
//       setProfileData(prev => ({ ...prev, ...res.data, ...editForm }))
//     } catch {
//       // Local fallback so UI still updates even if backend route no exist yet
//       setProfileData(prev => ({ ...prev, ...editForm }))
//     } finally { setSaving(false); setShowEdit(false) }
//   }

//   const openPlayer = (v) => { setPlayingVideo(v); setLikedInPlayer(!!v.is_liked) }
//   const likeInPlayer = async () => {
//     const next = !likedInPlayer; setLikedInPlayer(next)
//     setPlayingVideo(p => ({ ...p, like_count: (p.like_count || p.likes || 0) + (next ? 1 : -1) }))
//     try { await axios.post(`${API}/videos/${playingVideo.id}/like`, {}, { headers }) } catch {}
//   }

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>

//         {/* TOP BAR - MATURED */}
//         <div className="flex justify-between items-center p-4">
//           <button onClick={() => setPage("dashboard")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
//           <div className="flex items-center gap-2">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//             <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>VibeHub</span>
//           </div>
//           <div className="flex gap-2 relative">
//             <button onClick={handleShare} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
//             <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
//             {showMenu && (
//               <div className="absolute right-0 top-11 w-[160px] rounded-[14px] p-2 z-30" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <button onClick={handleShare} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Copy Profile Link</button>
//                 <button onClick={() => { setShowMenu(false); setShowEdit(true) }} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Edit Profile</button>
//                 <button onClick={onLogout} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.like }}>Log Out</button>
//               </div>
//             )}
//           </div>
//         </div>

//         {showShareToast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> Link copied!</div>}

//         <div className="flex flex-col items-center mt-2">
//           <div className="relative">
//             <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               <span className="font-black text-[32px] tracking-tighter" style={{ color: T.text }}>{initials}</span>
//             </div>
//             {isVerified && (
//               <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
//                 <BadgeCheck size={16} style={{ color: "#121212" }} />
//               </div>
//             )}
//           </div>
//           <div className="flex items-center gap-1.5 mt-3">
//             <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
//             <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
//           </div>
//           <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
//           {profileData?.bio && <p className="text-[13px] mt-1 px-8 text-center" style={{ color: T.muted }}>{profileData.bio}</p>}
//         </div>

//         {/* STATS - NOW REAL */}
//         <div className="grid grid-cols-3 mt-6 px-6">
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
//           </div>
//           <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{followingCount}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Following</p>
//           </div>
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{totalLikes >= 1000000 ? (totalLikes/1000000).toFixed(1)+"M" : totalLikes >= 1000 ? (totalLikes/1000).toFixed(1)+"k" : totalLikes}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
//           </div>
//         </div>

//         <div className="flex gap-3 justify-center mt-5 px-6">
//           <button onClick={() => setShowEdit(true)} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
//           <button onClick={handleFollow} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.card, border: `1px solid ${T.border}`, color: isFollowing ? "#121212" : T.text }}>{isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}</button>
//         </div>

//         <div className="flex gap-2 mt-6 px-3">
//           <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
//           <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
//           <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved</button>
//         </div>

//         {/* GRID - NOW WORKS FOR ALL 3 TABS */}
//         <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
//           {filteredVideos.length === 0 ? (
//             <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
//               <p>{tab === "videos" ? "No videos yet" : tab === "liked" ? "No liked videos yet" : "No saved videos yet"}</p>
//               {tab === "videos" && <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>}
//             </div>
//           ) : (
//             filteredVideos.map((v, i) => (
//               <div key={v.id || i} onClick={() => openPlayer(v)} className="relative aspect-[3/4] overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform" style={{ background: T.card }}>
//                 <video src={getVideoSrc(v)} className="w-full h-full object-cover" muted loop playsInline preload="metadata" />
//                 <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent 50%)" }} />
//                 <div className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full px-1.5 py-0.5" style={{ background: "rgba(0,0,0,0.6)" }}>
//                   <Play size={10} style={{ color: T.text, fill: T.text }} />
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>{v.like_count || v.likes || 0}</span>
//                 </div>
//                 {v.is_promoted === 1 && (
//                   <div className="absolute top-1 left-1 text-[7px] px-1.5 py-0.5 rounded-full font-bold tracking-wider" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</div>
//                 )}
//                 <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.5)" }}>
//                   <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}><Play size={16} style={{ color: T.text, fill: T.text }} /></div>
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>Play</span>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         {/* EDIT PROFILE MODAL - NEW, SAME STYLE */}
//         {showEdit && (
//           <div className="fixed inset-0 z-[110] flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowEdit(false)}>
//             <div className="w-full max-w-[430px] rounded-t-[24px] p-5" style={{ background: T.accent }} onClick={(e) => e.stopPropagation()}>
//               <div className="flex justify-between items-center mb-4"><h3 className="font-bold" style={{ color: T.text }}>Edit Profile</h3><button onClick={() => setShowEdit(false)}><X size={20} style={{ color: T.muted }} /></button></div>
//               <label className="text-[11px]" style={{ color: T.accent }}>USERNAME</label>
//               <input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full mt-1 mb-3 px-4 py-3 rounded-[12px] outline-none text-[14px]" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <label className="text-[11px]" style={{ color: T.muted }}>BIO</label>
//               <textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} className="w-full mt-1 mb-4 px-4 py-3 rounded-[12px] outline-none text-[14px] h-[80px] resize-none" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <button onClick={saveProfile} disabled={saving} className="w-full py-3 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{saving ? "Saving..." : "Save Changes"}</button>
//             </div>
//           </div>
//         )}

//         {/* BOTTOM NAV - FIXED MESSAGE BUTTON */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => setPage("dashboard")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => setPage("message")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage && setPage("profile")} className="flex flex-col items-center transition" style={{ color: T.text }}><User size={20} /><span className="text-[9px] mt-1">Profile</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//         </div>

//         {/* FULLSCREEN PLAYER - SAME STYLE, LIKE NOW WORKS */}
//         {playingVideo && (
//           <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: "#000" }}>
//             <div className="flex justify-between items-center p-4 absolute top-0 left-0 right-0 z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)" }}>
//               <button onClick={() => setPlayingVideo(null)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}><X size={20} /></button>
//               <div className="flex items-center gap-2">
//                 <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//                 <span className="font-bold text-[13px]" style={{ color: T.text }}>VibeHub</span>
//               </div>
//               <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); setPage(`promote/${id}`) }} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}><Rocket size={16} /></button>
//             </div>

//             <div className="flex-1 flex items-center justify-center bg-black">
//               <video src={getVideoSrc(playingVideo)} className="w-full h-full object-contain max-h-screen" autoPlay loop controls playsInline />
//             </div>

//             <div className="absolute bottom-0 left-0 right-0 p-4" style={{ background: "linear-gradient(to top, #000, rgba(0,0,0,0.7), transparent)" }}>
//               <p className="font-bold text-[15px]" style={{ color: T.text }}>@{playingVideo.owner_username || playingVideo.owner?.username || playingVideo.username || "Unknown"}</p>
//               <p className="text-[13px] mt-1" style={{ color: "rgba(255,255,255,0.8)" }}>{playingVideo.title || playingVideo.caption || playingVideo.description}</p>
//               <div className="flex items-center gap-4 mt-3">
//                 <button onClick={likeInPlayer} className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Heart size={16} style={{ color: T.like, fill: likedInPlayer ? T.like : "transparent" }} /> {playingVideo.like_count || playingVideo.likes || 0} likes</button>
//                 <span className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Eye size={14} /> {playingVideo.view_count || 0} views</span>
//                 {playingVideo.is_promoted === 1 && <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</span>}
//               </div>
//               <div className="flex gap-3 mt-4">
//                 <button onClick={() => setPlayingVideo(null)} className="flex-1 rounded-full py-3 font-semibold text-[14px]" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}>Close</button>
//                 <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); setPage(`promote/${id}`) }} className="flex-1 rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212" }}><Rocket size={16} /> Promote</button>
//               </div>
//             </div>
//           </div>
//         )}

//       </div>
//     </div>
//   )
// }



// import { useState, useEffect } from "react"
// import axios from "axios"
// import {
//   ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus, UserCheck,
//   Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye, Check
// } from "lucide-react"

// const API = "http://127.0.0.1:8000"

// // --- MATURED TOKENS - SAME AS VIDEO FEED - NO CHANGE ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
// }

// const getInitials = (name) => {
//   if (!name) return "VH"
//   const clean = name.trim()
//   if (!clean) return "VH"
//   const parts = clean.split(/\s+/)
//   if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
//   return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
// }

// export default function Profile({ user, token, setPage, onLogout, videos: propVideos }) {
//   const [tab, setTab] = useState("videos")
//   const [myVideos, setMyVideos] = useState(propVideos || [])
//   const [likedVideos, setLikedVideos] = useState([])
//   const [savedVideos, setSavedVideos] = useState([])
//   const [playingVideo, setPlayingVideo] = useState(null)
//   const [profileData, setProfileData] = useState(null)
//   const [isFollowing, setIsFollowing] = useState(false)
//   const [showEdit, setShowEdit] = useState(false)
//   const [showMenu, setShowMenu] = useState(false)
//   const [showShareToast, setShowShareToast] = useState(false)
//   const [editForm, setEditForm] = useState({ username: "", bio: "" })
//   const [saving, setSaving] = useState(false)
//   const [likedInPlayer, setLikedInPlayer] = useState(false)

//   const t = token || localStorage.getItem("token")
//   const headers = t ? { Authorization: `Bearer ${t}` } : {}

//   // Keep prop videos in sync
//   useEffect(() => { if (propVideos?.length) setMyVideos(propVideos) }, [propVideos])

//   // --- 1. FETCH PROFILE + MY VIDEOS + LIKED + SAVED ---
//   useEffect(() => {
//     if (!user) return
//     const load = async () => {
//       // Profile info - try 3 routes, use first that works
//       try {
//         const r = await axios.get(`${API}/users/${user}`, { headers })
//         setProfileData(r.data)
//         setEditForm({ username: r.data.username || user, bio: r.data.bio || "" })
//         setIsFollowing(!!r.data.is_following)
//       } catch {
//         try {
//           const r2 = await axios.get(`${API}/users/me`, { headers })
//           setProfileData(r2.data)
//           setEditForm({ username: r2.data.username || user, bio: r2.data.bio || "" })
//         } catch {}
//       }

//       // My videos - your original 2 routes
//       try {
//         const res = await axios.get(`${API}/videos/user/${user}`, { headers })
//         if (res.data?.length) setMyVideos(res.data)
//       } catch {
//         try {
//           const res2 = await axios.get(`${API}/users/${user}/videos`, { headers })
//           if (res2.data) setMyVideos(res2.data)
//         } catch {}
//       }

//       // Liked
//       try {
//         const l = await axios.get(`${API}/users/${user}/liked`, { headers })
//         setLikedVideos(l.data || [])
//       } catch {
//         try { const l2 = await axios.get(`${API}/videos/liked`, { headers }); setLikedVideos(l2.data || []) } catch {}
//       }
//       // Saved
//       try {
//         const s = await axios.get(`${API}/users/${user}/saved`, { headers })
//         setSavedVideos(s.data || [])
//       } catch {
//         try { const s2 = await axios.get(`${API}/videos/saved`, { headers }); setSavedVideos(s2.data || []) } catch {}
//       }
//     }
//     load()
//   }, [user, token])

//   const displayUser = profileData?.username || user || "VibeHub"
//   const handleUser = `@${(displayUser || "vibehub").toLowerCase()}`
//   const initials = getInitials(displayUser)
//   const isVerified = profileData?.is_verified ?? true
//   const followingCount = profileData?.following_count ?? profileData?.following ?? 891
//   const totalLikes = profileData?.total_likes ?? myVideos.reduce((a, v) => a + (v.like_count || v.likes || 0), 0)

//   const filteredVideos = tab === "videos" ? myVideos : tab === "liked" ? likedVideos : savedVideos

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return ""
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`
//   }

//   // --- 2. ALL BUTTONS NOW WORK ---
//   const handleShare = async () => {
//     const link = `${window.location.origin}/profile/${displayUser}`
//     try { await navigator.clipboard.writeText(link) } catch { prompt("Copy profile link:", link) }
//     setShowShareToast(true); setShowMenu(false)
//     setTimeout(() => setShowShareToast(false), 2000)
//   }

//   const handleFollow = async () => {
//     const next = !isFollowing; setIsFollowing(next)
//     try { await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers }) }
//     catch { try { await axios.post(`${API}/users/${displayUser}/${next ? "follow" : "unfollow"}`, {}, { headers }) } catch {} }
//   }

//   const saveProfile = async () => {
//     setSaving(true)
//     try {
//       const res = await axios.put(`${API}/users/me`, editForm, { headers })
//       setProfileData(prev => ({ ...prev, ...res.data, ...editForm }))
//     } catch {
//       // Local fallback so UI still updates even if backend route no exist yet
//       setProfileData(prev => ({ ...prev, ...editForm }))
//     } finally { setSaving(false); setShowEdit(false) }
//   }

//   const openPlayer = (v) => { setPlayingVideo(v); setLikedInPlayer(!!v.is_liked) }
//   const likeInPlayer = async () => {
//     const next = !likedInPlayer; setLikedInPlayer(next)
//     setPlayingVideo(p => ({ ...p, like_count: (p.like_count || p.likes || 0) + (next ? 1 : -1) }))
//     try { await axios.post(`${API}/videos/${playingVideo.id}/like`, {}, { headers }) } catch {}
//   }

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>

//         {/* TOP BAR - MATURED */}
//         <div className="flex justify-between items-center p-4">
//           <button onClick={() => setPage("dashboard")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
//           <div className="flex items-center gap-2">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//             <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>VibeHub</span>
//           </div>
//           <div className="flex gap-2 relative">
//             <button onClick={handleShare} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
//             <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
//             {showMenu && (
//               <div className="absolute right-0 top-11 w-[160px] rounded-[14px] p-2 z-30" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <button onClick={handleShare} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Copy Profile Link</button>
//                 <button onClick={() => { setShowMenu(false); setShowEdit(true) }} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Edit Profile</button>
//                 <button onClick={onLogout} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.like }}>Log Out</button>
//               </div>
//             )}
//           </div>
//         </div>

//         {showShareToast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> Link copied!</div>}

//         <div className="flex flex-col items-center mt-2">
//           <div className="relative">
//             <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               <span className="font-black text-[32px] tracking-tighter" style={{ color: T.text }}>{initials}</span>
//             </div>
//             {isVerified && (
//               <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
//                 <BadgeCheck size={16} style={{ color: "#121212" }} />
//               </div>
//             )}
//           </div>
//           <div className="flex items-center gap-1.5 mt-3">
//             <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
//             <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
//           </div>
//           <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
//           {profileData?.bio && <p className="text-[13px] mt-1 px-8 text-center" style={{ color: T.muted }}>{profileData.bio}</p>}
//         </div>

//         {/* STATS - NOW REAL */}
//         <div className="grid grid-cols-3 mt-6 px-6">
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
//           </div>
//           <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{followingCount}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Following</p>
//           </div>
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{totalLikes >= 1000000 ? (totalLikes/1000000).toFixed(1)+"M" : totalLikes >= 1000 ? (totalLikes/1000).toFixed(1)+"k" : totalLikes}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
//           </div>
//         </div>

//         <div className="flex gap-3 justify-center mt-5 px-6">
//           <button onClick={() => setShowEdit(true)} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
//           <button onClick={handleFollow} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.card, border: `1px solid ${T.border}`, color: isFollowing ? "#121212" : T.text }}>{isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}</button>
//         </div>

//         <div className="flex gap-2 mt-6 px-3">
//           <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
//           <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
//           <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved</button>
//         </div>

//         {/* GRID - NOW WORKS FOR ALL 3 TABS */}
//         <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
//           {filteredVideos.length === 0 ? (
//             <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
//               <p>{tab === "videos" ? "No videos yet" : tab === "liked" ? "No liked videos yet" : "No saved videos yet"}</p>
//               {tab === "videos" && <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>}
//             </div>
//           ) : (
//             filteredVideos.map((v, i) => (
//               <div key={v.id || i} onClick={() => openPlayer(v)} className="relative aspect-[3/4] overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform" style={{ background: T.card }}>
//                 <video src={getVideoSrc(v)} className="w-full h-full object-cover" muted loop playsInline preload="metadata" />
//                 <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent 50%)" }} />
//                 <div className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full px-1.5 py-0.5" style={{ background: "rgba(0,0,0,0.6)" }}>
//                   <Play size={10} style={{ color: T.text, fill: T.text }} />
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>{v.like_count || v.likes || 0}</span>
//                 </div>
//                 {v.is_promoted === 1 && (
//                   <div className="absolute top-1 left-1 text-[7px] px-1.5 py-0.5 rounded-full font-bold tracking-wider" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</div>
//                 )}
//                 <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.5)" }}>
//                   <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}><Play size={16} style={{ color: T.text, fill: T.text }} /></div>
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>Play</span>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         {/* EDIT PROFILE MODAL - NEW, SAME STYLE */}
//         {showEdit && (
//           <div className="fixed inset-0 z-[110] flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowEdit(false)}>
//             <div className="w-full max-w-[430px] rounded-t-[24px] p-5" style={{ background: T.card }} onClick={(e) => e.stopPropagation()}>
//               <div className="flex justify-between items-center mb-4"><h3 className="font-bold" style={{ color: T.text }}>Edit Profile</h3><button onClick={() => setShowEdit(false)}><X size={20} style={{ color: T.muted }} /></button></div>
//               <label className="text-[11px]" style={{ color: T.muted }}>USERNAME</label>
//               <input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full mt-1 mb-3 px-4 py-3 rounded-[12px] outline-none text-[14px]" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <label className="text-[11px]" style={{ color: T.muted }}>BIO</label>
//               <textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} className="w-full mt-1 mb-4 px-4 py-3 rounded-[12px] outline-none text-[14px] h-[80px] resize-none" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <button onClick={saveProfile} disabled={saving} className="w-full py-3 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{saving ? "Saving..." : "Save Changes"}</button>
//             </div>
//           </div>
//         )}

//         {/* BOTTOM NAV - FIXED MESSAGE BUTTON */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => setPage("dashboard")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => setPage("message")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage && setPage("profile")} className="flex flex-col items-center transition" style={{ color: T.text }}><User size={20} /><span className="text-[9px] mt-1">Profile</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//         </div>

//         {/* FULLSCREEN PLAYER - SAME STYLE, LIKE NOW WORKS */}
//         {playingVideo && (
//           <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: "#000" }}>
//             <div className="flex justify-between items-center p-4 absolute top-0 left-0 right-0 z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)" }}>
//               <button onClick={() => setPlayingVideo(null)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}><X size={20} /></button>
//               <div className="flex items-center gap-2">
//                 <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//                 <span className="font-bold text-[13px]" style={{ color: T.text }}>VibeHub</span>
//               </div>
//               <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); setPage(`promote/${id}`) }} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}><Rocket size={16} /></button>
//             </div>

//             <div className="flex-1 flex items-center justify-center bg-black">
//               <video src={getVideoSrc(playingVideo)} className="w-full h-full object-contain max-h-screen" autoPlay loop controls playsInline />
//             </div>

//             <div className="absolute bottom-0 left-0 right-0 p-4" style={{ background: "linear-gradient(to top, #000, rgba(0,0,0,0.7), transparent)" }}>
//               <p className="font-bold text-[15px]" style={{ color: T.text }}>@{playingVideo.owner?.username || playingVideo.username || user}</p>
//               <p className="text-[13px] mt-1" style={{ color: "rgba(255,255,255,0.8)" }}>{playingVideo.title || playingVideo.caption || playingVideo.description}</p>
//               <div className="flex items-center gap-4 mt-3">
//                 <button onClick={likeInPlayer} className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Heart size={16} style={{ color: T.like, fill: likedInPlayer ? T.like : "transparent" }} /> {playingVideo.like_count || playingVideo.likes || 0} likes</button>
//                 <span className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Eye size={14} /> {playingVideo.view_count || 0} views</span>
//                 {playingVideo.is_promoted === 1 && <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</span>}
//               </div>
//               <div className="flex gap-3 mt-4">
//                 <button onClick={() => setPlayingVideo(null)} className="flex-1 rounded-full py-3 font-semibold text-[14px]" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}>Close</button>
//                 <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); setPage(`promote/${id}`) }} className="flex-1 rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212" }}><Rocket size={16} /> Promote</button>
//               </div>
//             </div>
//           </div>
//         )}

//       </div>
//     </div>
//   )
// }
// import { useState, useEffect } from "react"
// import axios from "axios"
// import {
//   ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus,
//   Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye
// } from "lucide-react"

// const API = "http://127.0.0.1:8000"

// // --- MATURED TOKENS - SAME AS VIDEO FEED ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
// }

// const getInitials = (name) => {
//   if (!name) return "VH"
//   const clean = name.trim()
//   if (!clean) return "VH"
//   const parts = clean.split(/\s+/)
//   if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
//   return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
// }

// export default function Profile({ user, token, setPage, onLogout, videos: propVideos }) {
//   const [tab, setTab] = useState("videos")
//   const [myVideos, setMyVideos] = useState(propVideos || [])
//   const [playingVideo, setPlayingVideo] = useState(null)
//   const [isVerified] = useState(true)

//   useEffect(() => {
//     setMyVideos(propVideos || [])
//   }, [propVideos])

//   useEffect(() => {
//     const fetchMyVideos = async () => {
//       const t = token || localStorage.getItem("token")
//       try {
//         const res = await axios.get(`${API}/videos/user/${user}`, {
//           headers: t ? { Authorization: `Bearer ${t}` } : {}
//         })
//         if (res.data && res.data.length > 0) {
//           setMyVideos(res.data)
//         }
//       } catch (err) {
//         console.log("First route failed, trying second", err)
//         try {
//           const res2 = await axios.get(`${API}/users/${user}/videos`, {
//             headers: t ? { Authorization: `Bearer ${t}` } : {}
//           })
//           if (res2.data) setMyVideos(res2.data)
//         } catch (e) {
//           console.log("Both routes failed", e)
//         }
//       }
//     }
//     if (user) fetchMyVideos()
//   }, [user, token])

//   const displayUser = user || "VibeHub"
//   const handleUser = `@${(user || "vibehub").toLowerCase()}`
//   const initials = getInitials(displayUser)
//   const filteredVideos = tab === "videos" ? myVideos : []

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return ""
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`
//   }

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>

//         {/* TOP BAR - MATURED */}
//         <div className="flex justify-between items-center p-4">
//           <button onClick={() => setPage("dashboard")} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
//           <div className="flex items-center gap-2">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//             <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>VibeHub</span>
//           </div>
//           <div className="flex gap-2">
//             <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
//             <button onClick={onLogout} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
//           </div>
//         </div>

//         <div className="flex flex-col items-center mt-2">
//           <div className="relative">
//  <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               <span className="font-black text-[32px] tracking-tighter" style={{ color: T.text }}>{initials}</span>
//             </div>
//             {isVerified && (
//               <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
//                 <BadgeCheck size={16} style={{ color: "#121212" }} />
//               </div>
//             )}
//           </div>
//           <div className="flex items-center gap-1.5 mt-3">
//             <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
//             <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
//           </div>
//           <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
//         </div>

//         <div className="grid grid-cols-3 mt-6 px-6">
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
//           </div>
//           <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>891</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Following</p>
//           </div>
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>2.1M</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
//           </div>
//         </div>

//         <div className="flex gap-3 justify-center mt-5 px-6">
//           <button className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
//           <button className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><UserPlus size={18} /></button>
//         </div>

//         <div className="flex gap-2 mt-6 px-3">
//           <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
//           <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
//           <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved</button>
//         </div>

//         {/* GRID */}
//         <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
//           {filteredVideos.length === 0 ? (
//             <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
//               <p>No videos yet</p>
//               <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>
// </div>
//           ) : (
//             filteredVideos.map((v, i) => (
//               <div key={v.id || i} onClick={() => setPlayingVideo(v)} className="relative aspect-[3/4] overflow-hidden group cursor-pointer active:scale-[0.98] transition-transform" style={{ background: T.card }}>
//                 <video src={getVideoSrc(v)} className="w-full h-full object-cover" muted loop playsInline preload="metadata" />
//                 <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent 50%)" }} />
//                 <div className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full px-1.5 py-0.5" style={{ background: "rgba(0,0,0,0.6)" }}>
//                   <Play size={10} style={{ color: T.text, fill: T.text }} />
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>{v.like_count || v.likes || 0}</span>
//                 </div>
//                 {v.is_promoted === 1 && (
//                   <div className="absolute top-1 left-1 text-[7px] px-1.5 py-0.5 rounded-full font-bold tracking-wider" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</div>
//                 )}
//                 <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.5)" }}>
//                   <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}><Play size={16} style={{ color: T.text, fill: T.text }} /></div>
//                   <span className="text-[10px] font-bold" style={{ color: T.text }}>Play</span>
//                 </div>
//               </div>
//             ))
//           )}
//         </div>

//         {/* BOTTOM NAV - MATURED, SAME AS VIDEO FEED */}
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={() => setPage("dashboard")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage && setPage("profile")} className="flex flex-col items-center transition" style={{ color: T.text }}><User size={20} /><span className="text-[9px] mt-1">Profile</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} /></button>
//         </div>

//         {/* FULLSCREEN PLAYER - MATURED */}
//         {playingVideo && (
//           <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: "#000" }}>
//             <div className="flex justify-between items-center p-4 absolute top-0 left-0 right-0 z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)" }}>
//               <button onClick={() => setPlayingVideo(null)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}><X size={20} /></button>
// <div className="flex items-center gap-2">
//                 <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//                 <span className="font-bold text-[13px]" style={{ color: T.text }}>VibeHub</span>
//               </div>
//               <button onClick={() => { setPlayingVideo(null); window.location.href = `/promote/${playingVideo.id}` }} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}><Rocket size={16} /></button>
//             </div>

//             <div className="flex-1 flex items-center justify-center bg-black">
//               <video src={getVideoSrc(playingVideo)} className="w-full h-full object-contain max-h-screen" autoPlay loop controls playsInline />
//             </div>

//             <div className="absolute bottom-0 left-0 right-0 p-4" style={{ background: "linear-gradient(to top, #000, rgba(0,0,0,0.7), transparent)" }}>
//               <p className="font-bold text-[15px]" style={{ color: T.text }}>@{playingVideo.owner?.username || playingVideo.username || user}</p>
//               <p className="text-[13px] mt-1" style={{ color: "rgba(255,255,255,0.8)" }}>{playingVideo.title || playingVideo.caption ||  playingVideo.description}</p>
//               <div className="flex items-center gap-4 mt-3">
//                 <span className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Heart size={14} style={{ color: T.like, fill: T.like }} /> {playingVideo.like_count || playingVideo.likes || 0} likes</span>
//                 <span className="flex items-center gap-1 text-[12px]" style={{ color: "rgba(255,255,255,0.8)" }}><Eye size={14} /> {playingVideo.view_count || 0} views</span>
//                 {playingVideo.is_promoted === 1 && <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</span>}
//               </div>
//               <div className="flex gap-3 mt-4">
//                 <button onClick={() => setPlayingVideo(null)} className="flex-1 rounded-full py-3 font-semibold text-[14px]" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}>Close</button>
//                 <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); window.location.href =`/promote/${id}`}} className="flex-1 rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212" }}><Rocket size={16} /> Promote</button>
//               </div>
//             </div>
//           </div>
//         )}

//       </div>
//     </div>
//   )
// }