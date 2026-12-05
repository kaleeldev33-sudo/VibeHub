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

// const API = "http://127.0.0.1:8000"
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";

function MainApp() {
  const [page, setPage] = useState(() => localStorage.getItem("returnTo") || "login")
  const [user, setUser] = useState(() => localStorage.getItem("username") || "")
  const [token, setToken] = useState(() => localStorage.getItem("token") || "")
  const [videos, setVideos] = useState([])
  const [userVideos, setUserVideos] = useState([])

useEffect(()=>{
  const returnTo = localStorage.getItem("returnTo");
  if (returnTo) {
    localStorage.removeItem("returnTo");
    setPage(returnTo);
    return;
  }
  if(token && user) setPage("dashboard")
},[])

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

  const logout = ()=>{
    localStorage.clear();
    setToken("");
    setUser("");
    setPage("login")
  }

  if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
  if(page==="register") return <Register setPage={setPage} />
  if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} />
  if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} />

  return (
    <div className="min-h-screen bg-black flex justify-center">
      <div className="w-full max-w-[430px] bg-black min-h-screen relative">
        {page==="dashboard" && <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />}
        
        {page==="wallet" && <WalletPage user={user} token={token} setPage={setPage} />}
        {page==="leaderboard" && <LeaderboardPage setPage={setPage} />}
        {page==="earn" && <EarnCoinsPage setPage={setPage} user={user} token={token} API={API} />}
        {page==="spin" && <SpinPage setPage={setPage} user={user} token={token} API={API} />}
        {page==="message" && <MessagePage setPage={setPage} user={user} token={token} API={API} />}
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
        {/* FIXED: THIS ONE LINE WAS MISSING - NA WHY CLICK NO GO CHAT PAGE */}
        <Route path="/chat/:id" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  )
}


// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import axios from "axios"
// import PromotePage from "./pages/PromotePage"
// import AdminPage from "./pages/Admin"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import WalletPage from "./pages/WalletPage"
// import LeaderboardPage from "./pages/LeaderboardPage"
// import Profile from "./pages/Profile"
// import CreatePage from "./components/CreatePage"
// import VideoFeed from "./components/VideoFeed"
// import Chat from "./pages/Chat";
// import EarnCoinsPage from "./pages/EarnCoinsPage"
// import SpinPage from "./pages/SpinPage"
// import MessagePage from "./pages/MessagePage"

// const API = "http://127.0.0.1:8000"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([])
//   const [userVideos, setUserVideos] = useState([])

//   useEffect(()=>{
//     if(token && user) setPage("dashboard")
//   },[])

//   useEffect(()=>{
//     const fetchFeed = async ()=>{
//       try{
//         const r = await axios.get(`${API}/videos/feed`)
//         if(r.data?.length) setVideos(r.data)
//       }catch(e){
//         console.log("feed failed", e.message)
//         try{
//           const r2 = await axios.get(`${API}/videos`)
//           if(r2.data?.length) setVideos(r2.data)
//         }catch{}
//       }
//     }
//     if(token) fetchFeed()
//   },[token])

//   useEffect(()=>{
//     const fetchUserVideos = async ()=>{
//       if(!user ||!token) return
//       try{
//         const r = await axios.get(`${API}/videos/user/${user}`)
//         setUserVideos(r.data)
//       }catch{
//         try{
//           const r2 = await axios.get(`${API}/users/${user}/videos`)
//           setUserVideos(r2.data)
//         }catch{}
//       }
//     }
//     fetchUserVideos()
//   },[user, token, page])

//   const logout = ()=>{
//     localStorage.clear();
//     setToken("");
//     setUser("");
//     setPage("login")
//   }

//   if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page==="register") return <Register setPage={setPage} />
//   if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} />
//   if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} />

//   // ALL OTHER PAGES INSIDE ONE RETURN - FIXED!
//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         {page==="dashboard" && <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />}
        
//         {page==="wallet" && <WalletPage user={user} token={token} setPage={setPage} />}
//         {page==="leaderboard" && <LeaderboardPage setPage={setPage} />}
//         {page==="earn" && <EarnCoinsPage setPage={setPage} user={user} token={token} API={API} />}
//         {page==="spin" && <SpinPage setPage={setPage} user={user} token={token} API={API} />}
//         {page==="message" && <MessagePage setPage={setPage} user={user} token={token} API={API} />}
//       </div>
//     </div>
//   )
// }

// export default function App(){
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp/>} />
//         <Route path="/promote/:id" element={<PromotePage/>} />
//         <Route path="/admin" element={<AdminPage/>} />
//         {/* <Route path="/wallet" element={<WalletPage/>} />
//         <Route path="/leaderboard" element={<LeaderboardPage/>} /> */}


        
//       </Routes>
//     </BrowserRouter>
//   )
// }



// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import axios from "axios"
// import PromotePage from "./pages/PromotePage"
// import AdminPage from "./pages/Admin"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import WalletPage from "./pages/WalletPage"
// import LeaderboardPage from "./pages/LeaderboardPage"
// import Profile from "./pages/Profile"
// import CreatePage from "./components/CreatePage"
// import VideoFeed from "./components/VideoFeed"

// import EarnCoinsPage from "./pages/EarnCoinsPage"
// import SpinPage from "./pages/SpinPage"
// import MessagePage from "./pages/MessagePage"

// const API = "http://127.0.0.1:8000"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([])
//   const [userVideos, setUserVideos] = useState([])

//   useEffect(()=>{
//     if(token && user) setPage("dashboard")
//   },[])

//   useEffect(()=>{
//     const fetchFeed = async ()=>{
//       try{
//         const r = await axios.get(`${API}/videos/feed`)
//         if(r.data?.length) setVideos(r.data)
//       }catch(e){
//         console.log("feed failed", e.message)
//         try{
//           const r2 = await axios.get(`${API}/videos`)
//           if(r2.data?.length) setVideos(r2.data)
//         }catch{}
//       }
//     }
//     if(token) fetchFeed()
//   },[token])

//   useEffect(()=>{
//     const fetchUserVideos = async ()=>{
//       if(!user ||!token) return
//       try{
//         const r = await axios.get(`${API}/videos/user/${user}`)
//         setUserVideos(r.data)
//       }catch{
//         try{
//           const r2 = await axios.get(`${API}/users/${user}/videos`)
//           setUserVideos(r2.data)
//         }catch{}
//       }
//     }
//     fetchUserVideos()
//   },[user, token, page])

//   const logout = ()=>{
//     localStorage.clear();
//     setToken("");
//     setUser("");
//     setPage("login")
//   }

//   if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page==="register") return <Register setPage={setPage} />
//   if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} />
//   if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} />
//  if(page==="wallet") return <WalletPage user={user} token={token} setPage={setPage} />

//  const [page, setPage] = useState("wallet")
// {page==="wallet" && <Walletpage setPage={setPage} />}
// {page==="earn" && <EarnCoinsPage setPage={setPage} />}
// {page==="spin" && <SpinPage setPage={setPage} />}
// {page==="message" && <MessagePage />}

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }

// export default function App(){
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp/>} />
//         <Route path="/promote/:id" element={<PromotePage/>} />
//         <Route path="/admin" element={<AdminPage/>} />
//         <Route path="/wallet" element={<WalletPage/>} />
//         <Route path="/leaderboard" element={<LeaderboardPage/>} />
//       </Routes>
//     </BrowserRouter>
//   )
// }











// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import axios from "axios"
// import PromotePage from "./pages/PromotePage"
// import AdminPage from "./pages/Admin"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import Profile from "./pages/Profile"
// import CreatePage from "./components/CreatePage"
// import VideoFeed from "./components/VideoFeed"

// const API = "http://127.0.0.1:8000"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([])
//   const [userVideos, setUserVideos] = useState([])

//   useEffect(()=>{
//     if(token && user) setPage("dashboard")
//   },[])

//   useEffect(()=>{
//     const fetchFeed = async ()=>{
//       try{
//         const r = await axios.get(`${API}/videos/feed`)
//         if(r.data?.length) setVideos(r.data)
//       }catch(e){
//         console.log("feed failed", e.message)
//         try{
//           const r2 = await axios.get(`${API}/videos`)
//           if(r2.data?.length) setVideos(r2.data)
//         }catch{}
//       }
//     }
//     if(token) fetchFeed()
//   },[token])

//   useEffect(()=>{
//     const fetchUserVideos = async ()=>{
//       if(!user ||!token) return
//       try{
//         const r = await axios.get(`${API}/videos/user/${user}`)
//         setUserVideos(r.data)
//       }catch{
//         try{
//           const r2 = await axios.get(`${API}/users/${user}/videos`)
//           setUserVideos(r2.data)
//         }catch{}
//       }
//     }
//     fetchUserVideos()
//   },[user, token, page])

//   const logout = ()=>{
//     localStorage.clear();
//     setToken("");
//     setUser("");
//     setPage("login")
//   }

//   if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page==="register") return <Register setPage={setPage} />
//   if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} />
//   if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} />

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }

// export default function App(){
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp/>} />
//         <Route path="/promote/:id" element={<PromotePage/>} />
//         <Route path="/admin" element={<AdminPage/>} />
//       </Routes>
//     </BrowserRouter>
//   )
// }





// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import axios from "axios"
// import PromotePage from "./pages/PromotePage"
// import AdminPage from "./pages/Admin"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import Profile from "./pages/Profile"
// import CreatePage from "./components/CreatePage" // <-- FIXED! It was in components
// import VideoFeed from "./components/VideoFeed"

// const API = "http://127.0.0.1:8000"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([])

//   useEffect(()=>{ if(token && user) setPage("dashboard") },[])

//   useEffect(()=>{
//     const fetchFeed = async ()=>{
//       try{
//         const r = await axios.get(`${API}/videos/feed`)
//         if(r.data?.length) setVideos(r.data)
//       }catch{
//         const r2 = await axios.get(`${API}/videos`).catch(()=>({data:[]}))
//         if(r2.data?.length) setVideos(r2.data)
//       }
//     }
//     if(token) fetchFeed()
//   },[token])

//   const logout = ()=>{ localStorage.clear(); setToken(""); setUser(""); setPage("login") }

//   if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page==="register") return <Register setPage={setPage} />
//   if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={[]} />
//   if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={(v)=>{setVideos(x=>[v,...x]); setPage("dashboard")}} token={token} />

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }

// export default function App(){
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp/>} />
//         <Route path="/promote/:id" element={<PromotePage/>} />
//         <Route path="/admin" element={<AdminPage/>} />
//       </Routes>
//     </BrowserRouter>
//   )
// }










// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import axios from "axios"
// import VideoFeed from "./components/VideoFeed"
// import Profile from "./pages/Profile"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import CreatePage from "./components/CreatePage"
// import PromotePage from "./pages/PromotePage"

// const API = "http://127.0.0.1:8000"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 2, shares: 23, saves: 13, video_url: "/test.mp4" }
//   ])
//   const [userVideos, setUserVideos] = useState([])

//   useEffect(() => {
//     if (token && user) setPage("dashboard")
//   }, [])

//   // Fetch real feed from backend
//   useEffect(() => {
//     const fetchFeed = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`)
//         if (res.data && res.data.length > 0) {
//           setVideos(res.data)
//         }
//       } catch (err) {
//         console.log("Feed fetch failed, using mock", err)
//       }
//     }
//     if (token) fetchFeed()
//   }, [token])

//   // Fetch user videos for profile - FIXED
//   useEffect(() => {
//     const fetchUserVideos = async () => {
//       if (!user ||!token) return
//       try {
//         const res = await axios.get(`${API}/videos/user/${user}`)
//         setUserVideos(res.data)
//       } catch (err) {
//         console.log("Trying fallback route...")
//         try {
//           const res2 = await axios.get(`${API}/users/${user}/videos`)
//           setUserVideos(res2.data)
//         } catch (e) {
//           console.log("User videos error", e)
//         }
//       }
//     }
//     fetchUserVideos()
//   }, [user, token, page])

//   const addVideo = (v) => {
//     setVideos(x => [v,...x]);
//     setPage("dashboard")
//   }

//   const logout = () => {
//     localStorage.clear();
//     setToken("");
//     setUser("");
//     setPage("login")
//   }

//   if (page === "login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if (page === "register") return <Register setPage={setPage} />
//   if (page === "profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} videos={userVideos} />
//   if (page === "create") return <CreatePage setPage={setPage} onVideoCreated={addVideo} />

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }

// export default function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp />} />
//         <Route path="/promote/:id" element={<PromotePage />} />
//       </Routes>
//     </BrowserRouter>
//   )
// }









// import { useState, useEffect } from "react"
// import { BrowserRouter, Routes, Route } from "react-router-dom"
// import VideoFeed from "./components/VideoFeed"
// import Profile from "./pages/Profile"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import CreatePage from "./components/CreatePage"
// import PromotePage from "./pages/PromotePage"

// function MainApp() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [videos, setVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 2, shares: 23, saves: 13, video_url: "/test.mp4" }
//   ])

//   useEffect(() => {
//     if(token && user) setPage("dashboard")
//   }, [])

//   const addVideo = (v) => { setVideos(x => [v,...x]); setPage("dashboard") }
//   const logout = () => { localStorage.clear(); setToken(""); setUser(""); setPage("login") }
//   const res = await axios.get(`${API}/videos/user/${user}`)

//   if(page === "login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page === "register") return <Register setPage={setPage} />
//   if(page === "profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} />
//   if(page === "create") return <CreatePage setPage={setPage} onVideoCreated={addVideo} />

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }

// export default function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/*" element={<MainApp />} />
//         <Route path="/promote/:id" element={<PromotePage />} />
//       </Routes>
//     </BrowserRouter>
//   )
// }








// import { useState, useEffect } from "react"
// import VideoFeed from "./components/VideoFeed"
// import Profile from "./pages/Profile"
// import Login from "./pages/Login"
// import Register from "./pages/Register"
// import CreatePage from "./components/CreatePage"
// import PromotePage from "./pages/PromotePage"

// // inside Routes
// <Route path="/promote/:id" element={<PromotePage />} />
// export default function App() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(()=>localStorage.getItem("username")||"")
//   const [token, setToken] = useState(()=>localStorage.getItem("token")||"")
//   const [videos, setVideos] = useState([{ id:1, username:"alexander", caption:"Skate run tonight", likes:1200, comments:2, shares:23, saves:13, video_url:"/test.mp4" }])

//   useEffect(()=>{ if(token&&user) setPage("dashboard") },[])

//   const addVideo = (v) => { setVideos(x=>[v,...x]); setPage("dashboard") }
//   const logout = () => { localStorage.clear(); setToken(""); setUser(""); setPage("login") }

//   if(page==="login") return <Login setPage={setPage} setUser={setUser} setToken={setToken} />
//   if(page==="register") return <Register setPage={setPage} />
//   if(page==="profile") return <Profile user={user} token={token} setPage={setPage} onLogout={logout} />
//   if(page==="create") return <CreatePage setPage={setPage} onVideoCreated={addVideo} />

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} token={token} setPage={setPage} videos={videos} setVideos={setVideos} />
//       </div>
//     </div>
//   )
// }










// import { useState, useEffect } from "react"
// import VideoFeed from "./components/VideoFeed"

// const API = "http://127.0.0.1:8000"

// function App() {
//   const [page, setPage] = useState("login")
//   const [user, setUser] = useState(() => localStorage.getItem("username") || "")
//   const [token, setToken] = useState(() => localStorage.getItem("token") || "")
//   const [form, setForm] = useState({ username: "", password: "", email: "" })
//   const [isRegister, setIsRegister] = useState(false)
//   const [loading, setLoading] = useState(false)

//   useEffect(() => {
//     if (token && user) setPage("dashboard")
//   }, [])

//   const handleAuth = async () => {
//     if (!form.username ||!form.password || (isRegister &&!form.email)) {
//       alert("Fill all fields")
//       return
//     }
//     setLoading(true)
//     try {
//       if (isRegister) {
//         const res = await fetch(`${API}/auth/register`, {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             email: form.email,
//             username: form.username,
//             password: form.password
//           })
//         })
//         const data = await res.json()
//         if (!res.ok) throw new Error(data.detail || "Register failed")
//         alert("Registered! Now login")
//         setIsRegister(false)
//       } else {
//         // Login with OAuth2 form data - matches your working /auth/login
//         const fd = new FormData()
//         fd.append("username", form.username)
//         fd.append("password", form.password)
//         const res = await fetch(`${API}/auth/login`, {
//           method: "POST",
//           body: fd
//         })
//         const data = await res.json()
//         if (!res.ok) throw new Error(data.detail || "Login failed")

//         localStorage.setItem("token", data.access_token)
//         localStorage.setItem("username", data.username || form.username)
//         setToken(data.access_token)
//         setUser(data.username || form.username)
//         setPage("dashboard")
//       }
//     } catch (e) {
//       alert(e.message)
//     } finally {
//       setLoading(false)
//     }
//   }

//   const logout = () => {
//     localStorage.clear()
//     setToken("")
//     setUser("")
//     setPage("login")
//   }

//   if (page === "login") {
//     return (
//       <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-6">
//         <div className="w-full max-w-[350px]">
//           <div className="flex items-center gap-2 justify-center mb-2">
//             <div className="w-8 h-8 bg-[#7c3aed] rounded-full flex items-center justify-center">✨</div>
//             <h1 className="text-3xl font-bold tracking-tight">VibeHub</h1>
//           </div>
//           <p className="text-white/40 text-center text-[13px] mb-8">Backend connected • Glass locked</p>

//           <div className="bg-zinc-900/60 backdrop-blur-xl border border-white/10 rounded-[24px] p-6 space-y-4">
//             {isRegister && (
//               <input value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="Email" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none focus:border-[#7c3aed]/50" />
//             )}
//             <input value={form.username} onChange={e => setForm({...form, username: e.target.value})} placeholder="Username" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none focus:border-[#7c3aed]/50" />
//             <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Password" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none focus:border-[#7c3aed]/50" />

//             <button onClick={handleAuth} disabled={loading} className="w-full bg-[#7c3aed] hover:bg-[#6d28e0] py-3 rounded-full font-semibold text-[14px] transition active:scale-[0.98] disabled:opacity-50">
//               {loading? "Loading..." : isRegister? "Create Account" : "Enter Feed"}
//             </button>
//  <p className="text-center text-[12px] text-white/40">
//               {isRegister? "Already have account? " : "No account? "}
//               <span onClick={() => setIsRegister(!isRegister)} className="text-white underline cursor-pointer">{isRegister? "Login" : "Register"}</span>
//             </p>
//             <button onClick={() => setPage("dashboard")} className="w-full text-center text-[11px] text-white/30 mt-2">Skip → Enter as Guest</button>
//           </div>
//         </div>
//       </div>
//     )
//   }

//   if (page === "profile") {
//     return (
//       <div className="min-h-screen bg-black flex justify-center">
//         <div className="w-full max-w-[430px] bg-black min-h-screen flex flex-col items-center pt-20 px-6 relative">
//           <div className="w-24 h-24 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-3xl mb-4">👤</div>
//           <h2 className="text-white text-xl font-bold">@{user || "guest"}</h2>
//           <p className="text-white/30 text-xs mb-8">Backend LIVE • Token active</p>
//           <div className="w-full bg-zinc-900/60 border border-white/10 rounded-[20px] p-4 mb-4">
//             <p className="text-white/60 text-[11px]">TOKEN</p>
//             <p className="text-white text-[12px] truncate">{token? token.slice(0,30)+"..." : "Guest mode"}</p>
//           </div>
//           <button onClick={logout} className="w-full bg-white text-black py-3 rounded-full font-semibold">Logout</button>
//           <button onClick={() => setPage("dashboard")} className="mt-6 text-white/50 text-sm">← Back to Feed</button>
//         </div>
//       </div>
//     )
//   }

//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative shadow-[0_0_80px_rgba(124,58,237,0.15)]">
//         <VideoFeed user={user} setPage={setPage} token={token} />
//       </div>
//     </div>
//   )
// }

// export default App







// import { useState } from "react"
// import VideoFeed from "./components/VideoFeed"

// function App() {
//   const [page, setPage] = useState("dashboard") // dashboard | profile | login
//   const user = "maikobi"

//   if (page === "login") {
//     return (
//       <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
//         <h1 className="text-3xl font-bold mb-2">VibeHub</h1>
//         <p className="text-white/50 mb-8">Welcome back</p>
//         <button onClick={()=>setPage("dashboard")} className="bg-[#7c3aed] px-8 py-3 rounded-full font-semibold">
//           Enter Feed
//         </button>
//       </div>
//     )
//   }

//   if (page === "profile") {
//     return (
//       <div className="min-h-screen bg-black flex justify-center">
//         <div className="w-full max-w-[430px] bg-black min-h-screen flex flex-col items-center pt-20 px-6 relative">
//           <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center text-3xl mb-4">👤</div>
//           <h2 className="text-white text-xl font-bold">@{user}</h2>
//           <p className="text-white/50 text-sm mb-2">VibeHub Creator</p>
//           <p className="text-white/30 text-xs mb-8">12 videos • 1.2k likes</p>

//           <button
//             onClick={()=>setPage("login")}
//             className="w-full bg-white text-black py-3 rounded-full font-semibold"
//           >
//             Logout
//           </button>

//           <button onClick={()=>setPage("dashboard")} className="mt-6 text-white/50 text-sm">
//             ← Back to Feed
//           </button>

//           {/* Bottom Nav for Profile too */}
//           <div className="absolute bottom-4 left-3 right-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full px-5 py-2 flex justify-between items-center">
//             <button onClick={()=>setPage("dashboard")} className="text-white/40">⌂</button>
//             <button className="text-white/40">✉️</button>
//             <div className="bg-[#7c3aed] w-9 h-9 rounded-full flex items-center justify-center text-white">+</div>
//             <button className="text-white/40">💼</button>
//             <button className="text-white">👤</button>
//           </div>
//         </div>
//       </div>
//     )
//   }

//   // DASHBOARD - Main TikTok Feed
//   return (
//     <div className="min-h-screen bg-black flex justify-center">
//       {/* Phone Container: full on phone, centered 430px on desktop */}
//       <div className="w-full max-w-[430px] bg-black min-h-screen relative">
//         <VideoFeed user={user} setPage={setPage} />
//       </div>
//     </div>
//   )
// }

// export default App

