import { useState, useEffect } from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import axios from "axios"
import PromotePage from "./pages/PromotePage"
import AdminPage from "./pages/Admin"
import Login from "./pages/Login"
import Register from "./pages/Register"
import WalletPage from "./pages/WalletPage"
import LeaderboardPage from "./pages/LeaderboardPage"
import Profile from "./pages/Profile"
import CreatePage from "./components/CreatePage"
import VideoFeed from "./components/VideoFeed"
import Chat from "./pages/Chat";
import EarnCoinsPage from "./pages/EarnCoinsPage"
import SpinPage from "./pages/SpinPage"
import MessagePage from "./pages/MessagePage"

const API = "https://vibehub-cdvr.onrender.com"

function MainApp() {
  const [page, setPage] = useState(() => localStorage.getItem("returnTo") || "login")
  const [user, setUser] = useState(() => localStorage.getItem("username") || "")
  const [token, setToken] = useState(() => localStorage.getItem("token") || "")
  const [videos, setVideos] = useState([])
  const [userVideos, setUserVideos] = useState([])

  // Fallback: unknown page = show dashboard, never black screen
const knownPages = ["dashboard", "wallet", "leaderboard", "earn", "spin", "message"]
const safePage = knownPages.includes(page) ? page : "dashboard"
  // --- WHOSE PROFILE WE DEY VIEW? null = my own, "john" = John own ---
  const [profileUser, setProfileUser] = useState(null)

  // Open any person profile from Feed (DP / @username click)
  const openProfile = (username) => {
    if (!username) return
    setProfileUser(username)
    setPage("profile")
  }
  // Go my own profile (bottom nav Profile button)
  const openMyProfile = () => {
    setProfileUser(null)
    setPage("profile")
  }
  // Back from other person profile -> clear profileUser
  const clearProfileUser = () => setProfileUser(null)

  useEffect(()=>{
    const returnTo = localStorage.getItem("returnTo");
    if (returnTo) {
      localStorage.removeItem("returnTo");
      setPage(returnTo);
      return;
    }
    if(token && user) setPage("dashboard")
  },[])

  // --- DP STAY: On login, fetch DP from backend (permanent) ---
  useEffect(() => {
    const fetchMyProfile = async () => {
      if (!token || !user) return
      try {
        const r = await axios.get(`${API}/users/me`, { headers: { Authorization: `Bearer ${token}` } })
        const me = r.data
        if (me?.avatar_url) {
          const full = me.avatar_url.startsWith("http") || me.avatar_url.startsWith("data:")
            ? me.avatar_url
            : `${API}${me.avatar_url.startsWith("/") ? "" : "/"}${me.avatar_url}`
          localStorage.setItem(`vibehub_avatar_${String(user).toLowerCase()}`, full)
          localStorage.setItem("vibehub_avatar", full)
          localStorage.setItem("vibehub_avatar_user", String(user).toLowerCase())
        } else {
          const local = localStorage.getItem(`vibehub_avatar_${String(user).toLowerCase()}`)
          if (local && !local.startsWith("blob:")) {
            localStorage.setItem("vibehub_avatar", local)
            localStorage.setItem("vibehub_avatar_user", String(user).toLowerCase())
          } else {
            localStorage.removeItem("vibehub_avatar")
            localStorage.removeItem("vibehub_avatar_user")
          }
        }
        if (me?.bio) localStorage.setItem(`vibehub_bio_${String(user).toLowerCase()}`, me.bio)
        window.dispatchEvent(new Event("storage"))
      } catch (e) {
        const local = localStorage.getItem(`vibehub_avatar_${String(user).toLowerCase()}`)
        if (local && !local.startsWith("blob:")) {
          localStorage.setItem("vibehub_avatar", local)
        } else {
          localStorage.removeItem("vibehub_avatar")
        }
      }
    }
    fetchMyProfile()
  }, [token, user])

  useEffect(()=>{
    const fetchFeed = async ()=>{
      try{
        const r = await axios.get(`${API}/videos/feed`)
        if(r.data?.length) setVideos(r.data)
      }catch(e){
        console.log("feed failed", e.message)
        try{
          const r2 = await axios.get(`${API}/videos`)
          if(r2.data?.length) setVideos(r2.data)
        }catch{}
      }
    }
    if(token) fetchFeed()
  },[token])

  useEffect(()=>{
    const fetchUserVideos = async ()=>{
      if(!user ||!token) return
      try{
        const r = await axios.get(`${API}/videos/user/${user}`)
        setUserVideos(r.data)
      }catch{
        try{
          const r2 = await axios.get(`${API}/users/${user}/videos`)
          setUserVideos(r2.data)
        }catch{}
      }
    }
    fetchUserVideos()
  },[user, token, page])

  // --- LOGOUT FIXED: DO NOT localStorage.clear() ---
  const logout = ()=>{
    localStorage.removeItem("token")
    localStorage.removeItem("access_token")
    localStorage.removeItem("returnTo")
    localStorage.removeItem("vibehub_avatar")
    localStorage.removeItem("vibehub_avatar_user")
    localStorage.removeItem("username")
    setProfileUser(null)
    setToken("");
    setUser("");
    setPage("login")
  }

  if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
  if(page==="register") return <Register setPage={setPage} />
  if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} profileUsername={profileUser || user} onBack={clearProfileUser} onOpenMyProfile={openMyProfile} />
  if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} user={user} />

  // return (
  //   <div className="min-h-screen bg-black flex justify-center">
  //     <div className="w-full max-w-[430px] bg-black min-h-screen relative">
  //       {page==="dashboard" && <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} onOpenProfile={openProfile} />}
        
  //       {page==="wallet" && <WalletPage user={user} token={token} setPage={setPage} />}
  //       {page==="leaderboard" && <LeaderboardPage setPage={setPage} />}
  //       {page==="earn" && <EarnCoinsPage setPage={setPage} user={user} token={token} API={API} />}
  //       {page==="spin" && <SpinPage setPage={setPage} user={user} token={token} API={API} />}
  //       {page==="message" && <MessagePage setPage={setPage} user={user} token={token} API={API} />}
  //     </div>
  //   </div>
  // )

  return (
  <div className="min-h-screen bg-black flex justify-center">
    <div className="w-full max-w-[430px] bg-black min-h-screen relative">
      {safePage==="dashboard" && <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} onOpenProfile={openProfile} />}
      
      {safePage==="wallet" && <WalletPage user={user} token={token} setPage={setPage} />}
      {safePage==="leaderboard" && <LeaderboardPage setPage={setPage} />}
      {safePage==="earn" && <EarnCoinsPage setPage={setPage} user={user} token={token} API={API} />}
      {safePage==="spin" && <SpinPage setPage={setPage} user={user} token={token} API={API} />}
      {safePage==="message" && <MessagePage setPage={setPage} user={user} token={token} API={API} />}
    </div>
  </div>
)
}

export default function App(){
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={<MainApp/>} />
        <Route path="/promote/:id" element={<PromotePage/>} />
        <Route path="/admin" element={<AdminPage/>} />
        <Route path="/chat/:id" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  )
}

