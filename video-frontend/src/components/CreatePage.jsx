import { useState, useRef, useEffect } from "react";

export default function CreatePage({ setPage, onVideoCreated, user }) {
  const videoRef = useRef(null);
  const previewRef = useRef(null);
  const audioRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facing, setFacing] = useState("user");
  const [filter, setFilter] = useState("none");
  const [beauty, setBeauty] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [timer, setTimer] = useState(0);
  const [effect, setEffect] = useState("none");
  const [mode, setMode] = useState("PHOTO");
  const [showFilters, setShowFilters] = useState(false);
  const [showSounds, setShowSounds] = useState(false);
  const [showEffects, setShowEffects] = useState(false);
  const [caption, setCaption] = useState("");
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [recordedFile, setRecordedFile] = useState(null);
  const [selectedSound, setSelectedSound] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [uploading, setUploading] = useState(false);

  // SAME AS FEED
  const T = { bg: "#121212", card: "#1C1C1C", border: "#2A2A2A", text: "#FFFFFF", muted: "#A8A8A8", accent: "#7FB3B0" };

  // SAME DP AS FEED - kaleel -> KA
  const getInitials = (name) => {
    if (!name) return "??";
    const clean = String(name).replace("@", "").replace("_", " ").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };
  const getAvatarColor = (name) => {
    const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"];
    let sum = 0; for (let c of (name || "?")) sum += c.charCodeAt(0);
    return colors[sum % colors.length];
  };
  const displayUser = user || localStorage.getItem("username") || "you";

  const filters = [
    { name: "Normal", value: "none" },
    { name: "Vivid", value: "contrast(1.3) saturate(1.4)" },
    { name: "Warm", value: "sepia(0.25)" },
    { name: "B&W", value: "grayscale(1)" },
    { name: "Vibe", value: "hue-rotate(260deg) saturate(1.3)" },
  ];
  const effects = [
    { name: "None", value: "none" },
    { name: "Zoom", value: "scale(1.2)" },
    { name: "Mirror", value: "scaleX(-1)" },
    { name: "Tilt", value: "rotate(5deg)" },
  ];
  const sounds = [
    { id: 1, name: "Original", url: null },
    { id: 2, name: "Amapiano", url: "https://cdn.pixabay.com/audio/2022/03/24/audio_115b9d14f3.mp3" },
    { id: 3, name: "Afrobeat", url: "https://cdn.pixabay.com/audio/2022/06/07/audio_b9bd4170e8.mp3" },
    { id: 4, name: "Lo-fi", url: "https://cdn.pixabay.com/audio/2022/03/10/audio_115b9e9a48.mp3" },
  ];

  useEffect(() => {
    let s;
    const start = async () => {
      try {
        s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: true });
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch (e) {}
    };
    if (!recordedUrl) start();
    return () => { if (s) s.getTracks().forEach(t => t.stop()); };
  }, [facing, recordedUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.9;
      if (selectedSound?.url) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
    }
    if (previewRef.current) previewRef.current.playbackRate = speed;
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [selectedSound, speed, recordedUrl]);

  useEffect(() => {
    if (countdown > 0) { const t = setTimeout(() => setCountdown(c => c - 1), 1000); return () => clearTimeout(t); }
  }, [countdown]);

  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); };

  const doCapture = () => {
    if (mode === "PHOTO") {
      const c = document.createElement("canvas"); c.width = 430; c.height = 800;
      const ctx = c.getContext("2d"); ctx.filter = filter; ctx.drawImage(videoRef.current, 0, 0, 430, 800);
      c.toBlob((blob) => {
        const file = new File([blob], "photo.jpg", { type: "image/jpeg" });
        setRecordedFile(file); setRecordedUrl(URL.createObjectURL(file));
      });
    } else document.getElementById("file-input").click();
  };

  const handleCapture = () => {
    if (timer > 0) { setCountdown(timer); setTimeout(() => doCapture(), timer * 1000); }
    else doCapture();
  };

  const onFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setRecordedFile(f); setRecordedUrl(URL.createObjectURL(f));
  };

  const create = async () => {
    if (!recordedFile && !recordedUrl) return alert("Pick video first");
    setUploading(true);
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      if (!token) throw new Error("No token! Login again");
      const formData = new FormData();
      formData.append("title", caption || "My VibeHub");
      formData.append("description", caption || "My VibeHub");
      formData.append("category", "general");
      formData.append("sound_name", selectedSound?.name || "Original sound");
      formData.append("sound_url", selectedSound?.url || "");
      if (recordedFile) formData.append("file", recordedFile);
      else {
        const res = await fetch(recordedUrl);
        const blob = await res.blob();
        formData.append("file", new File([blob], "vibehub.mp4", { type: blob.type || "video/mp4" }));
      }
      const resp = await fetch("http://127.0.0.1:8000/videos/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!resp.ok) { const err = await resp.text(); throw new Error(err); }
      const data = await resp.json();
      onVideoCreated && onVideoCreated(data);
      stopCam(); setPage("dashboard");
    } catch (e) { alert("Upload fail: " + e.message); }
    finally { setUploading(false); }
  };

  const sideBtn = { width: 62, height: 54, borderRadius: 16, background: "rgba(0,0,0,0.55)", border: `1px solid ${T.border}`, color: "white", fontSize: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, backdropFilter: "blur(12px)", cursor: "pointer" };
  const sideActive = { ...sideBtn, background: "rgba(127,179,176,0.22)", border: `1px solid ${T.accent}`, color: "#D6F0EE" };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 430, background: T.bg, minHeight: "100vh", position: "relative", display: "flex", flexDirection: "column" }}>

        {/* HEADER - SAME AS FEED */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 10px" }}>
          <button onClick={() => { stopCam(); setPage("dashboard"); }} style={{ width: 32, height: 32, borderRadius: 999, background: T.card, color: "white", border: `1px solid ${T.border}`, cursor: "pointer" }}>✕</button>
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", color: T.text }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: getAvatarColor(displayUser), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff" }}>{getInitials(displayUser)}</div>
        </div>

        <div style={{ padding: "0 16px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: T.text }}>Create</h1>
          <button onClick={() => setFacing(f => f === "user" ? "environment" : "user")} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: "7px 14px", color: T.text, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>⇄ Flip camera</button>
        </div>

        <div style={{ display: "flex", justifyContent: "center", padding: "0 16px 10px" }}>
          <button onClick={() => setShowSounds(!showSounds)} style={{ display: "flex", alignItems: "center", gap: 8, background: selectedSound ? "rgba(127,179,176,0.18)" : T.card, border: selectedSound ? `1px solid ${T.accent}` : `1px solid ${T.border}`, borderRadius: 999, padding: "9px 18px", color: selectedSound ? "#D6F0EE" : "white", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🎵 {selectedSound ? selectedSound.name : "Add sound"}</button>
        </div>

        {/* CAMERA */}
        <div style={{ flex: 1, background: "#000", position: "relative", overflow: "hidden", margin: "0 16px", borderRadius: 16, border: `1px solid ${T.border}`, minHeight: 380 }}>
          {countdown > 0 && <div style={{ position: "absolute", inset: 0, zIndex: 30, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 80, fontWeight: 900 }}>{countdown}</div>}
          {!recordedUrl ? (
            <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", filter: beauty ? filter + " blur(0.6px) brightness(1.1)" : filter, transform: `${effect !== "none" ? effect + " " : ""}${facing === "user" ? "scaleX(-1)" : ""}` }} />
          ) : recordedFile?.type?.startsWith("image") ? (
            <img src={recordedUrl} style={{ width: "100%", height: "100%", objectFit: "cover", filter: filter, transform: effect }} />
          ) : (
            <video ref={previewRef} src={recordedUrl} autoPlay loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover", filter: filter, transform: effect }} />
          )}

          <div style={{ position: "absolute", right: 10, top: 14, display: "flex", flexDirection: "column", gap: 10, zIndex: 5 }}>
            <button onClick={() => setSpeed(s => s === 1 ? 0.5 : s === 0.5 ? 2 : 1)} style={speed !== 1 ? sideActive : sideBtn}><span>⚡️</span>{speed}x</button>
            <button onClick={() => setTimer(t => t === 0 ? 3 : t === 3 ? 10 : 0)} style={timer !== 0 ? sideActive : sideBtn}><span>⏱️</span>{timer === 0 ? "Timer" : timer + "s"}</button>
            <button onClick={() => setBeauty(!beauty)} style={beauty ? sideActive : sideBtn}><span>✨</span>{beauty ? "ON" : "Beauty"}</button>
            <button onClick={() => { setShowFilters(!showFilters); setShowSounds(false); setShowEffects(false); }} style={filter !== "none" ? sideActive : sideBtn}><span>🎨</span>Filters</button>
            <button onClick={() => { setShowEffects(!showEffects); setShowFilters(false); setShowSounds(false); }} style={effect !== "none" ? sideActive : sideBtn}><span>⭐️</span>Effects</button>
          </div>
          {selectedSound?.url && <audio ref={audioRef} src={selectedSound.url} loop />}

          {showFilters && (
            <div style={{ position: "absolute", bottom: 70, left: 0, right: 0, background: "rgba(0,0,0,0.85)", padding: 12, display: "flex", gap: 8, overflowX: "auto" }}>
              {filters.map(f => <button key={f.name} onClick={() => setFilter(f.value)} style={{ padding: "7px 16px", borderRadius: 999, fontSize: 12, fontWeight: 600, border: "none", background: filter === f.value ? T.accent : "rgba(255,255,255,0.12)", color: filter === f.value ? "#121212" : "white", cursor: "pointer" }}>{f.name}</button>)}
            </div>
          )}
          {showEffects && (
            <div style={{ position: "absolute", bottom: 70, left: 0, right: 0, background: "rgba(0,0,0,0.85)", padding: 12, display: "flex", gap: 8, overflowX: "auto" }}>
              {effects.map(e => <button key={e.name} onClick={() => setEffect(e.value)} style={{ padding: "7px 16px", borderRadius: 999, fontSize: 12, border: "none", background: effect === e.value ? T.accent : "rgba(255,255,255,0.12)", color: effect === e.value ? "#121212" : "white", cursor: "pointer" }}>{e.name}</button>)}
            </div>
          )}
          {showSounds && (
            <div style={{ position: "absolute", bottom: 70, left: 0, right: 0, background: T.card, padding: 14, borderTop: `1px solid ${T.accent}`, zIndex: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}><span style={{ color: "white", fontSize: 13, fontWeight: 700 }}>Sounds</span><button onClick={() => setShowSounds(false)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer" }}>✕</button></div>
              <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
                {sounds.map(s => <button key={s.id} onClick={() => setSelectedSound(s.url ? s : null)} style={{ padding: "8px 16px", borderRadius: 999, fontSize: 12, border: "none", background: selectedSound?.id === s.id ? T.accent : "rgba(255,255,255,0.12)", color: selectedSound?.id === s.id ? "#121212" : "white", whiteSpace: "nowrap", cursor: "pointer" }}>{s.name}</button>)}
              </div>
            </div>
          )}
          {recordedUrl && <div style={{ position: "absolute", bottom: 12, left: 12, right: 12 }}><input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add caption..." style={{ width: "100%", background: "rgba(0,0,0,0.55)", border: `1px solid ${T.border}`, borderRadius: 999, padding: "11px 16px", color: "white", fontSize: 13, outline: "none", boxSizing: "border-box" }} /></div>}
        </div>

        {!recordedUrl && (
          <div style={{ padding: "12px 16px 0" }}>
            <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add caption... #vibe" style={{ width: "100%", background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: "11px 16px", color: T.text, fontSize: 13, outline: "none", boxSizing: "border-box" }} />
          </div>
        )}

        <div style={{ padding: "12px 16px", display: "flex", justifyContent: "center", gap: 6 }}>
          {["10m", "60s", "15s", "PHOTO", "TEXT"].map(m => <button key={m} onClick={() => setMode(m)} style={{ padding: "7px 14px", borderRadius: 999, fontSize: 11, fontWeight: 800, border: `1px solid ${T.border}`, background: mode === m ? "white" : T.card, color: mode === m ? "black" : T.muted, cursor: "pointer" }}>{m}</button>)}
        </div>

        <div style={{ padding: "0 20px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <label style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", border: `1px solid ${T.border}`, cursor: "pointer" }}>
            {recordedUrl ? <img src={recordedUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: T.card, display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, fontSize: 9, fontWeight: 700 }}>GALLERY</div>}
            <input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} />
          </label>
          <button onClick={handleCapture} style={{ width: 68, height: 68, borderRadius: 999, background: "white", padding: 3, border: `2px solid ${T.accent}`, cursor: "pointer" }}><div style={{ width: "100%", height: "100%", borderRadius: 999, background: mode === "PHOTO" ? "white" : T.accent, border: "2px solid black" }}></div></button>
          <button onClick={() => { setRecordedUrl(null); setRecordedFile(null); if (audioRef.current) audioRef.current.pause(); }} style={{ width: 48, height: 48, borderRadius: 12, background: T.card, border: `1px solid ${T.border}`, color: T.muted, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>CLEAR</button>
        </div>

        <div style={{ display: "flex", justifyContent: "center", padding: "0 16px 20px" }}>
          <button onClick={create} disabled={uploading} style={{ background: uploading ? "#5A8F8B" : T.accent, color: "#121212", fontWeight: 800, fontSize: 13, padding: "13px 36px", borderRadius: 999, border: "none", width: "100%", cursor: "pointer" }}>{uploading ? "UPLOADING..." : "CREATE ✓"}</button>
        </div>
      </div>
    </div>
  );
}












//  import { useState, useRef, useEffect } from "react";
// export default function CreatePage({ setPage, onVideoCreated }) {
//   const videoRef = useRef(null);
//   const previewRef = useRef(null);
//   const audioRef = useRef(null);
//   const [stream, setStream] = useState(null);
//   const [facing, setFacing] = useState("user");
//   const [filter, setFilter] = useState("none");
//   const [beauty, setBeauty] = useState(false);
//   const [speed, setSpeed] = useState(1);
//   const [timer, setTimer] = useState(0);
//   const [effect, setEffect] = useState("none");
//   const [mode, setMode] = useState("PHOTO");
//   const [showFilters, setShowFilters] = useState(false);
//   const [showSounds, setShowSounds] = useState(false);
//   const [showEffects, setShowEffects] = useState(false);
//   const [caption, setCaption] = useState("");
//   const [recordedUrl, setRecordedUrl] = useState(null);
//   const [recordedFile, setRecordedFile] = useState(null);
//   const [selectedSound, setSelectedSound] = useState(null);
//   const [countdown, setCountdown] = useState(0);
//   const [uploading, setUploading] = useState(false);

//   // === FEED TOKENS - SAME AS YOUR HOME FEED ===
//   const T = {
//     bg: "#121212",
//     card: "#1C1C1C",
//     border: "#2A2A2A",
//     text: "#FFFFFF",
//     muted: "#A8A8A8",
//     accent: "#7FB3B0",
//   };

//   const filters = [
//     { name: "Normal", value: "none" },
//     { name: "Vivid", value: "contrast(1.3) saturate(1.4)" },
//     { name: "Warm", value: "sepia(0.25)" },
//     { name: "B&W", value: "grayscale(1)" },
//     { name: "Vibe", value: "hue-rotate(260deg) saturate(1.3)" },
//   ];

//   const effects = [
//     { name: "None", value: "none" },
//     { name: "Zoom", value: "scale(1.2)" },
//     { name: "Mirror", value: "scaleX(-1)" },
//     { name: "Tilt", value: "rotate(5deg)" },
//   ];

//   const sounds = [
//     { id:1, name:"Original", url:null },
//     { id:2, name:"Amapiano", url:"https://cdn.pixabay.com/audio/2022/03/24/audio_115b9d14f3.mp3" },
//     { id:3, name:"Afrobeat", url:"https://cdn.pixabay.com/audio/2022/06/07/audio_b9bd4170e8.mp3" },
//     { id:4, name:"Lo-fi", url:"https://cdn.pixabay.com/audio/2022/03/10/audio_115b9e9a48.mp3" },
//   ];

//   useEffect(() => {
//     let s;
//     const start = async () => {
//       try {
//         s = await navigator.mediaDevices.getUserMedia({ video:{facingMode:facing}, audio:true });
//         setStream(s);
//         if(videoRef.current) videoRef.current.srcObject = s;
//       } catch(e){}
//     };
//     if(!recordedUrl) start();
//     return () => { if(s) s.getTracks().forEach(t=>t.stop()); };
//   }, [facing, recordedUrl]);

//   useEffect(() => {
//     if(audioRef.current){
//       audioRef.current.volume = 0.9;
//       if(selectedSound?.url) audioRef.current.play().catch(()=>{});
//       else audioRef.current.pause();
//     }
//     if(previewRef.current) previewRef.current.playbackRate = speed;
//     if(videoRef.current) videoRef.current.playbackRate = speed;
//   }, [selectedSound, speed, recordedUrl]);

//   useEffect(() => {
//     if(countdown>0){ const t=setTimeout(()=>setCountdown(c=>c-1),1000); return ()=>clearTimeout(t); }
//     if(countdown===1){ doCapture(); }
//   }, [countdown]);

//   const stopCam = () => { if(stream) stream.getTracks().forEach(t=>t.stop()); };

//   const doCapture = () => {
//     if(mode==="PHOTO"){
//       const c=document.createElement("canvas"); c.width=430; c.height=800;
//       const ctx=c.getContext("2d"); ctx.filter=filter; ctx.drawImage(videoRef.current,0,0,430,800);
//       c.toBlob((blob)=>{
//         const file = new File([blob], "photo.jpg", {type:"image/jpeg"});
//         setRecordedFile(file);
//         setRecordedUrl(URL.createObjectURL(file));
//       });
//     } else document.getElementById("file-input").click();
//   };

//   const handleCapture = () => {
//     if(timer>0) setCountdown(timer);
//     else doCapture();
//   };

//   const onFile = (e) => {
//     const f=e.target.files[0]; if(!f) return;
//     setRecordedFile(f); setRecordedUrl(URL.createObjectURL(f));
//   };
//  // === YOUR CONNECTION - UNTOUCHED, ONLY FIXED || AND BACKTICKS WEY WHATSAPP COMOT ===
//   const create = async () => {
//     if(!recordedFile && !recordedUrl) return alert("Pick video first");
//     setUploading(true);
//     try{
//       const token = localStorage.getItem("token") || localStorage.getItem("access_token");
//       console.log("TOKEN USED:", token);
//       if(!token) throw new Error("No token! Login again");

//       const formData = new FormData();
//       formData.append("title", caption || "My VibeHub");
//       formData.append("description", caption || "My VibeHub");
//       formData.append("category", "general");
//       formData.append("sound_name", selectedSound?.name || "Original sound");
//       formData.append("sound_url", selectedSound?.url || "");

//       if(recordedFile){
//         formData.append("file", recordedFile);
//       } else {
//         const res = await fetch(recordedUrl);
//         const blob = await res.blob();
//         formData.append("file", new File([blob], "vibehub.mp4", {type: blob.type || "video/mp4"}));
//       }

//       const resp = await fetch("http://127.0.0.1:8000/videos/upload", {
//         method: "POST",
//         headers: { Authorization: `Bearer ${token}`},
//         body: formData
//       });
//       if(!resp.ok){
//         const err = await resp.text();
//         throw new Error(err);
//       }
//       const data = await resp.json();
//       onVideoCreated && onVideoCreated(data);
//       stopCam();
//       setPage("dashboard");
//     }catch(e){
//       alert("Upload fail: " + e.message);
//     }finally{
//       setUploading(false);
//     }
//   };

//   // === STYLE ONLY - MATCH FEED ===
//   const sideBtn = { width:62, height:54, borderRadius:16, background:"rgba(0,0,0,0.55)", border:`1px solid ${T.border}`, color:"white", fontSize:10, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3, backdropFilter:"blur(12px)", cursor:"pointer" };
//   const sideActive = {...sideBtn, background:"rgba(127,179,176,0.22)", border:`1px solid ${T.accent}`, color:"#D6F0EE"};

//   return (
//     <div style={{minHeight:"100vh", background:T.bg, display:"flex", justifyContent:"center"}}>
//       <div style={{width:"100%", maxWidth:430, background:T.bg, minHeight:"100vh", position:"relative", display:"flex", flexDirection:"column"}}>
//         <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 14px", background:T.bg, zIndex:10, borderBottom:`1px solid ${T.border}`}}>
//           <button onClick={()=>{stopCam(); setPage("dashboard");}} style={{width:32, height:32, borderRadius:999, background:T.card, color:"white", border:`1px solid ${T.border}`}}>✕</button>
//           <span style={{color:"white", fontWeight:800, fontSize:14}}>VibeHub • Create</span>
//           <button onClick={()=>setFacing(f=>f==="user"?"environment":"user")} style={{width:32, height:32, borderRadius:999, background:T.card, color:"white", border:`1px solid ${T.border}`}}>⇄</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", padding:"10px", background:T.bg}}>
//           <button onClick={()=>setShowSounds(!showSounds)} style={{display:"flex", alignItems:"center", gap:8, background: selectedSound? "rgba(127,179,176,0.18)" : T.card, border: selectedSound? `1px solid ${T.accent}` : `1px solid ${T.border}`, borderRadius:999, padding:"8px 18px", color: selectedSound? "#D6F0EE" : "white", fontSize:13, fontWeight:600}}>🎵 {selectedSound? selectedSound.name : "Add sound"}</button>
//         </div>

//         <div style={{flex:1, background:"#000", position:"relative", overflow:"hidden", margin:"0 16px", borderRadius:12, border:`1px solid ${T.border}`}}>
//           {countdown>0 && <div style={{position:"absolute", inset:0, zIndex:30, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:80, fontWeight:900}}>{countdown}</div>}
// {!recordedUrl? (
//             <video ref={videoRef} autoPlay muted playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter: beauty? filter+" blur(0.6px) brightness(1.1)" : filter, transform: `${effect!=="none"? effect+" " : ""}${facing==="user"?"scaleX(-1)":""}`, transition:"all 0.3s"}} /> ) : recordedFile?.type?.startsWith("image") || recordedUrl.startsWith("data:image")? (
//             <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           ) : (
//             <video ref={previewRef} src={recordedUrl} autoPlay loop playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           )}

//           <div style={{position:"absolute", right:10, top:14, display:"flex", flexDirection:"column", gap:10, zIndex:5}}>
//             <button onClick={()=>setSpeed(s=> s===1?0.5 : s===0.5?2 : 1)} style={speed!==1? sideActive : sideBtn}><span>⚡️</span>{speed}x</button>
//             <button onClick={()=>setTimer(t=> t===0?3 : t===3?10 : 0)} style={timer!==0? sideActive : sideBtn}><span>⏱️</span>{timer===0?"Timer":timer+"s"}</button>
//             <button onClick={()=>setBeauty(!beauty)} style={beauty? sideActive : sideBtn}><span>✨</span>{beauty?"ON":"Beauty"}</button>
//             <button onClick={()=>{setShowFilters(!showFilters); setShowSounds(false); setShowEffects(false);}} style={filter!=="none"? sideActive : sideBtn}><span>🎨</span>Filters</button>
//             <button onClick={()=>{setShowEffects(!showEffects); setShowFilters(false); setShowSounds(false);}} style={effect!=="none"? sideActive : sideBtn}><span>⭐️</span>Effects</button>
//           </div>
//           {selectedSound?.url && <audio ref={audioRef} src={selectedSound.url} loop />}

//           {showFilters && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto", borderTop:`1px solid ${T.border}`}}>
//               {filters.map(f=><button key={f.name} onClick={()=>setFilter(f.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, fontWeight:600, border:"none", background: filter===f.value? T.accent : "rgba(255,255,255,0.12)", color: filter===f.value? "#121212" : "white"}}>{f.name}</button>)}
//             </div>
//           )}

//           {showEffects && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto"}}>
//               {effects.map(e=><button key={e.name} onClick={()=>setEffect(e.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, border:"none", background: effect===e.value? T.accent : "rgba(255,255,255,0.12)", color: effect===e.value? "#121212" : "white"}}>{e.name}</button>)}
//             </div>
//           )}

//           {showSounds && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"#1C1C1C", padding:14, borderTop:`1px solid ${T.accent}`, zIndex:20}}>
//               <div style={{display:"flex", justifyContent:"space-between", marginBottom:10}}><span style={{color:"white", fontSize:13, fontWeight:700}}>Sounds • gallery + sound work</span><button onClick={()=>setShowSounds(false)} style={{background:"none", border:"none", color:"rgba(255,255,255,0.5)"}}>✕</button></div>
//               <div style={{display:"flex", gap:8, overflowX:"auto"}}>
//                 {sounds.map(s=><button key={s.id} onClick={()=>setSelectedSound(s.url? s : null)} style={{padding:"8px 16px", borderRadius:999, fontSize:12, border:"none", background: selectedSound?.id===s.id? T.accent : "rgba(255,255,255,0.12)", color: selectedSound?.id===s.id? "#121212" : "white", whiteSpace:"nowrap"}}>{s.name}</button>)}
//               </div>
//               {selectedSound?.url && <p style={{color:T.accent, fontSize:10, marginTop:8}}>🔊 Playing on gallery video + preview</p>}
//             </div>
//           )}
// {recordedUrl && <div style={{position:"absolute", bottom:12, left:12, right:12}}><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Add caption..." style={{width:"100%", background:"rgba(0,0,0,0.55)", border:`1px solid ${T.border}`, borderRadius:999, padding:"11px 16px", color:"white", fontSize:13, outline:"none"}} /></div>}
//         </div>

//         <div style={{background:T.bg, padding:"10px", display:"flex", justifyContent:"center", gap:6, borderTop:`1px solid ${T.border}`}}>
//           {["10m","60s","15s","PHOTO","TEXT"].map(m=><button key={m} onClick={()=>setMode(m)} style={{padding:"6px 14px", borderRadius:999, fontSize:11, fontWeight:800, border:`1px solid ${T.border}`, background: mode===m? "white" : T.card, color: mode===m? "black" : T.muted}}>{m}</button>)}
//         </div>

//         <div style={{background:T.bg, padding:"14px 20px", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
//           <label style={{width:48, height:48, borderRadius:12, overflow:"hidden", border:`1px solid ${T.border}`, cursor:"pointer"}}>
//             {recordedUrl? <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover"}}/> : <div style={{width:"100%", height:"100%", background:T.card, display:"flex", alignItems:"center", justifyContent:"center", color:T.muted, fontSize:9}}>GALLERY</div>}
//             <input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} />
//           </label>
//           <button onClick={handleCapture} style={{width:68, height:68, borderRadius:999, background:"white", padding:3, border:`2px solid ${T.accent}`}}><div style={{width:"100%", height:"100%", borderRadius:999, background: mode==="PHOTO"? "white" : T.accent, border:"2px solid black"}}></div></button>
//           <button onClick={()=>{setRecordedUrl(null); setRecordedFile(null); if(audioRef.current) audioRef.current.pause();}} style={{width:48, height:48, borderRadius:12, background:T.card, border:`1px solid ${T.border}`, color:T.muted, fontSize:10}}>CLEAR</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", paddingBottom:14, background:T.bg}}>
//           <button onClick={create} disabled={uploading} style={{background: uploading? "#5A8F8B" : T.accent, color:"#121212", fontWeight:800, fontSize:13, padding:"12px 36px", borderRadius:999, border:"none", opacity: uploading? 0.6 : 1, width:"calc(100% - 32px)"}}>{uploading? "UPLOADING..." : "CREATE ✓"}</button>
//         </div>
//       </div>
//     </div>
//   );
// }





// import { useState, useRef, useEffect } from "react";

// export default function CreatePage({ setPage, onVideoCreated }) {
//   const videoRef = useRef(null);
//   const previewRef = useRef(null);
//   const audioRef = useRef(null);
//   const [stream, setStream] = useState(null);
//   const [facing, setFacing] = useState("user");
//   const [filter, setFilter] = useState("none");
//   const [beauty, setBeauty] = useState(false);
//   const [speed, setSpeed] = useState(1);
//   const [timer, setTimer] = useState(0);
//   const [effect, setEffect] = useState("none");
//   const [mode, setMode] = useState("PHOTO");
//   const [showFilters, setShowFilters] = useState(false);
//   const [showSounds, setShowSounds] = useState(false);
//   const [showEffects, setShowEffects] = useState(false);
//   const [caption, setCaption] = useState("");
//   const [recordedUrl, setRecordedUrl] = useState(null);
//   const [recordedFile, setRecordedFile] = useState(null);
//   const [selectedSound, setSelectedSound] = useState(null);
//   const [countdown, setCountdown] = useState(0);
//   const [uploading, setUploading] = useState(false);

//   const filters = [
//     { name: "Normal", value: "none" },
//     { name: "Vivid", value: "contrast(1.3) saturate(1.4)" },
//     { name: "Warm", value: "sepia(0.25)" },
//     { name: "B&W", value: "grayscale(1)" },
//     { name: "Vibe", value: "hue-rotate(260deg) saturate(1.3)" },
//   ];

//   const effects = [
//     { name: "None", value: "none" },
//     { name: "Zoom", value: "scale(1.2)" },
//     { name: "Mirror", value: "scaleX(-1)" },
//     { name: "Tilt", value: "rotate(5deg)" },
//   ];

//   const sounds = [
//     { id:1, name:"Original", url:null },
//     { id:2, name:"Amapiano", url:"https://cdn.pixabay.com/audio/2022/03/24/audio_115b9d14f3.mp3" },
//     { id:3, name:"Afrobeat", url:"https://cdn.pixabay.com/audio/2022/06/07/audio_b9bd4170e8.mp3" },
//     { id:4, name:"Lo-fi", url:"https://cdn.pixabay.com/audio/2022/03/10/audio_115b9e9a48.mp3" },
//   ];

//   useEffect(() => {
//     let s;
//     const start = async () => {
//       try {
//         s = await navigator.mediaDevices.getUserMedia({ video:{facingMode:facing}, audio:true });
//         setStream(s);
//         if(videoRef.current) videoRef.current.srcObject = s;
//       } catch(e){}
//     };
//     if(!recordedUrl) start();
//     return () => { if(s) s.getTracks().forEach(t=>t.stop()); };
//   }, [facing, recordedUrl]);

//   useEffect(() => {
//     if(audioRef.current){
//       audioRef.current.volume = 0.9;
//       if(selectedSound?.url) audioRef.current.play().catch(()=>{});
//       else audioRef.current.pause();
//     }
//     if(previewRef.current) previewRef.current.playbackRate = speed;
//     if(videoRef.current) videoRef.current.playbackRate = speed;
//   }, [selectedSound, speed, recordedUrl]);

//   useEffect(() => {
//     if(countdown>0){ const t=setTimeout(()=>setCountdown(c=>c-1),1000); return ()=>clearTimeout(t); }
//     if(countdown===1){ doCapture(); }
//   }, [countdown]);

//   const stopCam = () => { if(stream) stream.getTracks().forEach(t=>t.stop()); };

//   const doCapture = () => {
//     if(mode==="PHOTO"){
//       const c=document.createElement("canvas"); c.width=430; c.height=800;
//       const ctx=c.getContext("2d"); ctx.filter=filter; ctx.drawImage(videoRef.current,0,0,430,800);
//       c.toBlob((blob)=>{
//         const file = new File([blob], "photo.jpg", {type:"image/jpeg"});
//         setRecordedFile(file);
//         setRecordedUrl(URL.createObjectURL(file));
//       });
//     } else document.getElementById("file-input").click();
//   };

//   const handleCapture = () => {
//     if(timer>0) setCountdown(timer);
//     else doCapture();
//   };

//   const onFile = (e) => {
//     const f=e.target.files[0]; if(!f) return;
//     setRecordedFile(f); setRecordedUrl(URL.createObjectURL(f));
//   };

// const create = async () => {
//     if(!recordedFile &&!recordedUrl) return alert("Pick video first");
//     setUploading(true);
//     try{
//       const token = localStorage.getItem("token") || localStorage.getItem("access_token");
//       console.log("TOKEN USED:", token);
//       if(!token) throw new Error("No token! Login again");

//       const formData = new FormData();
//       formData.append("title", caption || "My VibeHub");
//       formData.append("description", caption || "My VibeHub");
//       formData.append("category", "general");
//       formData.append("sound_name", selectedSound?.name || "Original sound");
//       formData.append("sound_url", selectedSound?.url || "");

//       if(recordedFile){
//         formData.append("file", recordedFile);
//       } else {
//         const res = await fetch(recordedUrl);
//         const blob = await res.blob();
//         formData.append("file", new File([blob], "vibehub.mp4", {type: blob.type || "video/mp4"}));
//       }

//       const resp = await fetch("http://127.0.0.1:8000/videos/upload", {
//         method: "POST",
//         headers: { Authorization: `Bearer ${token}`},
//         body: formData
//       });
//       if(!resp.ok){
//         const err = await resp.text();
//         throw new Error(err);
//       }
//       const data = await resp.json();
//       onVideoCreated && onVideoCreated(data);
//       stopCam();
//       setPage("dashboard");
//     }catch(e){
//       alert("Upload fail: " + e.message);
//     }finally{
//       setUploading(false);
//     }
//   };

// const sideBtn = { width:62, height:54, borderRadius:16, background:"rgba(24,24,27,0.85)", border:"1px solid rgba(255,255,255,0.08)", color:"white", fontSize:10, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3, backdropFilter:"blur(12px)", cursor:"pointer" };
//   const sideActive = {...sideBtn, background:"rgba(124,58,237,0.22)", border:"1px solid rgba(124,58,237,0.5)", color:"#c4b5fd"};

//   return (
//     <div style={{minHeight:"100vh", background:"black", display:"flex", justifyContent:"center"}}>
//       <div style={{width:"100%", maxWidth:430, background:"black", minHeight:"100vh", position:"relative", display:"flex", flexDirection:"column"}}>
//         <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 14px", background:"rgba(0,0,0,0.85)", zIndex:10, borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
//           <button onClick={()=>{stopCam(); setPage("dashboard");}} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.08)", color:"white", border:"none"}}>✕</button>
//           <span style={{color:"white", fontWeight:800, fontSize:14}}>VibeHub • Create</span>
//           <button onClick={()=>setFacing(f=>f==="user"?"environment":"user")} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.08)", color:"white", border:"none"}}>⇄</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", padding:"10px", background:"black"}}>
//           <button onClick={()=>setShowSounds(!showSounds)} style={{display:"flex", alignItems:"center", gap:8, background: selectedSound? "rgba(124,58,237,0.18)" : "rgba(39,39,42,0.9)", border: selectedSound? "1px solid rgba(124,58,237,0.4)" : "1px solid rgba(255,255,255,0.08)", borderRadius:999, padding:"8px 18px", color: selectedSound? "#c4b5fd" : "white", fontSize:13, fontWeight:600}}>🎵 {selectedSound? selectedSound.name : "Add sound"}</button>
//         </div>

//         <div style={{flex:1, background:"#18181b", position:"relative", overflow:"hidden"}}>
//           {countdown>0 && <div style={{position:"absolute", inset:0, zIndex:30, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:80, fontWeight:900}}>{countdown}</div>}

//           {!recordedUrl? (
//             <video ref={videoRef} autoPlay muted playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter: beauty? filter+" blur(0.6px) brightness(1.1)" : filter, transform: `${effect!=="none"? effect+" " : ""}${facing==="user"?"scaleX(-1)":""}`, transition:"all 0.3s"}} /> ) : recordedFile?.type?.startsWith("image") || recordedUrl.startsWith("data:image")? (
//             <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           ) : (
//             <video ref={previewRef} src={recordedUrl} autoPlay loop playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           )}

// <div style={{position:"absolute", right:10, top:14, display:"flex", flexDirection:"column", gap:10, zIndex:5}}>
//             <button onClick={()=>setSpeed(s=> s===1?0.5 : s===0.5?2 : 1)} style={speed!==1? sideActive : sideBtn}><span>⚡️</span>{speed}x</button>
//             <button onClick={()=>setTimer(t=> t===0?3 : t===3?10 : 0)} style={timer!==0? sideActive : sideBtn}><span>⏱️</span>{timer===0?"Timer":timer+"s"}</button>
//             <button onClick={()=>setBeauty(!beauty)} style={beauty? sideActive : sideBtn}><span>✨</span>{beauty?"ON":"Beauty"}</button>
//             <button onClick={()=>{setShowFilters(!showFilters); setShowSounds(false); setShowEffects(false);}} style={filter!=="none"? sideActive : sideBtn}><span>🎨</span>Filters</button>
//             <button onClick={()=>{setShowEffects(!showEffects); setShowFilters(false); setShowSounds(false);}} style={effect!=="none"? sideActive : sideBtn}><span>⭐️</span>Effects</button>
//           </div>
// {selectedSound?.url && <audio ref={audioRef} src={selectedSound.url} loop />}

//           {showFilters && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto", borderTop:"1px solid rgba(255,255,255,0.08)"}}>
//               {filters.map(f=><button key={f.name} onClick={()=>setFilter(f.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, fontWeight:600, border:"none", background: filter===f.value? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white"}}>{f.name}</button>)}
//             </div>
//           )}

//           {showEffects && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto"}}>
//               {effects.map(e=><button key={e.name} onClick={()=>setEffect(e.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, border:"none", background: effect===e.value? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white"}}>{e.name}</button>)}
//             </div>
//           )}

//           {showSounds && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(18,18,20,0.96)", padding:14, borderTop:"1px solid rgba(124,58,237,0.2)", zIndex:20}}>
//               <div style={{display:"flex", justifyContent:"space-between", marginBottom:10}}><span style={{color:"white", fontSize:13, fontWeight:700}}>Sounds • gallery + sound work</span><button onClick={()=>setShowSounds(false)} style={{background:"none", border:"none", color:"rgba(255,255,255,0.5)"}}>✕</button></div>
//               <div style={{display:"flex", gap:8, overflowX:"auto"}}>
//                 {sounds.map(s=><button key={s.id} onClick={()=>setSelectedSound(s.url? s : null)} style={{padding:"8px 16px", borderRadius:999, fontSize:12, border:"none", background: selectedSound?.id===s.id? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white", whiteSpace:"nowrap"}}>{s.name}</button>)}
//               </div>
//               {selectedSound?.url && <p style={{color:"#a78bfa", fontSize:10, marginTop:8}}>🔊 Playing on gallery video + preview</p>}
//             </div>
//           )}

//           {recordedUrl && <div style={{position:"absolute", bottom:12, left:12, right:12}}><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Add caption..." style={{width:"100%", background:"rgba(24,24,27,0.9)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:999, padding:"11px 16px", color:"white", fontSize:13, outline:"none"}} /></div>}
//         </div>
// <div style={{background:"#09090b", padding:"10px", display:"flex", justifyContent:"center", gap:6, borderTop:"1px solid rgba(255,255,255,0.06)"}}>
//           {["10m","60s","15s","PHOTO","TEXT"].map(m=><button key={m} onClick={()=>setMode(m)} style={{padding:"6px 14px", borderRadius:999, fontSize:11, fontWeight:800, border:"none", background: mode===m? "white" : "rgba(255,255,255,0.08)", color: mode===m? "black" : "rgba(255,255,255,0.5)"}}>{m}</button>)}
//         </div>

// <div style={{background:"black", padding:"14px 20px", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
//           <label style={{width:48, height:48, borderRadius:12, overflow:"hidden", border:"1px solid rgba(255,255,255,0.15)", cursor:"pointer"}}>
//             {recordedUrl? <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover"}}/> : <div style={{width:"100%", height:"100%", background:"#27272a", display:"flex", alignItems:"center", justifyContent:"center", color:"rgba(255,255,255,0.4)", fontSize:9}}>GALLERY</div>}
//             <input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} />
//           </label>
//           <button onClick={handleCapture} style={{width:68, height:68, borderRadius:999, background:"white", padding:3, border:"2px solid rgba(124,58,237,0.35)"}}><div style={{width:"100%", height:"100%", borderRadius:999, background: mode==="PHOTO"? "white" : "#7c3aed", border:"2px solid black"}}></div></button>
//  <button onClick={()=>{setRecordedUrl(null); setRecordedFile(null); if(audioRef.current) audioRef.current.pause();}} style={{width:48, height:48, borderRadius:12, background:"rgba(39,39,42,0.9)", border:"1px solid rgba(255,255,255,0.08)", color:"rgba(255,255,255,0.6)", fontSize:10}}>CLEAR</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", paddingBottom:14, background:"black"}}>
//           <button onClick={create} disabled={uploading} style={{background: uploading? "#4c1d95" : "#7c3aed", color:"white", fontWeight:800, fontSize:13, padding:"10px 36px", borderRadius:999, border:"none", opacity: uploading? 0.6 : 1}}>{uploading? "UPLOADING..." : "CREATE ✓"}</button>
//         </div>
//       </div>
//     </div>
//   );
// }




















// import { useState, useRef, useEffect } from "react";

// export default function CreatePage({ setPage, onVideoCreated }) {
//   const videoRef = useRef(null);
//   const previewRef = useRef(null);
//   const audioRef = useRef(null);
//   const [stream, setStream] = useState(null);
//   const [facing, setFacing] = useState("user");
//   const [filter, setFilter] = useState("none");
//   const [beauty, setBeauty] = useState(false);
//   const [speed, setSpeed] = useState(1);
//   const [timer, setTimer] = useState(0);
//   const [effect, setEffect] = useState("none");
//   const [mode, setMode] = useState("PHOTO");
//   const [showFilters, setShowFilters] = useState(false);
//   const [showSounds, setShowSounds] = useState(false);
//   const [showEffects, setShowEffects] = useState(false);
//   const [caption, setCaption] = useState("");
//   const [recordedUrl, setRecordedUrl] = useState(null);
//   const [recordedFile, setRecordedFile] = useState(null);
//   const [selectedSound, setSelectedSound] = useState(null);
//   const [countdown, setCountdown] = useState(0);

//   const filters = [
//     { name: "Normal", value: "none" },
//     { name: "Vivid", value: "contrast(1.3) saturate(1.4)" },
//     { name: "Warm", value: "sepia(0.25)" },
//     { name: "B&W", value: "grayscale(1)" },
//     { name: "Vibe", value: "hue-rotate(260deg) saturate(1.3)" },
//   ];

//   const effects = [
//     { name: "None", value: "none" },
//     { name: "Zoom", value: "scale(1.2)" },
//     { name: "Mirror", value: "scaleX(-1)" },
//     { name: "Tilt", value: "rotate(5deg)" },
//   ];

//   const sounds = [
//     { id:1, name:"Original", url:null },
//     { id:2, name:"Amapiano", url:"https://cdn.pixabay.com/audio/2022/03/24/audio_115b9d14f3.mp3" },
//     { id:3, name:"Afrobeat", url:"https://cdn.pixabay.com/audio/2022/06/07/audio_b9bd4170e8.mp3" },
//     { id:4, name:"Lo-fi", url:"https://cdn.pixabay.com/audio/2022/03/10/audio_115b9e9a48.mp3" },
//   ];

//   useEffect(() => {
//     let s;
//     const start = async () => {
//       try {
//         s = await navigator.mediaDevices.getUserMedia({ video:{facingMode:facing}, audio:true });
//         setStream(s);
//         if(videoRef.current) videoRef.current.srcObject = s;
//       } catch(e){}
//     };
//     if(!recordedUrl) start();
//     return () => { if(s) s.getTracks().forEach(t=>t.stop()); };
//   }, [facing, recordedUrl]);

//   useEffect(() => {
//     if(audioRef.current){
//       audioRef.current.volume = 0.9;
//       if(selectedSound?.url) audioRef.current.play().catch(()=>{});
//       else audioRef.current.pause();
//     }
//     if(previewRef.current) previewRef.current.playbackRate = speed;
//     if(videoRef.current) videoRef.current.playbackRate = speed;
//   }, [selectedSound, speed, recordedUrl]);

//   useEffect(() => {
//     if(countdown>0){ const t=setTimeout(()=>setCountdown(c=>c-1),1000); return ()=>clearTimeout(t); }
//     if(countdown===1){ doCapture(); }
//   }, [countdown]);

//   const stopCam = () => { if(stream) stream.getTracks().forEach(t=>t.stop()); };

//   const doCapture = () => {
//     if(mode==="PHOTO"){
//       const c=document.createElement("canvas"); c.width=430; c.height=800;
//       const ctx=c.getContext("2d"); ctx.filter=filter; ctx.drawImage(videoRef.current,0,0,430,800);
//       setRecordedUrl(c.toDataURL());
//     } else document.getElementById("file-input").click();
//   };

//   const handleCapture = () => {
//     if(timer>0) setCountdown(timer);
//     else doCapture();
//   };

//   const onFile = (e) => {
//     const f=e.target.files[0]; if(!f) return;
//     setRecordedFile(f); setRecordedUrl(URL.createObjectURL(f));
//   };

//   const create = () => {
//     if(!recordedUrl) return alert("Pick video first");
//     onVideoCreated({
//       id:Date.now(), username:localStorage.getItem("username")||"you",
//       caption: caption || "My VibeHub", likes:0, shares:0,
//       video_url:recordedUrl, sound_name:selectedSound?.name||"Original",
//       sound_url:selectedSound?.url||null, filter, speed, effect, commentsList:[]
//     });
//     stopCam(); setPage("dashboard");
//   };
// const sideBtn = { width:62, height:54, borderRadius:16, background:"rgba(24,24,27,0.85)", border:"1px solid rgba(255,255,255,0.08)", color:"white", fontSize:10, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3, backdropFilter:"blur(12px)", cursor:"pointer" };
//   const sideActive = {...sideBtn, background:"rgba(124,58,237,0.22)", border:"1px solid rgba(124,58,237,0.5)", color:"#c4b5fd"};

//   return (
//     <div style={{minHeight:"100vh", background:"black", display:"flex", justifyContent:"center"}}>
//       <div style={{width:"100%", maxWidth:430, background:"black", minHeight:"100vh", position:"relative", display:"flex", flexDirection:"column"}}>
//         <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 14px", background:"rgba(0,0,0,0.85)", zIndex:10, borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
//           <button onClick={()=>{stopCam(); setPage("dashboard");}} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.08)", color:"white", border:"none"}}>✕</button>
//           <span style={{color:"white", fontWeight:800, fontSize:14}}>VibeHub • Create</span>
//           <button onClick={()=>setFacing(f=>f==="user"?"environment":"user")} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.08)", color:"white", border:"none"}}>⇄</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", padding:"10px", background:"black"}}>
//           <button onClick={()=>setShowSounds(!showSounds)} style={{display:"flex", alignItems:"center", gap:8, background: selectedSound? "rgba(124,58,237,0.18)" : "rgba(39,39,42,0.9)", border: selectedSound? "1px solid rgba(124,58,237,0.4)" : "1px solid rgba(255,255,255,0.08)", borderRadius:999, padding:"8px 18px", color: selectedSound? "#c4b5fd" : "white", fontSize:13, fontWeight:600}}>🎵 {selectedSound? selectedSound.name : "Add sound"}</button>
//         </div>

//         <div style={{flex:1, background:"#18181b", position:"relative", overflow:"hidden"}}>
//           {countdown>0 && <div style={{position:"absolute", inset:0, zIndex:30, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:80, fontWeight:900}}>{countdown}</div>}

//           {!recordedUrl? (
//             <video ref={videoRef} autoPlay muted playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter: beauty? filter+" blur(0.6px) brightness(1.1)" : filter, transform: `${effect!=="none"? effect+" " : ""}${facing==="user"?"scaleX(-1)":""}`, transition:"all 0.3s"}} />
//           ) : recordedUrl.startsWith("data:image") || recordedFile?.type?.startsWith("image")? (
//             <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           ) : (
//             <video ref={previewRef} src={recordedUrl} autoPlay loop playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter:filter, transform:effect}} />
//           )}

//           <div style={{position:"absolute", right:10, top:14, display:"flex", flexDirection:"column", gap:10, zIndex:5}}>
//             <button onClick={()=>setSpeed(s=> s===1?0.5 : s===0.5?2 : 1)} style={speed!==1? sideActive : sideBtn}><span>⚡️</span>{speed}x</button>
//             <button onClick={()=>setTimer(t=> t===0?3 : t===3?10 : 0)} style={timer!==0? sideActive : sideBtn}><span>⏱️</span>{timer===0?"Timer":timer+"s"}</button>
//             <button onClick={()=>setBeauty(!beauty)} style={beauty? sideActive : sideBtn}><span>✨</span>{beauty?"ON":"Beauty"}</button>
//             <button onClick={()=>{setShowFilters(!showFilters); setShowSounds(false); setShowEffects(false);}} style={filter!=="none"? sideActive : sideBtn}><span>🎨</span>Filters</button>
//             <button onClick={()=>{setShowEffects(!showEffects); setShowFilters(false); setShowSounds(false);}} style={effect!=="none"? sideActive : sideBtn}><span>⭐️</span>Effects</button>
//           </div>
// {selectedSound?.url && <audio ref={audioRef} src={selectedSound.url} loop />}

//           {showFilters && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto", borderTop:"1px solid rgba(255,255,255,0.08)"}}>
//               {filters.map(f=><button key={f.name} onClick={()=>setFilter(f.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, fontWeight:600, border:"none", background: filter===f.value? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white"}}>{f.name}</button>)}
//             </div>
//           )}

//           {showEffects && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(0,0,0,0.85)", padding:12, display:"flex", gap:8, overflowX:"auto"}}>
//               {effects.map(e=><button key={e.name} onClick={()=>setEffect(e.value)} style={{padding:"6px 16px", borderRadius:999, fontSize:12, border:"none", background: effect===e.value? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white"}}>{e.name}</button>)}
//             </div>
//           )}

//           {showSounds && (
//             <div style={{position:"absolute", bottom:70, left:0, right:0, background:"rgba(18,18,20,0.96)", padding:14, borderTop:"1px solid rgba(124,58,237,0.2)", zIndex:20}}>
//               <div style={{display:"flex", justifyContent:"space-between", marginBottom:10}}><span style={{color:"white", fontSize:13, fontWeight:700}}>Sounds • gallery + sound work</span><button onClick={()=>setShowSounds(false)} style={{background:"none", border:"none", color:"rgba(255,255,255,0.5)"}}>✕</button></div>
//               <div style={{display:"flex", gap:8, overflowX:"auto"}}>
//                 {sounds.map(s=><button key={s.id} onClick={()=>setSelectedSound(s.url? s : null)} style={{padding:"8px 16px", borderRadius:999, fontSize:12, border:"none", background: selectedSound?.id===s.id? "#7c3aed" : "rgba(255,255,255,0.12)", color:"white", whiteSpace:"nowrap"}}>{s.name}</button>)}
//               </div>
//               {selectedSound?.url && <p style={{color:"#a78bfa", fontSize:10, marginTop:8}}>🔊 Playing on gallery video + preview</p>}
//             </div>
//           )}

//           {recordedUrl && <div style={{position:"absolute", bottom:12, left:12, right:12}}><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Add caption..." style={{width:"100%", background:"rgba(24,24,27,0.9)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:999, padding:"11px 16px", color:"white", fontSize:13, outline:"none"}} /></div>}
//         </div>

//         <div style={{background:"#09090b", padding:"10px", display:"flex", justifyContent:"center", gap:6, borderTop:"1px solid rgba(255,255,255,0.06)"}}>
//           {["10m","60s","15s","PHOTO","TEXT"].map(m=><button key={m} onClick={()=>setMode(m)} style={{padding:"6px 14px", borderRadius:999, fontSize:11, fontWeight:800, border:"none", background: mode===m? "white" : "rgba(255,255,255,0.08)", color: mode===m? "black" : "rgba(255,255,255,0.5)"}}>{m}</button>)}
//         </div>

//         <div style={{background:"black", padding:"14px 20px", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
//           <label style={{width:48, height:48, borderRadius:12, overflow:"hidden", border:"1px solid rgba(255,255,255,0.15)", cursor:"pointer"}}>
//             {recordedUrl? <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover"}}/> : <div style={{width:"100%", height:"100%", background:"#27272a", display:"flex", alignItems:"center", justifyContent:"center", color:"rgba(255,255,255,0.4)", fontSize:9}}>GALLERY</div>}
//             <input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} />
//           </label>
//           <button onClick={handleCapture} style={{width:68, height:68, borderRadius:999, background:"white", padding:3, border:"2px solid rgba(124,58,237,0.35)"}}><div style={{width:"100%", height:"100%", borderRadius:999, background: mode==="PHOTO"? "white" : "#7c3aed", border:"2px solid black"}}></div></button>
//  <button onClick={()=>{setRecordedUrl(null); setRecordedFile(null); if(audioRef.current) audioRef.current.pause();}} style={{width:48, height:48, borderRadius:12, background:"rgba(39,39,42,0.9)", border:"1px solid rgba(255,255,255,0.08)", color:"rgba(255,255,255,0.6)", fontSize:10}}>CLEAR</button>
//         </div>

//         <div style={{display:"flex", justifyContent:"center", paddingBottom:14, background:"black"}}>
//           <button onClick={create} style={{background:"#7c3aed", color:"white", fontWeight:800, fontSize:13, padding:"10px 36px", borderRadius:999, border:"none"}}>CREATE ✓</button>
//         </div>
//       </div>
//     </div>
//   );
// }
















// import { useState, useRef, useEffect } from "react";

// export default function CreatePage({ setPage, onVideoCreated }) {
//   const videoRef = useRef(null);
//   const [stream, setStream] = useState(null);
//   const [facing, setFacing] = useState("user");
//   const [filter, setFilter] = useState("none");
//   const [beauty, setBeauty] = useState(false);
//   const [mode, setMode] = useState("PHOTO");
//   const [showFilters, setShowFilters] = useState(false);
//   const [caption, setCaption] = useState("");
//   const [recordedUrl, setRecordedUrl] = useState(null);

//   const filters = [
//     { name: "Normal", value: "none" },
//     { name: "Vivid", value: "contrast(1.3) saturate(1.5)" },
//     { name: "Warm", value: "sepia(0.3)" },
//     { name: "B&W", value: "grayscale(1)" },
//     { name: "Purple", value: "hue-rotate(270deg)" },
//   ];

//   useEffect(() => {
//     let s;
//     const start = async () => {
//       try {
//         s = await navigator.mediaDevices.getUserMedia({
//           video: { facingMode: facing }, audio: true
//         });
//         setStream(s);
//         if (videoRef.current) videoRef.current.srcObject = s;
//       } catch(e){ console.log(e); }
//     };
//     start();
//     return () => { if(s) s.getTracks().forEach(t=>t.stop()); };
//   }, [facing]);

//   const stopCam = () => { if(stream) stream.getTracks().forEach(t=>t.stop()); };

//   const capture = () => {
//     if(mode === "PHOTO"){
//       const canvas = document.createElement("canvas");
//       canvas.width = 430; canvas.height = 800;
//       const ctx = canvas.getContext("2d");
//       ctx.filter = filter;
//       ctx.drawImage(videoRef.current, 0, 0, 430, 800);
//       setRecordedUrl(canvas.toDataURL());
//     } else {
//       document.getElementById("file-input").click();
//     }
//   };

//   const onFile = (e) => {
//     const f = e.target.files[0];
//     if(!f) return;
//     setRecordedUrl(URL.createObjectURL(f));
//   };

//   const create = () => {
//     if(!recordedUrl) return alert("Pick video first");
//     onVideoCreated({
//       id: Date.now(),
//       username: localStorage.getItem("username") || "you",
//       caption: caption || "My VibeHub",
//       likes: 0, comments: 0, shares: 0,
//       video_url: recordedUrl,
//       commentsList: []
//     });
//     stopCam();
//     setPage("dashboard");
//   };

//   return (
//     <div style={{minHeight:"100vh", background:"black", display:"flex", justifyContent:"center"}}>
//       <div style={{width:"100%", maxWidth:430, background:"black", minHeight:"100vh", display:"flex", flexDirection:"column"}}>

//         <div style={{display:"flex", justifyContent:"space-between", padding:12}}>
//           <button onClick={()=>{stopCam(); setPage("dashboard");}} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.1)", color:"white"}}>X</button>
//           <span style={{color:"white", fontWeight:"bold"}}>Create</span>
//           <button onClick={()=>setFacing(f=>f==="user"?"environment":"user")} style={{width:32, height:32, borderRadius:999, background:"rgba(255,255,255,0.1)", color:"white"}}>F</button>
//         </div>

//         <div style={{flex:1, background:"#18181b", position:"relative"}}>
//           {!recordedUrl? (
//             <video ref={videoRef} autoPlay muted playsInline style={{width:"100%", height:"100%", objectFit:"cover", filter: beauty? filter + " blur(0.5px)" : filter, transform: facing==="user"?"scaleX(-1)":"none"}} />
//           ) : (
//             <img src={recordedUrl} style={{width:"100%", height:"100%", objectFit:"cover", filter: filter}} />
//           )}

//           <div style={{position:"absolute", right:8, top:16, display:"flex", flexDirection:"column", gap:8}}>
//             <button onClick={()=>setBeauty(!beauty)} style={{width:56, background: beauty? "#7c3aed33" : "rgba(0,0,0,0.4)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:8, color:"white", fontSize:10}}>{beauty?"ON":"Beauty"}</button>
// [10/5/2026 5:55 PM] Ibrahim Aliyu: <button onClick={()=>setShowFilters(!showFilters)} style={{width:56, background: filter!=="none"? "#7c3aed33" : "rgba(0,0,0,0.4)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:8, color:"white", fontSize:10}}>Filters</button>
//           </div>

//           {showFilters && (
//             <div style={{position:"absolute", bottom:80, left:0, right:0, background:"rgba(0,0,0,0.7)", padding:12, display:"flex", gap:8, overflowX:"auto"}}>
//               {filters.map(f=>(
//                 <button key={f.name} onClick={()=>setFilter(f.value)} style={{padding:"6px 14px", borderRadius:999, fontSize:12, background: filter===f.value? "#7c3aed" : "rgba(255,255,255,0.1)", color:"white", whiteSpace:"nowrap"}}>{f.name}</button>
//               ))}
//             </div>
//           )}

//           {recordedUrl && (
//             <div style={{position:"absolute", bottom:20, left:12, right:12}}>
//               <input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Add caption..." style={{width:"100%", background:"rgba(0,0,0,0.5)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:999, padding:"10px 16px", color:"white", fontSize:13}} />
//             </div>
//           )}
//         </div>

//         <div style={{display:"flex", justifyContent:"center", gap:6, padding:12, background:"black"}}>
//           {["10m","60s","15s","PHOTO","TEXT"].map(m=>(
//             <button key={m} onClick={()=>setMode(m)} style={{padding:"6px 14px", borderRadius:999, fontSize:12, fontWeight:"bold", background: mode===m? "white" : "transparent", color: mode===m? "black" : "rgba(255,255,255,0.4)"}}>{m}</button>
//           ))}
//         </div>

//         <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:16, background:"black"}}>
//           <label style={{padding:"8px 14px", borderRadius:999, background:"#27272a", color:"white", fontSize:11, cursor:"pointer"}}>GALLERY<input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} /></label>
//           <button onClick={capture} style={{width:64, height:64, borderRadius:999, background:"white", padding:4}}><div style={{width:"100%", height:"100%", borderRadius:999, background: mode==="PHOTO"? "white" : "#ff2d55", border:"3px solid black"}}></div></button>
//           <div style={{width:56}}></div>
//         </div>

//         <div style={{display:"flex", justifyContent:"space-between", padding:12, borderTop:"1px solid rgba(255,255,255,0.05)"}}>
//           <button onClick={()=>setRecordedUrl(null)} style={{color:"rgba(255,255,255,0.6)", fontSize:12}}>CLEAR</button>
//           <button onClick={create} style={{color:"#7c3aed", fontWeight:"900", fontSize:14}}>CREATE</button>
//         </div>

//       </div>
//     </div>
//   );
// }



// // import { useState, useEffect } from "react";
// // import axios from "axios";
// // const API = "http://127.0.0.1:8000";

// // export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
// //   const [localVideos, setLocalVideos] = useState([
// //     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, video_url: "/test.mp4", commentsList: ["Fire"] }
// //   ]);
// //   const videos = propVideos || localVideos;
// //   const setVideos = setPropVideos || setLocalVideos;
// //   const [current, setCurrent] = useState(0);
// //   const [liked, setLiked] = useState({});
// //   const [activeComment, setActiveComment] = useState(null);
// //   const [newComment, setNewComment] = useState("");

// //   const handleLike = (id) => {
// //     const isLiked = liked[id];
// //     setVideos(v => v.map(vid => vid.id === id? {...vid, likes: isLiked? vid.likes-1 : vid.likes+1} : vid));
// //     setLiked(p=> ({...p, [id]:!p[id]}));
// //   };
// //   const handleAddComment = () => {
// //     if(!newComment.trim()) return;
// //     const copy = [...videos];
// //     if(!copy[current].commentsList) copy[current].commentsList=[];
// //     copy[current].commentsList.push(newComment);
// //     setVideos(copy); setNewComment("");
// //   };
// //   const vid = videos[current] || videos[0];
// //   return (
// //     <div className="h-screen w-full bg-black relative overflow-hidden">
// //       <video src={vid.video_url} className="h-full w-full object-cover" autoPlay loop muted onClick={()=>setCurrent((p)=>(p+1)%videos.length)} />
// //       <div className="absolute top-0 left-0 right-0 p-3 flex justify-between bg-gradient-to-b from-black/60 to-transparent">
// //         <h1 className="text-white font-bold">VibeHub</h1>
// //         <button onClick={()=>setPage("profile")} className="w-8 h-8 rounded-full bg-white/10 text-white">👤</button>
// //       </div>
// //       <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full py-4 px-3 flex flex-col gap-6">
// //         <button onClick={()=>handleLike(vid.id)} className="flex flex-col items-center"><span className="text-white text-xl">{liked[vid.id]?"❤️":"🤍"}</span><span className="text-white text-[10px]">{vid.likes}</span></button>
// //         <button onClick={()=>setActiveComment(current)} className="flex flex-col items-center"><span className="text-white text-xl">💬</span><span className="text-white text-[10px]">{vid.commentsList?.length||0}</span></button>
// //         <button className="flex flex-col items-center"><span className="text-white">↗️</span><span className="text-white text-[10px]">{vid.shares}</span></button>
// //       </div>
// //       <div className="absolute bottom-24 left-3"><p className="text-white text-sm">@{vid.username}</p><p className="text-white/70 text-xs">{vid.caption}</p></div>
// //       <div className="absolute bottom-3 left-3 right-3 bg-zinc-800/90 rounded-full px-6 py-3 flex justify-between items-center">
// //         <span className="text-white">⌂</span>
// //         <button onClick={()=>setPage("create")} className="bg-purple-600 w-10 h-10 rounded-full text-white font-bold">+</button>
// //         <button onClick={()=>setPage("profile")} className="text-white/60">👤</button>
// //       </div>
// //       {activeComment!==null && (
// //         <div className="absolute inset-0 bg-black/70 flex items-end z-30">
// //           <div className="w-full bg-zinc-900 rounded-t-2xl p-4 max-h-[60%] flex flex-col">
// //             <div className="flex justify-between mb-3"><span className="text-white text-sm">{videos[current].commentsList?.length||0} comments</span><button onClick={()=>setActiveComment(null)} className="text-white/50">X</button></div>
// //             <div className="flex-1 overflow-auto space-y-2 mb-3">{videos[current].commentsList?.map((c,i)=><div key={i} className="text-white/70 text-xs">• {c}</div>)}</div>
// //             <div className="flex gap-2"><input value={newComment} onChange={e=>setNewComment(e.target.value)} placeholder="Add comment..." className="flex-1 bg-white/10 rounded-full px-4 py-2 text-white text-xs outline-none" /><button onClick={handleAddComment} className="bg-purple-600 px-4 py-2 rounded-full text-white text-xs">Send</button></div>
// //           </div>
// //         </div>
// //       )}
// //     </div>
// //   );
// // }