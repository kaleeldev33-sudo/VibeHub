import { useState, useRef, useEffect } from "react";

export default function CreatePage({ setPage, onVideoCreated, user }) {
  const videoRef = useRef(null);
  const previewRef = useRef(null);
  const audioRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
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
  const [destination, setDestination] = useState("feed");
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [recordedFile, setRecordedFile] = useState(null);
  const [selectedSound, setSelectedSound] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recTime, setRecTime] = useState(0);

  const API = "https://vibehub-cdvr.onrender.com";
  const T = { bg: "#121212", card: "#1C1C1C", border: "#2A2A2A", text: "#FFFFFF", muted: "#A8A8A8", accent: "#7FB3B0" };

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
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem("vibehub_avatar") || "");
  useEffect(() => {
    const local = localStorage.getItem("vibehub_avatar");
    if (local) setAvatarUrl(local);
    const t = localStorage.getItem("token");
    if (!t) return;
    fetch(`${API}/users/me`, { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d?.avatar_url || d?.profile_pic) {
          const u = d.avatar_url || d.profile_pic;
          const full = u.startsWith("http") ? u : `${API}${u.startsWith("/") ? "" : "/"}${u}`;
          setAvatarUrl(full);
          localStorage.setItem("vibehub_avatar", full);
        }
      }).catch(() => {});
  }, []);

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
    { id: 2, name: "Vibe Beat 1", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { id: 3, name: "Vibe Beat 2", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { id: 4, name: "Vibe Beat 3", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  ];

  // FIX 1: Camera - stop old stream properly when facing changes
  useEffect(() => {
    let s;
    let cancelled = false;
    const start = async () => {
      try {
        s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: true });
        if (cancelled) { s.getTracks().forEach(t => t.stop()); return; }
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      } catch (e) {}
    };
    if (!recordedUrl) start();
    return () => { cancelled = true; if (s) s.getTracks().forEach(t => t.stop()); };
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

  // Recording timer
  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecTime(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); };

  // FIX 2: Real video recording with MediaRecorder
  const startRecording = () => {
    if (!stream) return alert("Camera never start, allow camera permission");
    const maxSec = mode === "15s" ? 15 : mode === "60s" ? 60 : 600;
    chunksRef.current = [];
    const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    recorderRef.current = rec;
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const file = new File([blob], "vibehub-video.webm", { type: "video/webm" });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedFile(file);
      setRecordedUrl(URL.createObjectURL(file));
      setIsRecording(false);
      setRecTime(0);
    };
    rec.start(200);
    setIsRecording(true);
    setRecTime(0);
    setTimeout(() => { if (rec.state === "recording") rec.stop(); }, maxSec * 1000);
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") recorderRef.current.stop();
  };

  const doCapture = () => {
    if (mode === "PHOTO") {
      const c = document.createElement("canvas"); c.width = 430; c.height = 800;
      const ctx = c.getContext("2d"); ctx.filter = filter; ctx.drawImage(videoRef.current, 0, 0, 430, 800);
      c.toBlob((blob) => {
        if (!blob) return;
        const file = new File([blob], "photo.jpg", { type: "image/jpeg" });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedFile(file); setRecordedUrl(URL.createObjectURL(file));
      });
    } else if (mode === "TEXT") {
      // TEXT mode: create image with caption text
      const c = document.createElement("canvas"); c.width = 430; c.height = 800;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#121212"; ctx.fillRect(0, 0, 430, 800);
      ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center";
      const words = (caption || "My Vibe").split(" "); let line = ""; let y = 380;
      words.forEach(w => { if ((line + " " + w).length > 20) { ctx.fillText(line, 215, y); y += 42; line = w; } else line = line ? line + " " + w : w; });
      ctx.fillText(line, 215, y);
      c.toBlob((blob) => {
        const file = new File([blob], "text.jpg", { type: "image/jpeg" });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedFile(file); setRecordedUrl(URL.createObjectURL(file));
      });
    } else {
      // Video modes: toggle record / stop
      if (isRecording) stopRecording();
      else startRecording();
    }
  };

  const handleCapture = () => {
    if (timer > 0) { setCountdown(timer); setTimeout(() => doCapture(), timer * 1000); }
    else doCapture();
  };

  // FIX 3: File size check + revoke old URL
  const onFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 50 * 1024 * 1024) { alert("File too big, pick under 50MB"); e.target.value = ""; return; }
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedFile(f); setRecordedUrl(URL.createObjectURL(f));
  };

  const clearAll = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedUrl(null); setRecordedFile(null);
    if (audioRef.current) audioRef.current.pause();
  };

  const create = async () => {
    if (!recordedFile && !recordedUrl) return alert("Pick video first");
    if (isRecording) return alert("Stop recording first");
    setUploading(true);
    setUploadMsg("");
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      if (!token) throw new Error("No token! Login again");
      let fileToUpload = recordedFile;
      if (!fileToUpload) {
        const res = await fetch(recordedUrl);
        const blob = await res.blob();
        fileToUpload = new File([blob], "vibehub.mp4", { type: blob.type || "video/mp4" });
      }
      if (destination === "feed" || destination === "both") {
        setUploadMsg("Uploading to Feed...");
        const formData = new FormData();
        formData.append("title", caption || "My VibeHub");
        formData.append("description", caption || "My VibeHub");
        formData.append("category", "general");
        formData.append("sound_name", selectedSound?.name || "Original sound");
        formData.append("sound_url", selectedSound?.url || "");
        formData.append("file", fileToUpload);
        const resp = await fetch(`${API}/videos/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData });
        if (!resp.ok) { const err = await resp.text(); throw new Error("Feed upload fail: " + err); }
        const data = await resp.json();
        onVideoCreated && onVideoCreated(data);
      }
      if (destination === "status" || destination === "both") {
        setUploadMsg("Uploading to Status...");
        const storyForm = new FormData();
        storyForm.append("file", fileToUpload);
        storyForm.append("caption", caption || "");
        const sResp = await fetch(`${API}/stories/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: storyForm });
        if (!sResp.ok) { const err = await sResp.text(); throw new Error("Status upload fail: " + err); }
      }
      setUploadMsg(destination === "both" ? "Posted to Feed + Status ✓" : destination === "status" ? "Posted to Status ✓" : "Posted to Feed ✓");
      setTimeout(() => { stopCam(); setPage("dashboard"); }, 600);
    } catch (e) { alert("Upload fail: " + e.message); }
    finally { setUploading(false); }
  };

  const isVideoFile = recordedFile?.type?.startsWith("video") || recordedUrl?.endsWith(".webm");
  const sideBtn = { width: 62, height: 54, borderRadius: 16, background: "rgba(0,0,0,0.55)", border: `1px solid ${T.border}`, color: "white", fontSize: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, backdropFilter: "blur(12px)", cursor: "pointer" };
  const sideActive = { ...sideBtn, background: "rgba(127,179,176,0.22)", border: `1px solid ${T.accent}`, color: "#D6F0EE" };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 430, background: T.bg, minHeight: "100vh", position: "relative", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 10px" }}>
          <button onClick={() => { stopCam(); setPage("dashboard"); }} style={{ width: 32, height: 32, borderRadius: 999, background: T.card, color: "white", border: `1px solid ${T.border}`, cursor: "pointer" }}>✕</button>
          <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", color: T.text }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: getAvatarColor(displayUser), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff", overflow: "hidden" }}>
            {avatarUrl ? <img src={avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : getInitials(displayUser)}
          </div>
        </div>
        <div style={{ padding: "0 16px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: T.text }}>Create</h1>
          <button onClick={() => setFacing(f => f === "user" ? "environment" : "user")} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: "7px 14px", color: T.text, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>⇄ Flip camera</button>
        </div>
        <div style={{ display: "flex", justifyContent: "center", padding: "0 16px 10px" }}>
          <button onClick={() => setShowSounds(!showSounds)} style={{ display: "flex", alignItems: "center", gap: 8, background: selectedSound ? "rgba(127,179,176,0.18)" : T.card, border: selectedSound ? `1px solid ${T.accent}` : `1px solid ${T.border}`, borderRadius: 999, padding: "9px 18px", color: selectedSound ? "#D6F0EE" : "white", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🎵 {selectedSound ? selectedSound.name : "Add sound"}</button>
        </div>
        <div style={{ flex: 1, background: "#000", position: "relative", overflow: "hidden", margin: "0 16px", borderRadius: 16, border: `1px solid ${T.border}`, minHeight: 380 }}>
          {countdown > 0 && <div style={{ position: "absolute", inset: 0, zIndex: 30, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 80, fontWeight: 900 }}>{countdown}</div>}
          {isRecording && <div style={{ position: "absolute", top: 12, left: 12, zIndex: 30, background: "red", color: "white", padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 800 }}>● REC {recTime}s — Tap button to stop</div>}
          {!recordedUrl ? (
            <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", filter: beauty ? filter + " blur(0.6px) brightness(1.1)" : filter, transform: `${effect !== "none" ? effect + " " : ""}${facing === "user" ? "scaleX(-1)" : ""}` }} />
          ) : recordedFile?.type?.startsWith("image") ? (
            <img src={recordedUrl} style={{ width: "100%", height: "100%", objectFit: "cover", filter: filter, transform: effect }} />
          ) : (
            <video ref={previewRef} src={recordedUrl} autoPlay loop playsInline controls style={{ width: "100%", height: "100%", objectFit: "cover", filter: filter, transform: effect }} />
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
          {["10m", "60s", "15s", "PHOTO", "TEXT"].map(m => <button key={m} onClick={() => { setMode(m); clearAll(); }} style={{ padding: "7px 14px", borderRadius: 999, fontSize: 11, fontWeight: 800, border: `1px solid ${T.border}`, background: mode === m ? "white" : T.card, color: mode === m ? "black" : T.muted, cursor: "pointer" }}>{m}</button>)}
        </div>
        <div style={{ padding: "0 20px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <label style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", border: `1px solid ${T.border}`, cursor: "pointer" }}>
            {recordedUrl ? (isVideoFile ? <video src={recordedUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <img src={recordedUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />) : <div style={{ width: "100%", height: "100%", background: T.card, display: "flex", alignItems: "center", justifyContent: "center", color: T.muted, fontSize: 9, fontWeight: 700 }}>GALLERY</div>}
            <input id="file-input" type="file" accept="video/*,image/*" hidden onChange={onFile} />
          </label>
          <button onClick={handleCapture} style={{ width: 68, height: 68, borderRadius: 999, background: isRecording ? "red" : "white", padding: 3, border: `2px solid ${T.accent}`, cursor: "pointer" }}><div style={{ width: "100%", height: "100%", borderRadius: 999, background: isRecording ? "red" : mode === "PHOTO" ? "white" : T.accent, border: "2px solid black" }}></div></button>
          <button onClick={clearAll} style={{ width: 48, height: 48, borderRadius: 12, background: T.card, border: `1px solid ${T.border}`, color: T.muted, fontSize: 10, fontWeight: 700, cursor: "pointer" }}>CLEAR</button>
        </div>
        <div style={{ padding: "0 16px 12px" }}>
          <p style={{ color: T.muted, fontSize: 12, fontWeight: 700, margin: "0 0 8px" }}>Post to</p>
          <div style={{ display: "flex", gap: 8, background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: 4 }}>
            {[{ id: "feed", label: "Feed" }, { id: "status", label: "Status" }, { id: "both", label: "Both" }].map(o => (
              <button key={o.id} onClick={() => setDestination(o.id)} style={{ flex: 1, padding: "9px 0", borderRadius: 999, fontSize: 13, fontWeight: 800, border: "none", background: destination === o.id ? T.accent : "transparent", color: destination === o.id ? "#121212" : T.text, cursor: "pointer" }}>{o.label}</button>
            ))}
          </div>
          <p style={{ color: T.muted, fontSize: 11, margin: "8px 0 0" }}>{destination === "feed" ? "Go show for Feed only" : destination === "status" ? "Go show for Status only (24h)" : "Go show for Feed + Status"}</p>
        </div>
        {uploadMsg && <p style={{ textAlign: "center", color: T.accent, fontSize: 12, fontWeight: 700, margin: "0 0 8px" }}>{uploadMsg}</p>}
        <div style={{ display: "flex", justifyContent: "center", padding: "0 16px 20px" }}>
          <button onClick={create} disabled={uploading} style={{ background: uploading ? "#5A8F8B" : T.accent, color: "#121212", fontWeight: 800, fontSize: 13, padding: "13px 36px", borderRadius: 999, border: "none", width: "100%", cursor: "pointer" }}>{uploading ? "UPLOADING..." : isRecording ? "RECORDING... Tap button to stop" : "CREATE ✓"}</button>
        </div>
      </div>
    </div>
  );
}