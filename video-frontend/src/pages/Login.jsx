import { useState } from "react"
const API = "https://vibehub-cdvr.onrender.com"

export default function Login({ setPage, setUser, setToken }) {
  const [form, setForm] = useState({ username: "", password: "" })
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    if (!form.username || !form.password) return alert("Fill all");
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append("username", form.username);
      fd.append("password", form.password)
      const res = await fetch(`${API}/auth/login`, { method: "POST", body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Login failed")
      localStorage.setItem("token", data.access_token)
      localStorage.setItem("username", data.username || form.username)
      setToken(data.access_token);
      setUser(data.username || form.username)
      setPage("dashboard")
    } catch (e) { alert(e.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 relative overflow-hidden">
      {/* Teal glow behind glass - like your feed accent */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-[#00C2A8]/20 rounded-full blur-[100px]" />
      <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-[#00C2A8]/10 rounded-full blur-[100px]" />

      <div className="relative w-full max-w-[350px] bg-white/[0.07] backdrop-blur-xl border border-white/15 rounded-[28px] p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
        {/* Logo - matches feed: white Vibe + teal Hub */}
        <h1 className="text-[32px] font-bold text-center leading-none">
          Vibe<span className="text-[#00C2A8]">Hub</span>
        </h1>
        <p className="text-center text-[13px] text-white/50 -mt-2">Welcome back</p>

        <div className="space-y-3 pt-1">
          <input
            value={form.username}
            onChange={e => setForm({ ...form, username: e.target.value })}
            placeholder="Username"
            className="w-full bg-white/[0.08] border border-white/10 rounded-full px-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
          />
          <input
            type="password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="Password"
            className="w-full bg-white/[0.08] border border-white/10 rounded-full px-5 py-3.5 text-[13px] outline-none placeholder:text-white/40 focus:border-[#00C2A8]/60"
          />
        </div>

        {/* Teal button - same teal as your feed + button */}
        <button
          onClick={handle}
          disabled={loading}
          className="w-full bg-[#00C2A8] text-black py-3.5 rounded-full font-bold text-[14px] hover:bg-[#00d8b8] active:scale-[0.98] transition"
        >
          {loading ? "..." : "Enter Feed"}
        </button>

        <p className="text-center text-[12px] text-white/40">
          No accounst?{" "}
          <span onClick={() => setPage("register")} className="text-[#00C2A8] font-semibold cursor-pointer">
            Register
          </span>
        </p>

        <button onClick={() => setPage("dashboard")} className="w-full text-center text-[11px] text-white/30 hover:text-white/50">
          Skip → Guest
        </button>
      </div>
    </div>
  )
}
















