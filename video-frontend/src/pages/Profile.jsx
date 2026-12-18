// import { useState, useEffect, useRef } from "react"
// import axios from "axios"
import { useState, useEffect, useRef } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus, UserCheck,
  Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye, Check, Camera
} from "lucide-react"

const API = "https://vibehub-cdvr.onrender.com"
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

const getInitials = (name) => {
  if (!name) return "VH"
  const clean = String(name).replace("@", "").replace("_", " ").trim()
  if (!clean) return "VH"
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}

const getAvatarColor = (name) => {
  const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"]
  let sum = 0
  for (let c of (name || "?")) sum += c.charCodeAt(0)
  return colors[sum % colors.length]
}

const normalizeAvatar = (url) => {
  if (!url) return ""
  if (url.startsWith("blob:")) return ""
  if (url.startsWith("http") || url.startsWith("data:")) return url
  return `${API}${url.startsWith("/") ? "" : "/"}${url}`
}
const getAvatarKey = (username) => `vibehub_avatar_${String(username || "you").toLowerCase()}`
const getStoredAvatar = (username) => {
  const v = localStorage.getItem(getAvatarKey(username)) || ""
  if (v.startsWith("blob:")) return ""
  return v
}

export default function Profile({ user, token, setPage, onLogout, videos: propVideos, profileUsername, onBack }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState("videos")
  const [myVideos, setMyVideos] = useState(propVideos || [])
  const [likedVideos, setLikedVideos] = useState([])
  const [savedVideos, setSavedVideos] = useState([])
  const [playingVideo, setPlayingVideo] = useState(null)
  const [profileData, setProfileData] = useState(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [showEdit, setShowEdit] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showShareToast, setShowShareToast] = useState(false)
  const [editForm, setEditForm] = useState({ username: "", bio: "" })
  const [saving, setSaving] = useState(false)
  const [likedInPlayer, setLikedInPlayer] = useState(false)
  const [savedInPlayer, setSavedInPlayer] = useState(false)
  const [toast, setToast] = useState("")

  const t = token || localStorage.getItem("token")
  const headers = t ? { Authorization: `Bearer ${t}` } : {}
  const loggedUser = user || localStorage.getItem("username") || "you"
  const viewingUser = profileUsername || user || loggedUser
  const isOwnProfile = String(viewingUser).toLowerCase() === String(loggedUser).toLowerCase()

  const [avatarUrl, setAvatarUrl] = useState(() => getStoredAvatar(viewingUser))
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const avatarFileRef = useRef(null)
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500) }

  useEffect(() => {
    setAvatarUrl(getStoredAvatar(viewingUser))
    setIsFollowing(false)
    setProfileData(null)
    setTab("videos")
    setFollowersCount(0)
    setFollowingCount(0)
  }, [viewingUser])

  useEffect(() => { if (propVideos?.length && isOwnProfile) setMyVideos(propVideos) }, [propVideos, isOwnProfile])

  const loadSavedFromLocal = (allVideos) => {
    try {
      const savedMap = JSON.parse(localStorage.getItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_saved") || "{}")
      const savedIds = Object.keys(savedMap).filter(k => savedMap[k]).map(id => String(id))
      if (savedIds.length === 0) return []
      const pool = [...(allVideos || []), ...(propVideos || []), ...myVideos]
      const uniq = {}
      pool.forEach(v => { if (v?.id) uniq[String(v.id)] = v })
      return savedIds.map(id => uniq[id]).filter(Boolean)
    } catch { return [] }
  }

  useEffect(() => {
    if (!viewingUser) return
    const load = async () => {
      try {
        let r
        if (isOwnProfile) {
          try { r = await axios.get(`${API}/users/me`, { headers }) } catch { r = await axios.get(`${API}/users/${viewingUser}`, { headers }) }
        } else {
          r = await axios.get(`${API}/users/${viewingUser}`, { headers })
        }
        setProfileData(r.data)
        setEditForm({ username: r.data.username || viewingUser, bio: r.data.bio || localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || "" })
        setIsFollowing(!!r.data.is_following)
        setFollowersCount(r.data.followers_count ?? r.data.followers ?? 0)
        setFollowingCount(r.data.following_count ?? r.data.following ?? 0)
        const av = r.data.avatar_url || r.data.profile_pic || r.data.avatar
        if (av) {
          const full = normalizeAvatar(av)
          if (full) {
            setAvatarUrl(full)
            localStorage.setItem(getAvatarKey(viewingUser), full)
            if (isOwnProfile) localStorage.setItem("vibehub_avatar", full)
          }
        } else {
          const local = getStoredAvatar(viewingUser)
          if (local) setAvatarUrl(local)
          else setAvatarUrl("")
        }
      } catch {
        const local = getStoredAvatar(viewingUser)
        if (local) setAvatarUrl(local)
        setEditForm({ username: viewingUser, bio: localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || "" })
        setProfileData(prev => prev || { username: viewingUser, bio: "" })
      }
      try {
        const res = await axios.get(`${API}/videos/user/${viewingUser}`, { headers })
        if (res.data?.length) setMyVideos(res.data)
        else if (!isOwnProfile) setMyVideos([])
      } catch {
        try { const res2 = await axios.get(`${API}/users/${viewingUser}/videos`, { headers }); if (res2.data) setMyVideos(res2.data) } catch { if (!isOwnProfile) setMyVideos([]) }
      }
      try {
        const l = await axios.get(`${API}/users/${viewingUser}/liked`, { headers })
        setLikedVideos(l.data || [])
      } catch {
        try { const l2 = await axios.get(`${API}/videos/liked`, { headers }); setLikedVideos(l2.data || []) } catch {}
      }
      if (isOwnProfile) {
        let backendSaved = []
        try {
          const s = await axios.get(`${API}/users/${viewingUser}/saved`, { headers })
          backendSaved = s.data || []
        } catch {
          try { const s2 = await axios.get(`${API}/videos/saved`, { headers }); backendSaved = s2.data || [] } catch {}
        }
        if (backendSaved.length > 0) setSavedVideos(backendSaved)
        else {
          try {
            const all = await axios.get(`${API}/videos/feed`)
            const localSaved = loadSavedFromLocal(all.data || [])
            if (localSaved.length > 0) setSavedVideos(localSaved)
            else setSavedVideos(loadSavedFromLocal(propVideos || []))
          } catch { setSavedVideos(loadSavedFromLocal(propVideos || [])) }
        }
      } else {
        setSavedVideos([])
      }
    }
    load()
    // eslint-disable-next-line
  }, [viewingUser, token, isOwnProfile])

  useEffect(() => {
    if (tab !== "saved" || !isOwnProfile) return
    const local = loadSavedFromLocal(propVideos || [])
    if (local.length > 0) {
      setSavedVideos(prev => {
        const ids = new Set(prev.map(v => String(v.id)))
        const merged = [...prev]
        local.forEach(v => { if (!ids.has(String(v.id))) merged.push(v) })
        return merged
      })
    }
    // eslint-disable-next-line
  }, [tab])

  const displayUser = profileData?.username || viewingUser || "VibeHub"
  const handleUser = `@${(displayUser || "vibehub").toLowerCase()}`
  const initials = getInitials(displayUser)
  const avatarColor = getAvatarColor(displayUser)
  const isVerified = profileData?.is_verified ?? true
  const bioText = profileData?.bio || editForm.bio || localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || ""
  const likesFromVideos = myVideos.reduce((a, v) => a + (v.like_count || v.likes || 0), 0)
  const backendLikes = profileData?.total_likes ?? 0
  const totalLikes = Math.max(Number(backendLikes) || 0, likesFromVideos)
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

  const handleAvatarPick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!isOwnProfile) return showToast("You fit only change your own DP")
    if (file.size > 5 * 1024 * 1024) return showToast("Pic too big - use under 5MB")
    if (!file.type.startsWith("image/")) return showToast("Please pick image file")
    setUploadingAvatar(true)
    const preview = URL.createObjectURL(file)
    const oldAvatar = avatarUrl
    setAvatarUrl(preview)
    try {
      if (!t) throw new Error("No token")
      const form = new FormData()
      form.append("file", file)
      form.append("avatar", file)
      const res = await axios.post(`${API}/users/me/avatar`, form, { headers: { Authorization: `Bearer ${t}` } })
      const backendUrl = res.data?.avatar_url || res.data?.profile_pic || res.data?.avatar
      if (backendUrl) {
        const full = normalizeAvatar(backendUrl)
        URL.revokeObjectURL(preview)
        setAvatarUrl(full)
        localStorage.setItem(getAvatarKey(loggedUser), full)
        localStorage.setItem("vibehub_avatar", full)
        localStorage.setItem("vibehub_avatar_user", String(loggedUser).toLowerCase())
        window.dispatchEvent(new Event("storage"))
        showToast("DP saved ✓ - go stay after logout")
      } else {
        showToast("DP uploaded, but backend no return URL - check main.py")
        setAvatarUrl(oldAvatar)
        URL.revokeObjectURL(preview)
      }
    } catch (err) {
      console.log("avatar upload failed", err.response?.data || err.message)
      setAvatarUrl(oldAvatar)
      URL.revokeObjectURL(preview)
      if (err.response?.status === 404) showToast("Backend avatar endpoint missing - add POST /users/me/avatar for main.py")
      else if (err.response?.status === 413) showToast("Pic too big for server - try smaller pic")
      else showToast("DP upload failed - " + (err.response?.data?.detail || "check backend"))
    } finally {
      setUploadingAvatar(false)
      if (avatarFileRef.current) avatarFileRef.current.value = ""
    }
  }

  const handleFollow = async () => {
    if (isOwnProfile) {
      setShowEdit(true)
      return
    }
    const next = !isFollowing
    setIsFollowing(next)
    setFollowersCount(c => Math.max(0, c + (next ? 1 : -1)))
    setProfileData(prev => prev ? { ...prev, followers_count: Math.max(0, (prev.followers_count ?? 0) + (next ? 1 : -1)), is_following: next } : prev)
    try {
      const key = `vibehub_following_${String(loggedUser).toLowerCase()}`
      const map = JSON.parse(localStorage.getItem(key) || "{}")
      if (next) map[String(displayUser).toLowerCase()] = true; else delete map[String(displayUser).toLowerCase()]
      localStorage.setItem(key, JSON.stringify(map))
    } catch {}
    try {
      let res
      if (next) {
        res = await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers })
      } else {
        try {
          res = await axios.delete(`${API}/users/${displayUser}/follow`, { headers })
        } catch { res = await axios.post(`${API}/users/${displayUser}/unfollow`, {}, { headers }) }
      }
      if (res.data?.followers_count !== undefined) setFollowersCount(res.data.followers_count)
      if (res.data?.is_following !== undefined) setIsFollowing(res.data.is_following)
      showToast(next ? "Following ✓ - saved for backend" : "Unfollowed")
    } catch (e) {
      setIsFollowing(!next)
      setFollowersCount(c => Math.max(0, c + (next ? -1 : 1)))
      try {
        const key = `vibehub_following_${String(loggedUser).toLowerCase()}`
        const map = JSON.parse(localStorage.getItem(key) || "{}")
        if (next) delete map[String(displayUser).toLowerCase()]
        else map[String(displayUser).toLowerCase()] = true
        localStorage.setItem(key, JSON.stringify(map))
      } catch {}
      if (e.response?.status === 404) showToast("Backend 404 - /users/" + displayUser + "/follow not found - check main.py")
      else if (e.response?.status === 401) showToast("401 - Login again, token expire")
      else if (e.response?.status === 400) showToast("Can't follow yourself")
      else showToast("Follow failed: " + (e.response?.data?.detail || e.message))
    }
  }

  const saveProfile = async () => {
    setSaving(true)
    try {
      localStorage.setItem(`vibehub_bio_${String(loggedUser).toLowerCase()}`, editForm.bio || "")
      localStorage.setItem("username", editForm.username || displayUser)
      setProfileData(prev => ({ ...prev, ...editForm }))
      let savedBackend = false
      try { const res = await axios.put(`${API}/users/me`, editForm, { headers }); setProfileData(prev => ({ ...prev, ...res.data, ...editForm })); savedBackend = true } catch {}
      if (!savedBackend) {
        try { const res2 = await axios.patch(`${API}/users/me`, editForm, { headers }); setProfileData(prev => ({ ...prev, ...res2.data, ...editForm })) } catch {}
      }
      showToast("Profile saved ✓")
    } catch {
      setProfileData(prev => ({ ...prev, ...editForm }))
      showToast("Profile saved ✓")
    } finally { setSaving(false); setShowEdit(false) }
  }

  const openPlayer = (v) => {
    setPlayingVideo(v)
    setLikedInPlayer(!!v.is_liked)
    try {
      const savedMap = JSON.parse(localStorage.getItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_saved") || "{}")
      setSavedInPlayer(!!savedMap[v.id])
    } catch { setSavedInPlayer(false) }
  }
  const likeInPlayer = async () => {
    const next = !likedInPlayer; setLikedInPlayer(next)
    setPlayingVideo(p => ({ ...p, like_count: (p.like_count || p.likes || 0) + (next ? 1 : -1) }))
    setMyVideos(prev => prev.map(x => x.id === playingVideo.id ? { ...x, like_count: (x.like_count || x.likes || 0) + (next ? 1 : -1) } : x))
    try { await axios.post(`${API}/videos/${playingVideo.id}/like`, {}, { headers }) } catch {}
  }
  const saveInPlayer = async () => {
    if (!playingVideo) return
    const next = !savedInPlayer; setSavedInPlayer(next)
    try {
      const key = `vibehub_saved_${String(loggedUser).toLowerCase()}`
      const savedMap = JSON.parse(localStorage.getItem(key) || localStorage.getItem("vibehub_saved") || "{}")
      if (next) savedMap[playingVideo.id] = true; else delete savedMap[playingVideo.id]
      localStorage.setItem(key, JSON.stringify(savedMap))
      localStorage.setItem("vibehub_saved", JSON.stringify(savedMap))
    } catch {}
    if (next) setSavedVideos(prev => prev.find(v => String(v.id) === String(playingVideo.id)) ? prev : [...prev, playingVideo])
    else setSavedVideos(prev => prev.filter(v => String(v.id) !== String(playingVideo.id)))
    try {
      if (next) await axios.post(`${API}/videos/${playingVideo.id}/save`, {}, { headers })
      else { try { await axios.delete(`${API}/videos/${playingVideo.id}/save`, { headers }) } catch { await axios.post(`${API}/videos/${playingVideo.id}/unsave`, {}, { headers }) } }
    } catch {}
  }

  const handleBack = () => {
    if (onBack) onBack()
    setPage("dashboard")
  }

  const handleLogout = () => { onLogout && onLogout() }

  return (
    <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
      <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>
        <div className="flex justify-between items-center p-4">
          <button onClick={handleBack} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
            <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>Vibe<span style={{ color: T.accent,}}>Hub</span></span>
          </div>
          <div className="flex gap-2 relative">
            <button onClick={handleShare} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
            <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
            {showMenu && (
              <div className="absolute right-0 top-11 w-[160px] rounded-[14px] p-2 z-30" style={{ background: T.card, border: `1px solid ${T.border}` }}>
                <button onClick={handleShare} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Copy Profile Link</button>
                {isOwnProfile && <button onClick={() => { setShowMenu(false); setShowEdit(true) }} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Edit Profile</button>}
                <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.like }}>Log Out</button>
              </div>
            )}
          </div>
        </div>

        {showShareToast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> Link copied!</div>}
        {toast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> {toast}</div>}

        <div className="flex flex-col items-center mt-2">
          <div className="relative">
            <div onClick={() => isOwnProfile && avatarFileRef.current?.click()} className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden cursor-pointer" style={{ background: avatarColor }}>
              {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" onError={() => setAvatarUrl("")} /> : <span className="font-black text-[32px] tracking-tighter" style={{ color: "#FFFFFF" }}>{initials}</span>}
            </div>
            {isOwnProfile && (
              <button onClick={() => avatarFileRef.current?.click()} className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
                <Camera size={13} style={{ color: "#121212" }} />
              </button>
            )}
            <input ref={avatarFileRef} type="file" accept="image/*" onChange={handleAvatarPick} style={{ display: "none" }} />
            {isVerified && (
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center pointer-events-none" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
                <BadgeCheck size={16} style={{ color: "#121212" }} />
              </div>
            )}
          </div>
          {uploadingAvatar && <p className="text-[11px] mt-1" style={{ color: T.accent }}>Uploading DP...</p>}
          {isOwnProfile && <p className="text-[11px] mt-1" style={{ color: T.muted }}>Tap DP to change pic</p>}
          {!isOwnProfile && <p className="text-[11px] mt-1" style={{ color: T.accent }}>Viewing @{displayUser} profile</p>}
          <div className="flex items-center gap-1.5 mt-3">
            <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
            <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
          </div>
          <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
          {bioText && <p className="text-[13px] mt-1 px-8 text-center" style={{ color: T.muted }}>{bioText}</p>}
        </div>

        <div className="grid grid-cols-3 mt-6 px-6">
          <div className="text-center">
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
          </div>
          <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{followersCount}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Followers</p>
          </div>
          <div className="text-center">
            <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{totalLikes >= 1000000 ? (totalLikes/1000000).toFixed(1)+"M" : totalLikes >= 1000 ? (totalLikes/1000).toFixed(1)+"k" : totalLikes}</p>
            <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
          </div>
        </div>

        <div className="flex gap-3 justify-center mt-5 px-6">
          {isOwnProfile ? (
            <>
              <button onClick={() => setShowEdit(true)} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
              <button onClick={() => setShowEdit(true)} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><UserPlus size={18} /></button>
            </>
          ) : (
            <>
              <button onClick={handleFollow} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.text, color: "#121212" }}>{isFollowing ? "Following ✓" : "Follow"}</button>
              <button onClick={handleFollow} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.card, border: `1px solid ${T.border}`, color: isFollowing ? "#121212" : T.text }}>{isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}</button>
            </>
          )}
        </div>
        {!isOwnProfile && <p className="text-center text-[11px] mt-2" style={{ color: T.muted }}>{followersCount} followers • {followingCount} following • {isFollowing ? "You follow this user" : "Tap Follow to follow"}</p>}
        {isOwnProfile && <p className="text-center text-[11px] mt-2" style={{ color: T.muted }}>{followersCount} followers • {followingCount} following</p>}

        <div className="flex gap-2 mt-6 px-3">
          <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
          <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
          {isOwnProfile && <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved ({savedVideos.length})</button>}
        </div>

        <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
          {filteredVideos.length === 0 ? (
            <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
              <p>{tab === "videos" ? (isOwnProfile ? "No videos yet" : `@${displayUser} never post video yet`) : tab === "liked" ? "No liked videos yet" : "No saved videos yet - go save one for Feed!"}</p>
              {tab === "videos" && isOwnProfile && <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>}
              {tab === "saved" && <button onClick={() => setPage("dashboard")} className="mt-3 font-bold" style={{ color: T.accent }}>Go to Feed to save</button>}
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

        {showEdit && (
          <div className="fixed inset-0 z-[110] flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowEdit(false)}>
            <div className="w-full max-w-[430px] rounded-t-[24px] p-5" style={{ background: T.card, borderTop: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4"><h3 className="font-bold" style={{ color: T.text }}>Edit Profile</h3><button onClick={() => setShowEdit(false)}><X size={20} style={{ color: T.muted }} /></button></div>
              <div className="flex items-center gap-3 mb-4">
                <div onClick={() => avatarFileRef.current?.click()} className="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden cursor-pointer shrink-0" style={{ background: avatarColor }}>
                  {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" onError={() => setAvatarUrl("")} /> : <span className="font-black text-[20px]" style={{ color: "#fff" }}>{initials}</span>}
                </div>
                <button onClick={() => avatarFileRef.current?.click()} className="px-4 py-2 rounded-full text-[13px] font-bold" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }}>Change DP</button>
              </div>
              <label className="text-[11px] font-bold" style={{ color: T.muted }}>USERNAME</label>
              <input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full mt-1 mb-3 px-4 py-3 rounded-[12px] outline-none text-[14px]" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
              <label className="text-[11px] font-bold" style={{ color: T.muted }}>BIO</label>
              <textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} placeholder="Tell people about you..." className="w-full mt-1 mb-4 px-4 py-3 rounded-[12px] outline-none text-[14px] h-[80px] resize-none" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
              <button onClick={saveProfile} disabled={saving} className="w-full py-3 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{saving ? "Saving..." : "Save Changes"}</button>
            </div>
          </div>
        )}

        <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
          <button onClick={handleBack} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
          <button onClick={() => setPage("message")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
          <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
          <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
          <button onClick={() => { if (onBack) onBack(); setPage("profile"); }} className="flex flex-col items-center transition" style={{ color: isOwnProfile ? T.text : T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span>{isOwnProfile && <span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} />}</button>
        </div>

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
                {isOwnProfile && <button onClick={saveInPlayer} className="flex items-center gap-1 text-[12px]" style={{ color: savedInPlayer ? T.accent : "rgba(255,255,255,0.8)" }}><Bookmark size={16} style={{ color: savedInPlayer ? T.accent : "#fff", fill: savedInPlayer ? T.accent : "transparent" }} /> {savedInPlayer ? "Saved" : "Save"}</button>}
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




// import { useNavigate } from "react-router-dom"
// import {
//   ArrowLeft, Share2, MoreHorizontal, BadgeCheck, UserPlus, UserCheck,
//   Play, Heart, Bookmark, Home, Mail, Briefcase, User, Plus, Rocket, X, Eye, Check, Camera
// } from "lucide-react"

// const API = "https://vibehub-cdvr.onrender.com"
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
//   const clean = String(name).replace("@", "").replace("_", " ").trim()
//   if (!clean) return "VH"
//   const parts = clean.split(/\s+/).filter(Boolean)
//   if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
//   return clean.slice(0, 2).toUpperCase()
// }

// const getAvatarColor = (name) => {
//   const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"]
//   let sum = 0
//   for (let c of (name || "?")) sum += c.charCodeAt(0)
//   return colors[sum % colors.length]
// }

// const normalizeAvatar = (url) => {
//   if (!url) return ""
//   if (url.startsWith("blob:")) return ""
//   if (url.startsWith("http") || url.startsWith("data:")) return url
//   return `${API}${url.startsWith("/") ? "" : "/"}${url}`
// }
// const getAvatarKey = (username) => `vibehub_avatar_${String(username || "you").toLowerCase()}`
// const getStoredAvatar = (username) => {
//   const v = localStorage.getItem(getAvatarKey(username)) || ""
//   if (v.startsWith("blob:")) return ""
//   return v
// }

// export default function Profile({ user, token, setPage, onLogout, videos: propVideos, profileUsername, onBack }) {
//   const navigate = useNavigate()
//   const [tab, setTab] = useState("videos")
//   const [myVideos, setMyVideos] = useState(propVideos || [])
//   const [likedVideos, setLikedVideos] = useState([])
//   const [savedVideos, setSavedVideos] = useState([])
//   const [playingVideo, setPlayingVideo] = useState(null)
//   const [profileData, setProfileData] = useState(null)
//   const [isFollowing, setIsFollowing] = useState(false)
//   const [followersCount, setFollowersCount] = useState(0)
//   const [followingCount, setFollowingCount] = useState(0)
//   const [showEdit, setShowEdit] = useState(false)
//   const [showMenu, setShowMenu] = useState(false)
//   const [showShareToast, setShowShareToast] = useState(false)
//   const [editForm, setEditForm] = useState({ username: "", bio: "" })
//   const [saving, setSaving] = useState(false)
//   const [likedInPlayer, setLikedInPlayer] = useState(false)
//   const [savedInPlayer, setSavedInPlayer] = useState(false)
//   const [toast, setToast] = useState("")

//   const t = token || localStorage.getItem("token")
//   const headers = t ? { Authorization: `Bearer ${t}` } : {}
//   const loggedUser = user || localStorage.getItem("username") || "you"
//   const viewingUser = profileUsername || user || loggedUser
//   const isOwnProfile = String(viewingUser).toLowerCase() === String(loggedUser).toLowerCase()

//   const [avatarUrl, setAvatarUrl] = useState(() => getStoredAvatar(viewingUser))
//   const [uploadingAvatar, setUploadingAvatar] = useState(false)
//   const avatarFileRef = useRef(null)
//   const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500) }

//   useEffect(() => {
//     setAvatarUrl(getStoredAvatar(viewingUser))
//     setIsFollowing(false)
//     setProfileData(null)
//     setTab("videos")
//     setFollowersCount(0)
//     setFollowingCount(0)
//   }, [viewingUser])

//   useEffect(() => { if (propVideos?.length && isOwnProfile) setMyVideos(propVideos) }, [propVideos, isOwnProfile])

//   const loadSavedFromLocal = (allVideos) => {
//     try {
//       const savedMap = JSON.parse(localStorage.getItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_saved") || "{}")
//       const savedIds = Object.keys(savedMap).filter(k => savedMap[k]).map(id => String(id))
//       if (savedIds.length === 0) return []
//       const pool = [...(allVideos || []), ...(propVideos || []), ...myVideos]
//       const uniq = {}
//       pool.forEach(v => { if (v?.id) uniq[String(v.id)] = v })
//       return savedIds.map(id => uniq[id]).filter(Boolean)
//     } catch { return [] }
//   }

//   useEffect(() => {
//     if (!viewingUser) return
//     const load = async () => {
//       try {
//         let r
//         if (isOwnProfile) {
//           try { r = await axios.get(`${API}/users/me`, { headers }) } catch { r = await axios.get(`${API}/users/${viewingUser}`, { headers }) }
//         } else {
//           r = await axios.get(`${API}/users/${viewingUser}`, { headers })
//         }
//         setProfileData(r.data)
//         setEditForm({ username: r.data.username || viewingUser, bio: r.data.bio || localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || "" })
//         setIsFollowing(!!r.data.is_following)
//         setFollowersCount(r.data.followers_count ?? r.data.followers ?? 0)
//         setFollowingCount(r.data.following_count ?? r.data.following ?? 0)
//         const av = r.data.avatar_url || r.data.profile_pic || r.data.avatar
//         if (av) {
//           const full = normalizeAvatar(av)
//           if (full) {
//             setAvatarUrl(full)
//             localStorage.setItem(getAvatarKey(viewingUser), full)
//             if (isOwnProfile) localStorage.setItem("vibehub_avatar", full)
//           }
//         } else {
//           const local = getStoredAvatar(viewingUser)
//           if (local) setAvatarUrl(local)
//           else setAvatarUrl("")
//         }
//       } catch {
//         const local = getStoredAvatar(viewingUser)
//         if (local) setAvatarUrl(local)
//         setEditForm({ username: viewingUser, bio: localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || "" })
//         setProfileData(prev => prev || { username: viewingUser, bio: "" })
//       }
//       try {
//         const res = await axios.get(`${API}/videos/user/${viewingUser}`, { headers })
//         if (res.data?.length) setMyVideos(res.data)
//         else if (!isOwnProfile) setMyVideos([])
//       } catch {
//         try { const res2 = await axios.get(`${API}/users/${viewingUser}/videos`, { headers }); if (res2.data) setMyVideos(res2.data) } catch { if (!isOwnProfile) setMyVideos([]) }
//       }
//       try {
//         const l = await axios.get(`${API}/users/${viewingUser}/liked`, { headers })
//         setLikedVideos(l.data || [])
//       } catch {
//         try { const l2 = await axios.get(`${API}/videos/liked`, { headers }); setLikedVideos(l2.data || []) } catch {}
//       }
//       if (isOwnProfile) {
//         let backendSaved = []
//         try {
//           const s = await axios.get(`${API}/users/${viewingUser}/saved`, { headers })
//           backendSaved = s.data || []
//         } catch {
//           try { const s2 = await axios.get(`${API}/videos/saved`, { headers }); backendSaved = s2.data || [] } catch {}
//         }
//         if (backendSaved.length > 0) setSavedVideos(backendSaved)
//         else {
//           try {
//             const all = await axios.get(`${API}/videos/feed`)
//             const localSaved = loadSavedFromLocal(all.data || [])
//             if (localSaved.length > 0) setSavedVideos(localSaved)
//             else setSavedVideos(loadSavedFromLocal(propVideos || []))
//           } catch { setSavedVideos(loadSavedFromLocal(propVideos || [])) }
//         }
//       } else {
//         setSavedVideos([])
//       }
//     }
//     load()
//     // eslint-disable-next-line
//   }, [viewingUser, token, isOwnProfile])

//   useEffect(() => {
//     if (tab !== "saved" || !isOwnProfile) return
//     const local = loadSavedFromLocal(propVideos || [])
//     if (local.length > 0) {
//       setSavedVideos(prev => {
//         const ids = new Set(prev.map(v => String(v.id)))
//         const merged = [...prev]
//         local.forEach(v => { if (!ids.has(String(v.id))) merged.push(v) })
//         return merged
//       })
//     }
//     // eslint-disable-next-line
//   }, [tab])

//   const displayUser = profileData?.username || viewingUser || "VibeHub"
//   const handleUser = `@${(displayUser || "vibehub").toLowerCase()}`
//   const initials = getInitials(displayUser)
//   const avatarColor = getAvatarColor(displayUser)
//   const isVerified = profileData?.is_verified ?? true
//   const bioText = profileData?.bio || editForm.bio || localStorage.getItem(`vibehub_bio_${String(viewingUser).toLowerCase()}`) || ""
//   // --- LIKES FIX: Use max of backend total OR sum of videos likes (so e never stay 0 when videos get likes) ---
//   const likesFromVideos = myVideos.reduce((a, v) => a + (v.like_count || v.likes || 0), 0)
//   const backendLikes = profileData?.total_likes ?? 0
//   const totalLikes = Math.max(Number(backendLikes) || 0, likesFromVideos)
//   const filteredVideos = tab === "videos" ? myVideos : tab === "liked" ? likedVideos : savedVideos

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return ""
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:")) return v.video_url
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`
//   }

//   const handleShare = async () => {
//     const link = `${window.location.origin}/profile/${displayUser}`
//     try { await navigator.clipboard.writeText(link) } catch { prompt("Copy profile link:", link) }
//     setShowShareToast(true); setShowMenu(false)
//     setTimeout(() => setShowShareToast(false), 2000)
//   }

//   // const handleAvatarPick = async (e) => {
//   //   const file = e.target.files?.[0]
//   //   if (!file) return
//   //   if (!isOwnProfile) return showToast("You fit only change your own DP")
//   //   setUploadingAvatar(true)
//   //   const preview = URL.createObjectURL(file)
//   //   const oldAvatar = avatarUrl
//   //   setAvatarUrl(preview)
//   //   try {
//   //     if (!t) throw new Error("No token")
//   //     const form = new FormData()
//   //     form.append("file", file)
//   //     form.append("avatar", file)
//   //     const res = await axios.post(`${API}/users/me/avatar`, form, { headers: { Authorization: `Bearer ${t}`, "Content-Type": "multipart/form-data" } })
//   //     const backendUrl = res.data?.avatar_url || res.data?.profile_pic
//   //     if (backendUrl) {
//   //       const full = normalizeAvatar(backendUrl)
//   //       setAvatarUrl(full)
//   //       localStorage.setItem(getAvatarKey(loggedUser), full)
//   //       localStorage.setItem("vibehub_avatar", full)
//   //       localStorage.setItem("vibehub_avatar_user", String(loggedUser).toLowerCase())
//   //       window.dispatchEvent(new Event("storage"))
//   //       showToast("DP saved ✓ - go stay after logout")
//   //     } else {
//   //       showToast("DP uploaded, but backend no return URL - check main.py")
//   //       setAvatarUrl(oldAvatar)
//   //     }
//   //   } catch (err) {
//   //     console.log("avatar upload failed", err.response?.data || err.message)
//   //     setAvatarUrl(oldAvatar)
//   //     URL.revokeObjectURL(preview)
//   //     if (err.response?.status === 404) showToast("Backend avatar endpoint missing - add POST /users/me/avatar for main.py")
//   //     else showToast("DP upload failed - check backend + XAMPP")
//   //   } finally {
//   //     setUploadingAvatar(false)
//   //     if (avatarFileRef.current) avatarFileRef.current.value = ""
//   //   }
//   // }

//   // const handleFollow = async () => {
//   //   if (isOwnProfile) {
//   //     setShowEdit(true)
//   //     return
//   //   }
//   //   const next = !isFollowing
//   //   setIsFollowing(next)
//   //   setFollowersCount(c => Math.max(0, c + (next ? 1 : -1)))
//   //   setProfileData(prev => prev ? { ...prev, followers_count: Math.max(0, (prev.followers_count ?? 0) + (next ? 1 : -1)), is_following: next } : prev)
//   //   try {
//   //     const key = `vibehub_following_${String(loggedUser).toLowerCase()}`
//   //     const map = JSON.parse(localStorage.getItem(key) || "{}")
//   //     if (next) map[String(displayUser).toLowerCase()] = true; else delete map[String(displayUser).toLowerCase()]
//   //     localStorage.setItem(key, JSON.stringify(map))
//   //   } catch {}
//   //   try {
//   //     if (next) {
//   //       const res = await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers })
//   //       if (res.data?.followers_count !== undefined) setFollowersCount(res.data.followers_count)
//   //     } else {
//   //       try {
//   //         const res = await axios.delete(`${API}/users/${displayUser}/follow`, { headers })
//   //         if (res.data?.followers_count !== undefined) setFollowersCount(res.data.followers_count)
//   //       } catch { await axios.post(`${API}/users/${displayUser}/unfollow`, {}, { headers }) }
//   //     }
//   //     showToast(next ? "Following ✓" : "Unfollowed")
//   //   } catch (e) {
//   //     if (e.response?.status === 404) {
//   //       showToast("Follow saved locally - add backend follow code to main.py")
//   //     } else if (e.response?.status === 400) {
//   //       showToast("Can't follow yourself")
//   //       setIsFollowing(false)
//   //     } else {
//   //       showToast(next ? "Following ✓" : "Unfollowed")
//   //     }
//   //   }
//   // }

//   const handleAvatarPick = async (e) => {
//   const file = e.target.files?.[0]
//   if (!file) return
//   if (file.size > 5 * 1024 * 1024) return showToast("Pic too big - use under 5MB")
//   // ... rest same
// }

// const handleFollow = async () => {
//   if (isOwnProfile) {
//     setShowEdit(true)
//     return
//   }
//   const next = !isFollowing
//   setIsFollowing(next)
//   setFollowersCount(c => Math.max(0, c + (next ? 1 : -1)))
//   setProfileData(prev => prev ? { ...prev, followers_count: Math.max(0, (prev.followers_count ?? 0) + (next ? 1 : -1)), is_following: next } : prev)
//   try {
//     const key = `vibehub_following_${String(loggedUser).toLowerCase()}`
//     const map = JSON.parse(localStorage.getItem(key) || "{}")
//     if (next) map[String(displayUser).toLowerCase()] = true; else delete map[String(displayUser).toLowerCase()]
//     localStorage.setItem(key, JSON.stringify(map))
//   } catch {}
//   try {
//     console.log("FOLLOW TRY:", displayUser, "token?", !!t, headers)
//     let res
//     if (next) {
//       res = await axios.post(`${API}/users/${displayUser}/follow`, {}, { headers })
//     } else {
//       try {
//         res = await axios.delete(`${API}/users/${displayUser}/follow`, { headers })
//       } catch { res = await axios.post(`${API}/users/${displayUser}/unfollow`, {}, { headers }) }
//     }
//     console.log("FOLLOW OK:", res.data)
//     if (res.data?.followers_count !== undefined) setFollowersCount(res.data.followers_count)
//     if (res.data?.is_following !== undefined) setIsFollowing(res.data.is_following)
//     showToast(next ? "Following ✓ - saved for backend" : "Unfollowed")
//   } catch (e) {
//     console.log("FOLLOW FAILED:", e.response?.status, e.response?.data, e.message)
//     // Revert if backend fail
//     setIsFollowing(!next)
//     setFollowersCount(c => Math.max(0, c + (next ? -1 : 1)))
//     if (e.response?.status === 404) showToast("Backend 404 - /users/" + displayUser + "/follow not found - check main.py")
//     else if (e.response?.status === 401) showToast("401 - Login again, token expire")
//     else if (e.response?.status === 400) showToast("Can't follow yourself")
//     else showToast("Follow failed: " + (e.response?.data?.detail || e.message))
//   }
// }


//   const saveProfile = async () => {
//     setSaving(true)
//     try {
//       localStorage.setItem(`vibehub_bio_${String(loggedUser).toLowerCase()}`, editForm.bio || "")
//       localStorage.setItem("username", editForm.username || displayUser)
//       setProfileData(prev => ({ ...prev, ...editForm }))
//       let savedBackend = false
//       try { const res = await axios.put(`${API}/users/me`, editForm, { headers }); setProfileData(prev => ({ ...prev, ...res.data, ...editForm })); savedBackend = true } catch {}
//       if (!savedBackend) {
//         try { const res2 = await axios.patch(`${API}/users/me`, editForm, { headers }); setProfileData(prev => ({ ...prev, ...res2.data, ...editForm })) } catch {}
//       }
//       showToast("Profile saved ✓")
//     } catch {
//       setProfileData(prev => ({ ...prev, ...editForm }))
//       showToast("Profile saved ✓")
//     } finally { setSaving(false); setShowEdit(false) }
//   }

//   const openPlayer = (v) => {
//     setPlayingVideo(v)
//     setLikedInPlayer(!!v.is_liked)
//     try {
//       const savedMap = JSON.parse(localStorage.getItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_saved") || "{}")
//       setSavedInPlayer(!!savedMap[v.id])
//     } catch { setSavedInPlayer(false) }
//   }
//   const likeInPlayer = async () => {
//     const next = !likedInPlayer; setLikedInPlayer(next)
//     setPlayingVideo(p => ({ ...p, like_count: (p.like_count || p.likes || 0) + (next ? 1 : -1) }))
//     // Update myVideos too so total Likes for top go update instantly
//     setMyVideos(prev => prev.map(x => x.id === playingVideo.id ? { ...x, like_count: (x.like_count || x.likes || 0) + (next ? 1 : -1) } : x))
//     try { await axios.post(`${API}/videos/${playingVideo.id}/like`, {}, { headers }) } catch {}
//   }
//   const saveInPlayer = async () => {
//     if (!playingVideo) return
//     const next = !savedInPlayer; setSavedInPlayer(next)
//     try {
//       const key = `vibehub_saved_${String(loggedUser).toLowerCase()}`
//       const savedMap = JSON.parse(localStorage.getItem(key) || localStorage.getItem("vibehub_saved") || "{}")
//       if (next) savedMap[playingVideo.id] = true; else delete savedMap[playingVideo.id]
//       localStorage.setItem(key, JSON.stringify(savedMap))
//       localStorage.setItem("vibehub_saved", JSON.stringify(savedMap))
//     } catch {}
//     if (next) setSavedVideos(prev => prev.find(v => String(v.id) === String(playingVideo.id)) ? prev : [...prev, playingVideo])
//     else setSavedVideos(prev => prev.filter(v => String(v.id) !== String(playingVideo.id)))
//     try {
//       if (next) await axios.post(`${API}/videos/${playingVideo.id}/save`, {}, { headers })
//       else { try { await axios.delete(`${API}/videos/${playingVideo.id}/save`, { headers }) } catch { await axios.post(`${API}/videos/${playingVideo.id}/unsave`, {}, { headers }) } }
//     } catch {}
//   }

//   const handleBack = () => {
//     if (onBack) onBack()
//     setPage("dashboard")
//   }

//   const handleLogout = () => { onLogout && onLogout() }

//   return (
//     <div className="min-h-screen flex justify-center" style={{ background: T.bg }}>
//       <div className="w-full max-w-[430px] min-h-screen relative flex flex-col" style={{ background: T.bg }}>
//         <div className="flex justify-between items-center p-4">
//           <button onClick={handleBack} className="w-9 h-9 flex items-center justify-center" style={{ color: T.text }}><ArrowLeft size={22} /></button>
//           <div className="flex items-center gap-2">
//             <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//             <span className="font-bold text-[14px] tracking-wide" style={{ color: T.text }}>Vibe<span style={{ color: T.accent,}}>Hub</span></span>
//           </div>
//           <div className="flex gap-2 relative">
//             <button onClick={handleShare} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><Share2 size={18} /></button>
//             <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><MoreHorizontal size={18} /></button>
//             {showMenu && (
//               <div className="absolute right-0 top-11 w-[160px] rounded-[14px] p-2 z-30" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//                 <button onClick={handleShare} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Copy Profile Link</button>
//                 {isOwnProfile && <button onClick={() => { setShowMenu(false); setShowEdit(true) }} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.text }}>Edit Profile</button>}
//                 <button onClick={handleLogout} className="w-full text-left px-3 py-2.5 text-[13px] rounded-lg" style={{ color: T.like }}>Log Out</button>
//               </div>
//             )}
//           </div>
//         </div>

//         {showShareToast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> Link copied!</div>}
//         {toast && <div className="mx-4 mb-2 py-2 px-3 rounded-full flex items-center gap-2 text-[12px] font-bold" style={{ background: T.accent, color: "#121212" }}><Check size={14} /> {toast}</div>}

//         <div className="flex flex-col items-center mt-2">
//           <div className="relative">
//             <div onClick={() => isOwnProfile && avatarFileRef.current?.click()} className="w-24 h-24 rounded-full flex items-center justify-center overflow-hidden cursor-pointer" style={{ background: avatarColor }}>
//               {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-black text-[32px] tracking-tighter" style={{ color: "#FFFFFF" }}>{initials}</span>}
//             </div>
//             {isOwnProfile && (
//               <button onClick={() => avatarFileRef.current?.click()} className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
//                 <Camera size={13} style={{ color: "#121212" }} />
//               </button>
//             )}
//             <input ref={avatarFileRef} type="file" accept="image/*" onChange={handleAvatarPick} style={{ display: "none" }} />
//             {isVerified && (
//               <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center pointer-events-none" style={{ background: T.accent, border: `3px solid ${T.bg}` }}>
//                 <BadgeCheck size={16} style={{ color: "#121212" }} />
//               </div>
//             )}
//           </div>
//           {uploadingAvatar && <p className="text-[11px] mt-1" style={{ color: T.accent }}>Uploading DP...</p>}
//           {isOwnProfile && <p className="text-[11px] mt-1" style={{ color: T.muted }}>Tap DP to change pic</p>}
//           {!isOwnProfile && <p className="text-[11px] mt-1" style={{ color: T.accent }}>Viewing @{displayUser} profile</p>}
//           <div className="flex items-center gap-1.5 mt-3">
//             <h1 className="font-bold text-[22px]" style={{ color: T.text }}>{displayUser}</h1>
//             <BadgeCheck size={20} style={{ color: T.accent, fill: T.accent }} />
//           </div>
//           <p className="text-[13px]" style={{ color: T.muted }}>{handleUser}</p>
//           {bioText && <p className="text-[13px] mt-1 px-8 text-center" style={{ color: T.muted }}>{bioText}</p>}
//         </div>

//         {/* CHANGED: Middle na now Followers, no be Following */}
//         <div className="grid grid-cols-3 mt-6 px-6">
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{myVideos.length}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Videos</p>
//           </div>
//           <div className="text-center" style={{ borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}` }}>
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{followersCount}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Followers</p>
//           </div>
//           <div className="text-center">
//             <p className="font-bold text-[18px] leading-none" style={{ color: T.text }}>{totalLikes >= 1000000 ? (totalLikes/1000000).toFixed(1)+"M" : totalLikes >= 1000 ? (totalLikes/1000).toFixed(1)+"k" : totalLikes}</p>
//             <p className="text-[12px] mt-1" style={{ color: T.muted }}>Likes</p>
//           </div>
//         </div>

//         <div className="flex gap-3 justify-center mt-5 px-6">
//           {isOwnProfile ? (
//             <>
//               <button onClick={() => setShowEdit(true)} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Edit profile</button>
//               <button onClick={() => setShowEdit(true)} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}><UserPlus size={18} /></button>
//             </>
//           ) : (
//             <>
//               <button onClick={handleFollow} className="flex-1 rounded-full py-2.5 font-semibold text-[14px] active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.text, color: "#121212" }}>{isFollowing ? "Following ✓" : "Follow"}</button>
//               <button onClick={handleFollow} className="w-14 rounded-full flex items-center justify-center active:scale-95 transition" style={{ background: isFollowing ? T.accent : T.card, border: `1px solid ${T.border}`, color: isFollowing ? "#121212" : T.text }}>{isFollowing ? <UserCheck size={18} /> : <UserPlus size={18} />}</button>
//             </>
//           )}
//         </div>
//         {/* CHANGED: Show both Followers + Following for bottom, so nothing lost */}
//         {!isOwnProfile && <p className="text-center text-[11px] mt-2" style={{ color: T.muted }}>{followersCount} followers • {followingCount} following • {isFollowing ? "You follow this user" : "Tap Follow to follow"}</p>}
//         {isOwnProfile && <p className="text-center text-[11px] mt-2" style={{ color: T.muted }}>{followersCount} followers • {followingCount} following</p>}

//         <div className="flex gap-2 mt-6 px-3">
//           <button onClick={() => setTab("videos")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "videos" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "videos" ? T.text : T.muted }}><Play size={16} /> Videos</button>
//           <button onClick={() => setTab("liked")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "liked" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "liked" ? T.text : T.muted }}><Heart size={16} /> Liked</button>
//           {isOwnProfile && <button onClick={() => setTab("saved")} className="flex-1 py-3 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold transition" style={{ background: tab === "saved" ? T.card : "transparent", border: `1px solid ${T.border}`, color: tab === "saved" ? T.text : T.muted }}><Bookmark size={16} /> Saved ({savedVideos.length})</button>}
//         </div>

//         <div className="grid grid-cols-3 gap-[2px] mt-2 px-[2px] pb-24">
//           {filteredVideos.length === 0 ? (
//             <div className="col-span-3 text-center py-20" style={{ color: T.muted }}>
//               <p>{tab === "videos" ? (isOwnProfile ? "No videos yet" : `@${displayUser} never post video yet`) : tab === "liked" ? "No liked videos yet" : "No saved videos yet - go save one for Feed!"}</p>
//               {tab === "videos" && isOwnProfile && <button onClick={() => setPage("create")} className="mt-3 font-bold" style={{ color: T.accent }}>Upload first video</button>}
//               {tab === "saved" && <button onClick={() => setPage("dashboard")} className="mt-3 font-bold" style={{ color: T.accent }}>Go to Feed to save</button>}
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

//         {showEdit && (
//           <div className="fixed inset-0 z-[110] flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowEdit(false)}>
//             <div className="w-full max-w-[430px] rounded-t-[24px] p-5" style={{ background: T.card, borderTop: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
//               <div className="flex justify-between items-center mb-4"><h3 className="font-bold" style={{ color: T.text }}>Edit Profile</h3><button onClick={() => setShowEdit(false)}><X size={20} style={{ color: T.muted }} /></button></div>
//               <div className="flex items-center gap-3 mb-4">
//                 <div onClick={() => avatarFileRef.current?.click()} className="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden cursor-pointer shrink-0" style={{ background: avatarColor }}>
//                   {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-black text-[20px]" style={{ color: "#fff" }}>{initials}</span>}
//                 </div>
//                 <button onClick={() => avatarFileRef.current?.click()} className="px-4 py-2 rounded-full text-[13px] font-bold" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }}>Change DP</button>
//               </div>
//               <label className="text-[11px] font-bold" style={{ color: T.muted }}>USERNAME</label>
//               <input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} className="w-full mt-1 mb-3 px-4 py-3 rounded-[12px] outline-none text-[14px]" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <label className="text-[11px] font-bold" style={{ color: T.muted }}>BIO</label>
//               <textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} placeholder="Tell people about you..." className="w-full mt-1 mb-4 px-4 py-3 rounded-[12px] outline-none text-[14px] h-[80px] resize-none" style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
//               <button onClick={saveProfile} disabled={saving} className="w-full py-3 rounded-full font-bold" style={{ background: T.accent, color: "#121212" }}>{saving ? "Saving..." : "Save Changes"}</button>
//             </div>
//           </div>
//         )}

//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}` }}>
//           <button onClick={handleBack} className="flex flex-col items-center transition" style={{ color: T.muted }}><Home size={20} /><span className="text-[9px] mt-1">Home</span></button>
//           <button onClick={() => setPage("message")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.accent, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//           <button onClick={() => setPage("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => { if (onBack) onBack(); setPage("profile"); }} className="flex flex-col items-center transition" style={{ color: isOwnProfile ? T.text : T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span>{isOwnProfile && <span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} />}</button>
//         </div>

//         {playingVideo && (
//           <div className="fixed inset-0 z-[100] flex flex-col" style={{ background: "#000" }}>
//             <div className="flex justify-between items-center p-4 absolute top-0 left-0 right-0 z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)" }}>
//               <button onClick={() => setPlayingVideo(null)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}><X size={20} /></button>
//               <div className="flex items-center gap-2">
//                 <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-[11px]" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.text }}>VH</div>
//                 <span className="font-bold text-[13px]" style={{ color: T.text }}>VibeHub</span>
//               </div>
//               <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); navigate(`/promote/${id}`) }} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}><Rocket size={16} /></button>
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
//                 {isOwnProfile && <button onClick={saveInPlayer} className="flex items-center gap-1 text-[12px]" style={{ color: savedInPlayer ? T.accent : "rgba(255,255,255,0.8)" }}><Bookmark size={16} style={{ color: savedInPlayer ? T.accent : "#fff", fill: savedInPlayer ? T.accent : "transparent" }} /> {savedInPlayer ? "Saved" : "Save"}</button>}
//                 {playingVideo.is_promoted === 1 && <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: T.card, border: `1px solid ${T.border}`, color: T.accent }}>PROMOTED</span>}
//               </div>
//               <div className="flex gap-3 mt-4">
//                 <button onClick={() => setPlayingVideo(null)} className="flex-1 rounded-full py-3 font-semibold text-[14px]" style={{ background: "rgba(255,255,255,0.1)", border: `1px solid ${T.border}`, color: T.text }}>Close</button>
//                 <button onClick={() => { const id = playingVideo.id; setPlayingVideo(null); navigate(`/promote/${id}`) }} className="flex-1 rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2" style={{ background: T.text, color: "#121212" }}><Rocket size={16} /> Promote</button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }