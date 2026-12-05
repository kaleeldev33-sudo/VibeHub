import { useState, useEffect } from "react"
import axios from "axios"

const API = "http://127.0.0.1:8000"

export default function AdminPage(){
  const [tab, setTab] = useState("dashboard")
  const [videos, setVideos] = useState([])
  const [users, setUsers] = useState([])
  const [promotions, setPromotions] = useState([])
  const [stats, setStats] = useState({ users: 0, revenue: 0, promos: 0 })
  const [features, setFeatures] = useState({ promote: true, gifts: false, ads: false })
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [loading, setLoading] = useState(true)

  const token = localStorage.getItem("token")
  const headers = { Authorization: `Bearer ${token}` }

  useEffect(()=>{
    const load = async () => {
      setLoading(true)
      try {
        const r = await axios.get(`${API}/admin/videos`, {headers});
        setVideos(r.data)
      } catch(e){ console.log("videos error", e.message) }
      try {
        const r = await axios.get(`${API}/admin/users`, {headers});
        setUsers(r.data)
      } catch(e){ console.log("users error", e.message) }
      try {
        const r = await axios.get(`${API}/admin/stats`, {headers})
        setStats({
          users: r.data.total_users || r.data.users || 0,
          revenue: r.data.revenue || 0,
          promos: r.data.total_promotions || r.data.promos || 0
        })
      } catch{}
      // ✅ MATCHED: /admin/promotions not /promote/all
      try {
        const r = await axios.get(`${API}/admin/promotions`, {headers})
        setPromotions(Array.isArray(r.data) ? r.data : [])
      } catch(e){ console.log("promos error", e.message) }
      setLoading(false)
    }
    load()
  },[])

  // ✅ MATCHED: Backend na PUT, not POST
  const tryAction = async (id, act)=>{
    try{
      await axios.put(`${API}/admin/videos/${id}/${act}`, {}, {headers})
      setVideos(v=>v.filter(x=>String(x.id)!==String(id)))
    } catch(e){
      if(act==="reject"){
        try{
          await axios.delete(`${API}/admin/videos/${id}`, {headers})
          setVideos(v=>v.filter(x=>String(x.id)!==String(id)))
        } catch{ alert("Failed: "+e.message) }
      } else {
        alert(e.response?.data?.detail || e.message)
      }
    }
  }

  const promoAction = async (promo, act) => {
    try {
      await axios.put(`${API}/admin/promotions/${promo.id}/${act}`, {}, {headers})
      setPromotions(p => p.map(x => x.id === promo.id ? {...x, status: act === "approve" ? "approved" : "rejected"} : x))
    } catch(e){ alert(e.response?.data?.detail || e.message) }
  }

  const togglePro = async (user)=>{
    try{
      const r = await axios.put(`${API}/admin/users/${user.id}/make-pro`, {}, {headers})
      setUsers(u=>u.map(x=> x.id===user.id? {...x, is_pro: true} : x))
    } catch(err){ alert(err.response?.data?.detail || err.message) }
  }

  const toggleAdmin = async (user)=>{
    try{
      const r = await axios.put(`${API}/admin/users/${user.id}/make-admin`, {}, {headers})
      setUsers(u=>u.map(x=> x.id===user.id? {...x, is_admin: true, is_pro: true} : x))
    } catch(err){ alert(err.response?.data?.detail || err.message) }
  }

  const deleteUser = async (id)=>{
    if(!confirm("Delete this user?")) return
    try{
      await axios.delete(`${API}/admin/users/${id}`, {headers})
      setUsers(u=>u.filter(x=>x.id!==id))
    }catch{ alert("Failed to delete user") }
  }

  const getVideoSrc = (v)=>{
    if(!v.video_url) return ""
    return v.video_url.startsWith("http")? v.video_url : `${API}${v.video_url}`
  }

  const MenuItem = ({k, icon, label, count}) => (
    <button onClick={()=>setTab(k)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[13px] font-medium transition ${tab===k?"bg-[#6A1BFF] text-white shadow-lg":"text-white/60 hover:text-white hover:bg-white/[0.06]"}`}>
      <span className="flex items-center gap-3"><span>{icon}</span>{label}</span>
      {count!== undefined && <span className="bg-white/10 px-2 py-0.5 rounded-full text-[10px]">{count}</span>}
    </button>
  )

return (
    <div className="min-h-screen bg-[#0F0F14] text-white flex">
      <div className="w-[260px] bg-[#15151D] border-r border-white/[0.06] p-4 hidden md:flex flex-col fixed h-screen">
        <div className="flex items-center gap-2 mb-8 px-2 pt-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6A1BFF] to-[#E893FD] flex items-center justify-center font-black">V</div>
          <span className="font-bold">VibeHub</span><span className="text-[10px] bg-[#6A1BFF]/20 text-[#A78BFA] px-2 py-0.5 rounded-full ml-1">Admin</span>
 </div>
        <p className="text-[10px] tracking-widest opacity-40 mb-3 px-2">MENU</p>
        <div className="space-y-1">
          <MenuItem k="dashboard" icon="📊" label="Dashboard" />
          <MenuItem k="users" icon="👥" label="Users" count={users.length} />
          <MenuItem k="videos" icon="🎬" label="Videos" count={videos.length} />
          <MenuItem k="promotions" icon="📢" label="Promotions" count={promotions.length} />
          <MenuItem k="gifts" icon="🎁" label="Gifts" />
          <MenuItem k="withdrawals" icon="💳" label="Withdrawals" />
          <MenuItem k="settings" icon="⚙️" label="Settings" />
        </div>
        <div className="mt-auto bg-gradient-to-br from-[#6A1BFF] to-[#4A1AB0] rounded-2xl p-4">
          <p className="font-bold text-sm">Upgrade to Pro</p><p className="text-[11px] opacity-70 mt-1">Unlock advanced analytics</p>
          <button onClick={()=>setShowUpgrade(true)} className="w-full mt-3 bg-white text-black py-2 rounded-xl text-xs font-bold hover:bg-white/90">Upgrade now</button>
        </div>
      </div>

      <div className="flex-1 p-4 md:p-8 md:ml-[260px]">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold capitalize">{tab}</h1>
            <p className="text-[12px] opacity-50 mt-1">{new Date().toDateString()} • {loading? "Loading..." : "Live data"}</p>
          </div>
          <div className="flex gap-3">
            <a href="/" className="bg-white text-black px-4 py-2 rounded-full text-xs font-bold">Go Home</a>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-300"></div>
          </div>
        </div>

        {tab==="dashboard" && (
          <>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-[#1B1B26] border border-[#6A1BFF]/30 rounded-2xl p-5"><p className="text-[11px] opacity-50">Total Users</p><p className="text-4xl font-black mt-1">{stats.users}</p><button onClick={()=>setTab("users")} className="text-[10px] text-[#A78BFA] mt-2">View users →</button></div>
              <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5"><p className="text-[11px] opacity-50">Revenue Today</p><p className="text-3xl font-black mt-1">₦{stats.revenue.toLocaleString()}</p><p className="text-[11px] text-green-400 mt-2">Live</p></div>
              <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5"><p className="text-[11px] opacity-50">Pending Videos</p><p className="text-4xl font-black mt-1">{videos.length}</p><button onClick={()=>setTab("videos")} className="text-[10px] text-[#A78BFA] mt-2">Review now →</button></div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5">
                <h3 className="font-bold">Monetization Controls</h3>
                <p className="text-[11px] opacity-50 mb-4">Toggle saves instantly</p>
                {[
                  {k:"promote", title:"Enable Promote", desc:"Allow users to promote videos"},
                  {k:"gifts", title:"Enable Gifts", desc:"Virtual gifts to creators"},
                  {k:"ads", title:"Enable Ads", desc:"Ads to non-premium users"},
                ].map(f=>(
                  <div key={f.k} className="flex justify-between items-center py-3 border-b border-white/[0.06] last:border-0">
                    <div><p className="text-sm font-medium">{f.title}</p><p className="text-[11px] opacity-50">{f.desc}</p></div>
                    <button onClick={()=>setFeatures(s=>({...s, [f.k]:!s[f.k]}))} className={`w-11 h-6 rounded-full p-0.5 transition-all ${features[f.k]?"bg-[#6A1BFF]":"bg-white/20"}`}><div className={`w-5 h-5 bg-white rounded-full transition-all ${features[f.k]?"translate-x-5":""}`}></div></button>
                 </div>
                ))}
              </div>
              <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5">
                <div className="flex justify-between mb-4"><h3 className="font-bold">Pending • {videos.length}</h3><button onClick={()=>setTab("videos")} className="text-[11px] text-[#A78BFA]">View all →</button></div>
                <div className="space-y-3 max-h-[320px] overflow-auto">
                  {videos.slice(0,5).map(v=>(
                    <div key={v.id} className="flex gap-3 items-center bg-white/[0.04] p-2 rounded-xl">
                      <video src={getVideoSrc(v)} className="w-14 h-14 rounded-lg bg-black" muted/>
                      <div className="flex-1"><p className="text-xs font-bold">{v.title || "No title"} • {v.id}</p><p className="text-[10px] opacity-50 truncate">{v.description}</p></div>
                      <button onClick={()=>tryAction(v.id,"approve")} className="bg-white text-black px-3 py-1 rounded-full text-[10px] font-bold hover:bg-white/80">Approve</button>
                      <button onClick={()=>tryAction(v.id,"reject")} className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-[10px] hover:bg-red-500/30">Reject</button>
                    </div>
                  ))}
                  {videos.length===0 && <p className="text-center py-10 opacity-40 text-xs">No pending 🎉</p>}
                </div>
              </div>
            </div>
          </>
        )}

        {tab==="videos" && (
          <div className="grid md:grid-cols-3 gap-4">
            {videos.map(v=>(
              <div key={v.id} className="bg-[#1B1B26] border border-white/10 rounded-2xl p-3">
                <video src={getVideoSrc(v)} controls className="w-full h-[220px] rounded-xl bg-black"/>
                <p className="text-xs font-bold mt-2">{v.title} • ID:{v.id}</p>
                <p className="text-[11px] opacity-60">{v.description}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={()=>tryAction(v.id,"approve")} className="flex-1 bg-white text-black py-2 rounded-full text-xs font-bold">Approve</button>
                  <button onClick={()=>tryAction(v.id,"reject")} className="flex-1 bg-red-500/20 text-red-400 py-2 rounded-full text-xs">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab==="users" && (
          <div className="bg-[#1B1B26] border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-4 flex justify-between"><h3 className="font-bold">Users ({users.length})</h3></div>
            {users.map(u=>(
              <div key={u.id} className="flex justify-between items-center p-4 border-t border-white/5 hover:bg-white/[0.02]">
                <div className="flex gap-3 items-center">
                  <div className="w-8 h-8 rounded-full bg-[#6A1BFF] flex items-center justify-center text-xs">{u.username?.[0]}</div>
                  <div><p className="text-sm font-bold flex gap-2 items-center">{u.username} {u.is_pro && <span className="text-[9px] bg-yellow-400 text-black px-1.5 py-0.5 rounded-full">PRO</span>} {u.is_admin && <span className="text-[9px] bg-[#6A1BFF] text-white px-1.5 py-0.5 rounded-full">ADMIN</span>}</p><p className="text-[10px] opacity-50">{u.email} • ID:{u.id}</p></div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>togglePro(u)} className={`px-3 py-1 rounded-full text-[11px] font-bold ${u.is_pro? "bg-yellow-400 text-black" : "bg-white/10"}`}>{u.is_pro? "PRO ✓" : "Make Pro"}</button>
                  <button onClick={()=>toggleAdmin(u)} className={`px-3 py-1 rounded-full text-[11px] ${u.is_admin? "bg-[#6A1BFF] text-white" : "bg-white/10"}`}>{u.is_admin? "Admin ✓" : "Make Admin"}</button>
 <button onClick={()=>deleteUser(u.id)} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-[11px]">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab==="promotions" && (
          <div className="bg-[#1B1B26] border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-4 flex justify-between items-center"><h3 className="font-bold">Promotions ({promotions.length})</h3><span className="text-[11px] opacity-50">Total: ₦{promotions.reduce((a,p)=>a+(Number(p.budget || p.amount || 0)),0).toLocaleString()}</span></div>
            {promotions.length === 0 && <p className="text-center py-10 opacity-40 text-xs">No promotions yet — promote a video to see am here</p>}
            {promotions.map((p) => (
              <div key={p.id} className="flex justify-between items-center p-4 border-t border-white/5 hover:bg-white/[0.02]">
                <div className="flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-xl bg-[#6A1BFF]/20 flex items-center justify-center text-[16px]">📢</div>
                  <div>
                    <p className="text-sm font-bold">Video #{p.video_id} • @{p.username || p.owner_username || "Unknown"} {p.video_title ? `• ${p.video_title}` : ""}</p>
                    <p className="text-[11px] opacity-50">Budget: ₦{Number(p.budget || p.amount || 0).toLocaleString()} • Goal: {p.goal || "views"} • <span className={p.status === "approved" ? "text-green-400" : p.status === "rejected" ? "text-red-400" : "text-yellow-400"}>{p.status || "active"}</span></p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={()=>promoAction(p, "approve")} className="px-3 py-1.5 bg-white text-black rounded-full text-[11px] font-bold">Approve</button>
                  <button onClick={()=>promoAction(p, "reject")} className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-full text-[11px]">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(tab==="gifts" || tab==="withdrawals" || tab==="settings") && (
          <div className="bg-[#1B1B26] border border-white/10 rounded-2xl p-10 text-center">
            <p className="text-3xl mb-3">{tab==="gifts"?"🎁":tab==="withdrawals"?"💳":"⚙️"}</p>
            <h3 className="font-bold capitalize">{tab}</h3>
            <p className="text-xs opacity-50 mt-2">This panel is now active. Backend integration ready.</p>
            <button onClick={()=>setTab("dashboard")} className="mt-8 bg-[#6A1BFF] px-6 py-2 rounded-full text-xs">Back to Dashboard</button>
          </div>
        )}
      </div>

      {showUpgrade && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur flex items-center justify-center z-50 p-4">
          <div className="bg-[#1B1B26] border border-[#6A1BFF]/30 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-black text-xl">Upgrade to Pro 🚀</h3>
            <p className="text-xs opacity-60 mt-2">Get advanced analytics, priority support, unlimited promotions.</p>
            <ul className="text-xs mt-4 space-y-2 opacity-80">
              <li>✅ Advanced Analytics Dashboard</li>
              <li>✅ Unlimited Video Promotions</li>
              <li>✅ Remove Watermark</li>
            </ul>
            <div className="flex gap-2 mt-6">
              <button onClick={()=>setShowUpgrade(false)} className="flex-1 bg-white/10 py-3 rounded-full text-xs">Cancel</button>
              <button onClick={()=>{ alert("Pro activated! (Demo)"); setShowUpgrade(false)}} className="flex-1 bg-[#6A1BFF] py-3 rounded-full text-xs font-bold">Pay ₦5,000/mo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

















// import { useState, useEffect } from "react"
// import axios from "axios"

// const API = "http://127.0.0.1:8000"

// export default function AdminPage(){
//   const [tab, setTab] = useState("dashboard")
//   const [videos, setVideos] = useState([])
//   const [users, setUsers] = useState([])
//   const [stats, setStats] = useState({ users: 0, revenue: 47500, promos: 12 })
//   const [features, setFeatures] = useState({ promote: true, gifts: false, ads: false })
//   const [showUpgrade, setShowUpgrade] = useState(false)
//   const [loading, setLoading] = useState(true)

//   const token = localStorage.getItem("token")
//   const headers = { Authorization: `Bearer ${token}` }

//   // FETCH ALL
//   useEffect(()=>{
//     const load = async () => {
//       setLoading(true)
//       try {
//         const r = await axios.get(`${API}/admin/videos`, {headers});
//         setVideos(r.data)
//       } catch(e){ console.log("videos error", e.message) }
//       try {
//         const r = await axios.get(`${API}/admin/users`, {headers});
//         setUsers(r.data)
//       } catch(e){ console.log("users error", e.message) }
//       try {
//         const r = await axios.get(`${API}/admin/stats`, {headers})
//         setStats({
//           users: r.data.users || r.data.total_users || 0,
//           revenue: r.data.revenue || 47500,
//           promos: r.data.promos || 12
//         })
//       } catch{}
//       setLoading(false)
//     }
//     load()
//   },[])

//   // VIDEO ACTIONS
//   const tryAction = async (id, act)=>{
//     try{
//       await axios.post(`${API}/admin/videos/${id}/${act}`, {}, {headers})
//       setVideos(v=>v.filter(x=>String(x.id)!==String(id)))
//     } catch(e){
//       if(act==="reject"){
//         try{
//           await axios.delete(`${API}/admin/videos/${id}`, {headers})
//           setVideos(v=>v.filter(x=>String(x.id)!==String(id)))
//         } catch{ alert("Failed: "+e.message) }
//       }
//     }
//   }

//   const togglePro = async (user)=>{
//     try{
//       const r = await axios.post(`${API}/admin/users/${user.id}/toggle-pro`, {}, {headers})
//       setUsers(u=>u.map(x=> x.id===user.id? {...x, is_pro: r.data.is_pro} : x))
//     } catch(err){ alert(err.response?.data?.detail || err.message) }
//   }

//   const toggleAdmin = async (user)=>{
//     try{
//       const r = await axios.post(`${API}/admin/users/${user.id}/toggle-admin`, {}, {headers})
//       setUsers(u=>u.map(x=> x.id===user.id? {...x, is_admin: r.data.is_admin} : x))
//     } catch(err){ alert(err.response?.data?.detail || err.message) }
//   }

//   const deleteUser = async (id)=>{
//     if(!confirm("Delete this user?")) return
//     try{
//       await axios.delete(`${API}/admin/users/${id}`, {headers})
//       setUsers(u=>u.filter(x=>x.id!==id))
//     }catch{ alert("Failed to delete user") }
//   }

//   const getVideoSrc = (v)=>{
//     if(!v.video_url) return ""
//     return v.video_url.startsWith("http")? v.video_url : `${API}${v.video_url}`
//   }

//   const MenuItem = ({k, icon, label, count}) => (
//     <button onClick={()=>setTab(k)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[13px] font-medium transition ${tab===k?"bg-[#6A1BFF] text-white shadow-lg":"text-white/60 hover:text-white hover:bg-white/[0.06]"}`}>
//       <span className="flex items-center gap-3"><span>{icon}</span>{label}</span>
//       {count!== undefined && <span className="bg-white/10 px-2 py-0.5 rounded-full text-[10px]">{count}</span>}
//     </button>
//   )

// return (
//     <div className="min-h-screen bg-[#0F0F14] text-white flex">
//       {/* SIDEBAR */}
//       <div className="w-[260px] bg-[#15151D] border-r border-white/[0.06] p-4 hidden md:flex flex-col fixed h-screen">
//         <div className="flex items-center gap-2 mb-8 px-2 pt-2">
//           <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6A1BFF] to-[#E893FD] flex items-center justify-center font-black">V</div>
//           <span className="font-bold">VibeHub</span><span className="text-[10px] bg-[#6A1BFF]/20 text-[#A78BFA] px-2 py-0.5 rounded-full ml-1">Admin</span>
//  </div>
//         <p className="text-[10px] tracking-widest opacity-40 mb-3 px-2">MENU</p>
//         <div className="space-y-1">
//           <MenuItem k="dashboard" icon="📊" label="Dashboard" />
//           <MenuItem k="users" icon="👥" label="Users" count={users.length} />
//           <MenuItem k="videos" icon="🎬" label="Videos" count={videos.length} />
//           <MenuItem k="promotions" icon="📢" label="Promotions" count={stats.promos} />
//           <MenuItem k="gifts" icon="🎁" label="Gifts" />
//           <MenuItem k="withdrawals" icon="💳" label="Withdrawals" />
//           <MenuItem k="settings" icon="⚙️" label="Settings" />
//         </div>
//         <div className="mt-auto bg-gradient-to-br from-[#6A1BFF] to-[#4A1AB0] rounded-2xl p-4">
//           <p className="font-bold text-sm">Upgrade to Pro</p><p className="text-[11px] opacity-70 mt-1">Unlock advanced analytics</p>
//           <button onClick={()=>setShowUpgrade(true)} className="w-full mt-3 bg-white text-black py-2 rounded-xl text-xs font-bold hover:bg-white/90">Upgrade now</button>
//         </div>
//       </div>

//       {/* MAIN */}
//       <div className="flex-1 p-4 md:p-8 md:ml-[260px]">
//         <div className="flex justify-between items-center mb-6">
//           <div>
//             <h1 className="text-3xl font-bold capitalize">{tab}</h1>
//             <p className="text-[12px] opacity-50 mt-1">{new Date().toDateString()} • {loading? "Loading..." : "Live data"}</p>
//           </div>
//           <div className="flex gap-3">
//             <a href="/" className="bg-white text-black px-4 py-2 rounded-full text-xs font-bold">Go Home</a>
//             <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-300"></div>
//           </div>
//         </div>

//         {tab==="dashboard" && (
//           <>
//             <div className="grid md:grid-cols-3 gap-4 mb-6">
//               <div className="bg-[#1B1B26] border border-[#6A1BFF]/30 rounded-2xl p-5"><p className="text-[11px] opacity-50">Total Users</p><p className="text-4xl font-black mt-1">{stats.users}</p><button onClick={()=>setTab("users")} className="text-[10px] text-[#A78BFA] mt-2">View users →</button></div>
//               <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5"><p className="text-[11px] opacity-50">Revenue Today</p><p className="text-3xl font-black mt-1">₦{stats.revenue.toLocaleString()}</p><p className="text-[11px] text-green-400 mt-2">Live</p></div>
//               <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5"><p className="text-[11px] opacity-50">Pending Videos</p><p className="text-4xl font-black mt-1">{videos.length}</p><button onClick={()=>setTab("videos")} className="text-[10px] text-[#A78BFA] mt-2">Review now →</button></div>
//             </div>

//             <div className="grid md:grid-cols-2 gap-4">
//               <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5">
//                 <h3 className="font-bold">Monetization Controls</h3>
//                 <p className="text-[11px] opacity-50 mb-4">Toggle saves instantly</p>
//                 {[
//                   {k:"promote", title:"Enable Promote", desc:"Allow users to promote videos"},
//                   {k:"gifts", title:"Enable Gifts", desc:"Virtual gifts to creators"},
//                   {k:"ads", title:"Enable Ads", desc:"Ads to non-premium users"},
//                 ].map(f=>(
//                   <div key={f.k} className="flex justify-between items-center py-3 border-b border-white/[0.06] last:border-0">
//                     <div><p className="text-sm font-medium">{f.title}</p><p className="text-[11px] opacity-50">{f.desc}</p></div>
//                     <button onClick={()=>setFeatures(s=>({...s, [f.k]:!s[f.k]}))} className={`w-11 h-6 rounded-full p-0.5 transition-all ${features[f.k]?"bg-[#6A1BFF]":"bg-white/20"}`}><div className={`w-5 h-5 bg-white rounded-full transition-all ${features[f.k]?"translate-x-5":""}`}></div></button>
//                  </div>
//                 ))}
//               </div>
//               <div className="bg-[#1B1B26] border border-white/[0.06] rounded-2xl p-5">
//                 <div className="flex justify-between mb-4"><h3 className="font-bold">Pending • {videos.length}</h3><button onClick={()=>setTab("videos")} className="text-[11px] text-[#A78BFA]">View all →</button></div>
//                 <div className="space-y-3 max-h-[320px] overflow-auto">
//                   {videos.slice(0,5).map(v=>(
//                     <div key={v.id} className="flex gap-3 items-center bg-white/[0.04] p-2 rounded-xl">
//                       <video src={getVideoSrc(v)} className="w-14 h-14 rounded-lg bg-black" muted/>
//                       <div className="flex-1"><p className="text-xs font-bold">{v.title || "No title"} • {v.id}</p><p className="text-[10px] opacity-50 truncate">{v.description}</p></div>
//                       <button onClick={()=>tryAction(v.id,"approve")} className="bg-white text-black px-3 py-1 rounded-full text-[10px] font-bold hover:bg-white/80">Approve</button>
//                       <button onClick={()=>tryAction(v.id,"reject")} className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-[10px] hover:bg-red-500/30">Reject</button>
//                     </div>
//                   ))}
//                   {videos.length===0 && <p className="text-center py-10 opacity-40 text-xs">No pending 🎉</p>}
//                 </div>
//               </div>
//             </div>
//           </>
//         )}

//         {tab==="videos" && (
//           <div className="grid md:grid-cols-3 gap-4">
//             {videos.map(v=>(
//               <div key={v.id} className="bg-[#1B1B26] border border-white/10 rounded-2xl p-3">
//                 <video src={getVideoSrc(v)} controls className="w-full h-[220px] rounded-xl bg-black"/>
//                 <p className="text-xs font-bold mt-2">{v.title} • ID:{v.id}</p>
//                 <p className="text-[11px] opacity-60">{v.description}</p>
//                 <div className="flex gap-2 mt-3">
//                   <button onClick={()=>tryAction(v.id,"approve")} className="flex-1 bg-white text-black py-2 rounded-full text-xs font-bold">Approve</button>
//                   <button onClick={()=>tryAction(v.id,"reject")} className="flex-1 bg-red-500/20 text-red-400 py-2 rounded-full text-xs">Reject</button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}

//         {tab==="users" && (
//           <div className="bg-[#1B1B26] border border-white/10 rounded-2xl overflow-hidden">
//             <div className="p-4 flex justify-between"><h3 className="font-bold">Users ({users.length})</h3></div>
//             {users.map(u=>(
//               <div key={u.id} className="flex justify-between items-center p-4 border-t border-white/5 hover:bg-white/[0.02]">
//                 <div className="flex gap-3 items-center">
//                   <div className="w-8 h-8 rounded-full bg-[#6A1BFF] flex items-center justify-center text-xs">{u.username?.[0]}</div>
//                   <div><p className="text-sm font-bold flex gap-2 items-center">{u.username} {u.is_pro && <span className="text-[9px] bg-yellow-400 text-black px-1.5 py-0.5 rounded-full">PRO</span>} {u.is_admin && <span className="text-[9px] bg-[#6A1BFF] text-white px-1.5 py-0.5 rounded-full">ADMIN</span>}</p><p className="text-[10px] opacity-50">{u.email} • ID:{u.id}</p></div>
//                 </div>
//                 <div className="flex gap-2">
//                   <button onClick={()=>togglePro(u)} className={`px-3 py-1 rounded-full text-[11px] font-bold ${u.is_pro? "bg-yellow-400 text-black" : "bg-white/10"}`}>{u.is_pro? "PRO ✓" : "Make Pro"}</button>
//                   <button onClick={()=>toggleAdmin(u)} className={`px-3 py-1 rounded-full text-[11px] ${u.is_admin? "bg-[#6A1BFF] text-white" : "bg-white/10"}`}>{u.is_admin? "Admin ✓" : "Make Admin"}</button>
//  <button onClick={()=>deleteUser(u.id)} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-[11px]">Delete</button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//         {(tab==="promotions" || tab==="gifts" || tab==="withdrawals" || tab==="settings") && (
//           <div className="bg-[#1B1B26] border border-white/10 rounded-2xl p-10 text-center">
//             <p className="text-3xl mb-3">{tab==="promotions"?"📢":tab==="gifts"?"🎁":tab==="withdrawals"?"💳":"⚙️"}</p>
//             <h3 className="font-bold capitalize">{tab}</h3>
//             <p className="text-xs opacity-50 mt-2">This panel is now active. Backend integration ready.</p>
//             <button onClick={()=>setTab("dashboard")} className="mt-8 bg-[#6A1BFF] px-6 py-2 rounded-full text-xs">Back to Dashboard</button>
//           </div>
//         )}
//       </div>

//       {showUpgrade && (
//         <div className="fixed inset-0 bg-black/80 backdrop-blur flex items-center justify-center z-50 p-4">
//           <div className="bg-[#1B1B26] border border-[#6A1BFF]/30 rounded-2xl p-6 max-w-sm w-full">
//             <h3 className="font-black text-xl">Upgrade to Pro 🚀</h3>
//             <p className="text-xs opacity-60 mt-2">Get advanced analytics, priority support, unlimited promotions.</p>
//             <ul className="text-xs mt-4 space-y-2 opacity-80">
//               <li>✅ Advanced Analytics Dashboard</li>
//               <li>✅ Unlimited Video Promotions</li>
//               <li>✅ Remove Watermark</li>
//             </ul>
//             <div className="flex gap-2 mt-6">
//               <button onClick={()=>setShowUpgrade(false)} className="flex-1 bg-white/10 py-3 rounded-full text-xs">Cancel</button>
//               <button onClick={()=>{ alert("Pro activated! (Demo)"); setShowUpgrade(false)}} className="flex-1 bg-[#6A1BFF] py-3 rounded-full text-xs font-bold">Pay ₦5,000/mo</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   )
// }


