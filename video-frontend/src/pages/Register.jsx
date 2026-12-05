
import { useState } from "react"
const API = "http://127.0.0.1:8000"

export default function Register({ setPage }) {
  const [form, setForm] = useState({ username:"", email:"", password:"" })
  const [loading, setLoading] = useState(false)

  const handle = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/auth/register`, {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if(!res.ok) throw new Error(data.detail)
      alert("Registered! Login now")
      setPage("login")
    } catch(e){ alert(e.message) } finally{ setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-[350px] bg-zinc-900/60 border border-white/10 rounded-[24px] p-6 space-y-4">
        <h1 className="text-2xl font-bold text-center">Create Account</h1>
        <input value={form.username} onChange={e=>setForm({...form, username:e.target.value})} placeholder="Username" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
        <input value={form.email} onChange={e=>setForm({...form, email:e.target.value})} placeholder="Email" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
        <input type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} placeholder="Password" className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-3 text-[13px] outline-none" />
        <button onClick={handle} disabled={loading} className="w-full bg-[#7c3aed] py-3 rounded-full font-semibold">{loading?"...":"Register"}</button>
        <p className="text-center text-[12px] text-white/40">Have account? <span onClick={()=>setPage("login")} className="text-white underline cursor-pointer">Login</span></p>
      </div>
    </div>
  )
}













// import { useState } from "react";
// import { useNavigate, Link } from "react-router-dom";
// import axios from "axios";

// export default function Register() {
//   const [form, setForm] = useState({ username: "", email: "", password: "" });
//   const [loading, setLoading] = useState(false);
//   const navigate = useNavigate();

//   const handleRegister = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     try {
//       await axios.post("http://127.0.0.1:8000/users/", form);
//       alert("Account created! Now login");
//       navigate("/login");
//     } catch (err) {
//       alert(err.response?.data?.detail || "Register failed");
//     }
//     setLoading(false);
//   };

//   return (
//     <div className="min-h-screen bg-black flex items-center justify-center p-4">
//       <div className="w-full max-w-sm bg-white/10 backdrop-blur-xl border border-white/20 rounded-[2rem] p-8">

//         {/* VH LOGO - LOCKED */}
//         <div className="flex flex-col items-center mb-8">
//           <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center font-black text-white text-xl">
//             VH
//           </div>
//           <h1 className="text-white text-2xl font-bold mt-4 tracking-tight">VibeHub</h1>
//           <p className="text-white/60 text-sm mt-1">Create account</p>
//         </div>

//         <form onSubmit={handleRegister} className="space-y-4">
//           <input
//             type="text"
//             placeholder="Username"
//             className="w-full bg-white/10 border border-white/20 rounded-full px-5 py-3.5 text-white placeholder:text-white/40 outline-none focus:border-violet-500/50 transition"
//             value={form.username}
//             onChange={(e) => setForm({...form, username: e.target.value })}
//             required
//           />
//           <input
//             type="email"
//             placeholder="Email"
//             className="w-full bg-white/10 border border-white/20 rounded-full px-5 py-3.5 text-white placeholder:text-white/40 outline-none focus:border-violet-500/50 transition"
//             value={form.email}
//             onChange={(e) => setForm({...form, email: e.target.value })}
//             required
//           />
//           <input
//             type="password"
//             placeholder="Password"
//             className="w-full bg-white/10 border border-white/20 rounded-full px-5 py-3.5 text-white placeholder:text-white/40 outline-none focus:border-violet-500/50 transition"
//             value={form.password}
//             onChange={(e) => setForm({...form, password: e.target.value })}
//             required
//           />
//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full bg-white text-black rounded-full py-3.5 font-semibold hover:bg-white/90 transition"
//           >
//             {loading? "..." : "Create Account"}
//           </button>
//         </form>

//         <p className="text-center text-white/60 text-sm mt-6">
//           Have account? <Link to="/login" className="text-white font-semibold">Login</Link>
//         </p>
//       </div>
//     </div>
//   );
// }