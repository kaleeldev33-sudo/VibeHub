import { useState } from "react"
const API = "http://127.0.0.1:8000"

export default function Login({ setPage, setUser, setToken }) {
  const [form, setForm] = useState({ username:"", password:"" })
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    if(!form.username ||!form.password) return alert("Fill all");
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append("username", form.username);
      fd.append("password", form.password)
      const res = await fetch(`${API}/auth/login`, { method:"POST", body: fd })
      const data = await res.json()
      if(!res.ok) throw new Error(data.detail || "Login failed")
      localStorage.setItem("token", data.access_token)
      localStorage.setItem("username", data.username || form.username)
      setToken(data.access_token);
      setUser(data.username || form.username)
      setPage("dashboard")
    } catch(e){ alert(e.message) } finally{ setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-[350px] bg-zinc-900/60 border border-white/10 rounded-[24px] p-6 space-y-4">
        <h1 className="text-3xl font-bold text-center">VibeHub</h1>
        <input value={form.username} onChange={e=>setForm({...form, username:e.target.value})} placeholder="Username" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
        <input type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} placeholder="Password" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
        <button onClick={handle} disabled={loading} className="w-full bg-[#7c3aed] py-3 rounded-full font-semibold">{loading?"...":"Enter Feed"}</button>
        <p className="text-center text-[12px] text-white/40">No account? <span onClick={()=>setPage("register")} className="text-white underline cursor-pointer">Register</span></p>
        <button onClick={()=>setPage("dashboard")} className="w-full text-center text-[11px] text-white/30">Skip → Guest</button>
      </div>
    </div>
  )
}

















// import { useState } from "react"
// const API = "http://127.0.0.1:8000"

// export default function Login({ setPage, setUser, setToken }) {
//   const [form, setForm] = useState({ username:"", password:"" })
//   const [loading, setLoading] = useState(false)

//   const handle = async () => {
//     setLoading(true)
//     try {
//       const fd = new FormData()
//       fd.append("username", form.username); fd.append("password", form.password)
//       const res = await fetch(`${API}/auth/login`, { method:"POST", body: fd })
//       const data = await res.json()
//       if(!res.ok) throw new Error(data.detail)
//       localStorage.setItem("token", data.access_token)
//       localStorage.setItem("username", data.username || form.username)
//       setToken(data.access_token); setUser(data.username || form.username)
//       setPage("dashboard")
//     } catch(e){ alert(e.message) } finally{ setLoading(false) }
//   }

//   return (
//     <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
//       <div className="w-full max-w-[350px] bg-zinc-900/60 border border-white/10 rounded-[24px] p-6 space-y-4">
//         <h1 className="text-3xl font-bold text-center">VibeHub</h1>
//         <input value={form.username} onChange={e=>setForm({...form, username:e.target.value})} placeholder="Username" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
//         <input type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} placeholder="Password" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
//         <button onClick={handle} disabled={loading} className="w-full bg-[#7c3aed] py-3 rounded-full font-semibold">{loading?"...":"Enter Feed"}</button>
//         <p className="text-center text-[12px] text-white/40">No account? <span onClick={()=>setPage("register")} className="text-white underline cursor-pointer">Register</span></p>
//         <button onClick={()=>setPage("dashboard")} className="w-full text-center text-[11px] text-white/30">Skip → Guest</button>
//       </div>
//     </div>
//   )
// }









