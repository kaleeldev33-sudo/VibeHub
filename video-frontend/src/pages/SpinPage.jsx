import { useState } from "react"

export default function SpinPage({ setPage }) {
  const [spinning, setSpinning] = useState(false)
  const [angle, setAngle] = useState(0)
  const [coins, setCoins] = useState(1500)
  const [freeLeft, setFreeLeft] = useState(1)

  const rewards = ["Jackpot 1000", "50 Coins", "100 Coins", "Gift", "500 Coins", "Try Again"]

  const spin = () => {
    if (spinning) return
    if (freeLeft <= 0 && coins < 100) { alert("Buy coins first!"); return }

    setSpinning(true)
    const randomAngle = 720 + Math.random() * 1800
    setAngle(prev => prev + randomAngle)

    setTimeout(() => {
      setSpinning(false)
      // backend go decide reward here
      const win = rewards[Math.floor(Math.random() * rewards.length)]
      alert(`You got: ${win}`)
      if (freeLeft > 0) setFreeLeft(freeLeft - 1)
      else setCoins(c => c - 100)
    }, 3000)
  }

  return (
    <div className="min-h-screen bg-black text-white max-w-[430px] mx-auto pb-20">
      <div className="flex items-center justify-between p-4">
        <button onClick={()=>setPage("wallet")} className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center">←</button>
        <h1 className="font-bold">Spin & Win</h1>
        <span className="font-black text-cyan-400">VH <span className="text-fuchsia-500">VH</span></span>
      </div>

      {/* Wheel */}
      <div className="flex flex-col items-center mt-6">
        <div className="relative w-72 h-72 rounded-full border-4 border-fuchsia-500/30 shadow-[0_0_30px_rgba(236,72,153,0.4)] flex items-center justify-center"
          style={{ transform: `rotate(${angle}deg)`, transition: spinning ? "transform 3s cubic-bezier(0.17, 0.67, 0.12, 0.99)" : "none" }}>
          <div className="absolute w-full h-full rounded-full bg-[conic-gradient(from_0deg,#a855f7,#06b6d4,#22c55e,#eab308,#ef4444,#a855f7)] opacity-80"></div>
          <div className="absolute w-20 h-20 bg-black rounded-full border-2 border-white flex items-center justify-center font-black">VH</div>
        </div>
        <div className="w-0 h-0 border-l-[15px] border-r-[15px] border-b-[25px] border-l-transparent border-r-transparent border-b-cyan-400 -mt-2 rotate-180"></div>
      </div>

      {/* Balance & Button */}
      <div className="p-4 mt-6">
        <div className="rounded-2xl border border-cyan-500/40 p-4 bg-zinc-900/60 text-center">
          <p className="text-3xl font-black text-cyan-400">{coins} Coins</p>
          <p className="text-xs text-zinc-400">Available Balance</p>
          <button onClick={spin} disabled={spinning} className="mt-4 w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-500 font-black text-lg disabled:opacity-50">
            {spinning ? "Spinning..." : freeLeft > 0 ? "FREE SPIN NOW" : "SPIN NOW 100 Coins"}
          </button>
          <p className="text-xs text-cyan-300 mt-3">Daily Free Spin: {freeLeft} left • Max 5 paid spins per day</p>
          <p className="text-[10px] text-zinc-500 mt-1">Odds: Jackpot 2% • 500 Coins 8% • 100/50 Coins 30% • Gift 20% • Try Again 40%</p>
        </div>

        <h3 className="font-bold mt-6 mb-3">Recent Winners</h3>
        <div className="space-y-2">
          <div className="p-3 rounded-xl bg-zinc-900 border border-green-500/50 flex justify-between"><span className="text-sm"><b>@maikobee</b> won 1000 coins</span><span className="text-xs text-zinc-500">Just now</span></div>
          <div className="p-3 rounded-xl bg-zinc-900 border border-cyan-500/30 flex justify-between"><span className="text-sm"><b>@lux_gamer</b> won 500 coins</span><span className="text-xs text-zinc-500">2m ago</span></div>
        </div>
      </div>
    </div>
  )
}