export default function EarnCoinsPage({ setPage }) {
  return (
    <div className="min-h-screen bg-black text-white max-w-[430px] mx-auto p-4">
      <div className="flex justify-between items-center"><button onClick={()=>setPage("wallet")}>←</button><h1 className="font-bold">Earn Coins</h1><span>VH VH</span></div>
      <div className="mt-4 p-4 rounded-2xl border border-cyan-500 bg-zinc-900 text-center"><p>Your Balance</p><p className="text-3xl font-black text-cyan-400">1,500 Coins</p></div>
      <div className="mt-4 p-4 rounded-2xl border border-purple-500 bg-zinc-900"><p className="font-bold">Invite & Earn 200 Coins per friend</p><button className="mt-2 w-full py-2 rounded-xl bg-purple-600">Invite Now</button></div>
      <div className="mt-6 space-y-3">
        <div className="p-3 rounded-xl bg-zinc-900 flex justify-between"><span>Daily Check-in 10 Coins</span><button className="border border-green-400 px-3 rounded">Claim</button></div>
        <div className="p-3 rounded-xl bg-zinc-900 flex justify-between"><span>Watch 5 Videos 20 Coins</span><button className="border border-cyan-400 px-3 rounded">Continue</button></div>
        <div className="p-3 rounded-xl bg-zinc-900 flex justify-between"><span>Post a Video 50 Coins</span><button className="border border-cyan-400 px-3 rounded">Claim</button></div>
      </div>
    </div>
  )
}
