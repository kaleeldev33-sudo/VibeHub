// import { useState } from "react"
// const API = "https://vibehub-cdvr.onrender.com"

// export default function Register({ setPage }) {
//   const [form, setForm] = useState({ username: "", email: "", password: "" })
//   const [loading, setLoading] = useState(false)

//   const handle = async () => {
//     setLoading(true)
//     try {
//       const res = await fetch(`${API}/auth/register`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(form)
//       })
//       const data = await res.json()
//       if (!res.ok) throw new Error(data.detail)
//       alert("Registered! Login now")
//       setPage("login")
//     } catch (e) { alert(e.message) } finally { setLoading(false) }
//   }

//   return (
//     <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 relative overflow-hidden">
//       {/* Teal glow behind glass - same as Login */}
//       <div className="absolute -top-20 -left-20 w-72 h-72 bg-[#00C2A8]/20 rounded-full blur-[100px]" />
//       <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-[#00C2A8]/10 rounded-full blur-[100px]" />

//       <div className="relative w-full max-w-[350px] bg-white/[0.07] backdrop-blur-xl border border-white/15 rounded-[28px] p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
//         {/* Logo - matches Login + Feed */}
//         <h1 className="text-[32px] font-bold text-center leading-none">
//           Vibe<span className="text-[#00C2A8]">Hub</span>
//         </h1>
//         <p className="text-center text-[13px] text-white/50 -mt-2">Create Account</p>

//         <div className="space-y-3 pt-1">
//           <input
//             value={form.username}
//             onChange={e => setForm({ ...form, username: e.target.value })}
//             placeholder="Username"
//             className="w-full bg-white/[0.08] border border-white/10 rounded-full px-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
//           />
//           <input
//             value={form.email}
//             onChange={e => setForm({ ...form, email: e.target.value })}
//             placeholder="Email"
//             className="w-full bg-white/[0.08] border border-white/10 rounded-full px-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
//           />
//           <input
//             type="password"
//             value={form.password}
//             onChange={e => setForm({ ...form, password: e.target.value })}
//             placeholder="Password"
//             className="w-full bg-white/[0.08] border border-white/10 rounded-full px-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
//           />
//         </div>

//         {/* Teal button - same as Login */}
//         <button
//           onClick={handle}
//           disabled={loading}
//           className="w-full bg-[#00C2A8] text-black py-3.5 rounded-full font-bold text-[14px] hover:bg-[#00d8b8] active:scale-[0.98] transition"
//         >
//           {loading ? "..." : "Register"}
//         </button>

//         <p className="text-center text-[12px] text-white/40">
//           Have account?{" "}
//           <span onClick={() => setPage("login")} className="text-[#00C2A8] font-semibold cursor-pointer">
//             Login
//           </span>
//         </p>
//       </div>
//     </div>
//   )
// }


import { useState } from "react"
const API = "https://vibehub-cdvr.onrender.com"

export default function Register({ setPage }) {
  const [form, setForm] = useState({ username: "", email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handle = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      alert("Registered! Login now")
      setPage("login")
    } catch (e) { alert(e.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 relative overflow-hidden">
      {/* Teal glow behind glass - same as Login */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-[#00C2A8]/20 rounded-full blur-[100px]" />
      <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-[#00C2A8]/10 rounded-full blur-[100px]" />

      <div className="relative w-full max-w-[350px] bg-white/[0.07] backdrop-blur-xl border border-white/15 rounded-[28px] p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
        {/* Logo - matches Login + Feed */}
        <h1 className="text-[32px] font-bold text-center leading-none">
          Vibe<span className="text-[#00C2A8]">Hub</span>
        </h1>
        <p className="text-center text-[13px] text-white/50 -mt-2">Create Account</p>

        <div className="space-y-3 pt-1">
          {/* Username - with User icon */}
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>
            </span>
            <input
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
              placeholder="Username"
              className="w-full bg-white/[0.08] border border-white/10 rounded-full pl-12 pr-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
            />
          </div>

          {/* Email - with Mail icon */}
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>
            </span>
            <input
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              className="w-full bg-white/[0.08] border border-white/10 rounded-full pl-12 pr-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
            />
          </div>

          {/* Password - with Lock + Eye icon */}
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
            </span>
            <input
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="Password"
              className="w-full bg-white/[0.08] border border-white/10 rounded-full pl-12 pr-12 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80"
            >
              {showPassword ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.9 4.2A9.9 9.9 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.3 3.3M6.1 6.1A17 17 0 0 0 2 12s3.5 8 10 8c1.1 0 2.1-.2 3-.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" /></svg>
              )}
            </button>
          </div>
        </div>

        {/* Teal button - same as Login */}
        <button
          onClick={handle}
          disabled={loading}
          className="w-full bg-[#00C2A8] text-black py-3.5 rounded-full font-bold text-[14px] hover:bg-[#00d8b8] active:scale-[0.98] transition"
        >
          {loading ? "..." : "Register"}
        </button>

        <p className="text-center text-[12px] text-white/40">
          Have account?{" "}
          <span onClick={() => setPage("login")} className="text-[#00C2A8] font-semibold cursor-pointer">
            Login
          </span>
        </p>
      </div>
    </div>
  )
}
