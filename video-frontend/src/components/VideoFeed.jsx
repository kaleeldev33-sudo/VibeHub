import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Heart, MessageCircle, Share2, Rocket, Bookmark,
  Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
  Search, Bell, MoreHorizontal, ChevronLeft,
} from "lucide-react";

// const API = "http://127.0.0.1:8000";
// AFTER - works everywhere
const API = "https://your-backend.onrender.com";
const T = {
  bg: "#121212",
  card: "#1C1C1C",
  border: "#2A2A2A",
  text: "#FFFFFF",
  muted: "#A8A8A8",
  faint: "rgba(255,255,255,0.30)",
  accent: "#7FB3B0",
  like: "#E5484D",
  overlay: "rgba(0,0,0,0.55)",
};

// === NEW: Initials helper - same like Profile page ===
// kaleel -> KA, kaleel_dev -> KA, alexander -> AL, maya -> MA
const getInitials = (name) => {
  if (!name) return "??";
  const clean = name.replace("@", "").replace("_", " ").trim();
  const parts = clean.split(" ").filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
};

// Different soft color for each user, so KA no be same color as AL
const getAvatarColor = (name) => {
  const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"];
  let sum = 0;
  for (let c of (name || "?")) sum += c.charCodeAt(0);
  return colors[sum % colors.length];
};

// === NEW: Reusable Avatar with Initials ===
const Avatar = ({ username, size = 36, fontSize = 13 }) => {
  const initials = getInitials(username);
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: getAvatarColor(username), display: "flex",
      alignItems: "center", justifyContent: "center",
      fontWeight: 800, fontSize, color: "#fff", overflow: "hidden",
    }}>
      {initials}
    </div>
  );
};

export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
  const navigate = useNavigate();

  const [localVideos, setLocalVideos] = useState([
    { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound", title: "Prototyping the new dashboard flow. Keeping it clean, minimal, and thoughtful. #design #buildinpublic", owner: { username: "kaleel_dev" }, image_url: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80" }
  ]);

  const videos = propVideos || localVideos;
  const setVideos = setPropVideos || setLocalVideos;

  const [current, setCurrent] = useState(0);
  const [liked, setLiked] = useState({});
  const [activeComment, setActiveComment] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [commentsFromDB, setCommentsFromDB] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);

  // === NEW: Search states ===
  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState("");

  // Filter videos by search - username, title, caption
  const filteredVideos = searchText.trim()
    ? videos.filter(v => {
        const q = searchText.toLowerCase();
        const uname = (v.owner_username || v.owner?.username || v.username || "").toLowerCase();
        const title = (v.title || v.caption || "").toLowerCase();
        return uname.includes(q) || title.includes(q);
      })
    : videos;

  const videoRefs = useRef({});

  const pauseAllExcept = (keepIdx) => {
    Object.keys(videoRefs.current).forEach((k) => {
      const el = videoRefs.current[k];
      if (el && Number(k) !== keepIdx) {
        try { el.pause(); } catch {}
      }
    });
  };

  useEffect(() => {
    if (selectedVideo === null) {
      Object.values(videoRefs.current).forEach((el) => { try { el.pause(); } catch {} });
      return;
    }
    const t = setTimeout(() => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.dataset.idx);
          if (entry.isIntersecting) {
            setCurrent(idx);
            pauseAllExcept(idx);
            try { entry.target.play().catch(() => {}); } catch {}
          } else {
            try { entry.target.pause(); } catch {}
          }
        });
      }, { threshold: 0.6 });
      Object.values(videoRefs.current).forEach((el) => { if (el) observer.observe(el); });
      videoRefs.current._observer = observer;
    }, 100);
    return () => {
      clearTimeout(t);
      if (videoRefs.current._observer) {
        try { videoRefs.current._observer.disconnect(); } catch {}
        delete videoRefs.current._observer;
      }
    };
    // eslint-disable-next-line
  }, [selectedVideo, videos.length]);

  const getVideoSrc = (v) => {
    if (!v?.video_url) return "";
    if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:") || v.video_url.startsWith("/test")) return v.video_url;
    return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
  };

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await axios.get(`${API}/videos/feed`);
        if (res.data && res.data.length > 0) {
          const withComments = res.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0 }));
          setVideos(withComments);
        } else {
          const res2 = await axios.get(`${API}/videos`);
          if (res2.data && res2.data.length > 0) {
            const withComments = res2.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0 }));
            setVideos(withComments);
          }
        }
      } catch (e) { console.log("Using demo videos", e.message); }
    };
    fetchVideos();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    const fetchComments = async () => {
      if (activeComment === null) return;
      const vid = videos[activeComment];
      if (!vid) return;
      try {
        const res = await axios.get(`${API}/videos/${vid.id}/comments`);
        if (res.data) setCommentsFromDB(res.data);
      } catch { setCommentsFromDB(vid.commentsList || []); }
    };
    fetchComments();
    // eslint-disable-next-line
  }, [activeComment]);

  const handleLike = async (id) => {
    const t = token || localStorage.getItem("token");
    if (!t) return alert("Login first to like");
    const isLiked = liked[id];
    setVideos(v => v.map(vid => vid.id === id ? { ...vid, likes: isLiked ? vid.likes - 1 : vid.likes + 1, like_count: isLiked ? (vid.like_count || vid.likes || 1) - 1 : (vid.like_count || vid.likes || 0) + 1 } : vid));
    setLiked(prev => ({ ...prev, [id]: !prev[id] }));
    try { await axios.post(`${API}/videos/${id}/like`, {}, { headers: { Authorization: `Bearer ${t}` } }); }
    catch (e) {
      try { await axios.post(`${API}/videos/${id}/likes`, {}, { headers: { Authorization: `Bearer ${t}` } }); } catch {}
    }
  };
  const handleAddComment = async () => {
    if (!newComment.trim() || activeComment === null) return;
    const t = token || localStorage.getItem("token");
    const vid = videos[activeComment];
    const copy = [...videos];
    if (!copy[activeComment].commentsList) copy[activeComment].commentsList = [];
    copy[activeComment].commentsList.push({ text: newComment, username: user || "you" });
    copy[activeComment].comments = copy[activeComment].commentsList.length;
    setVideos(copy);
    setCommentsFromDB(prev => [...prev, { text: newComment, username: user || "you" }]);
    const commentText = newComment;
    setNewComment("");
    try { await axios.post(`${API}/videos/${vid.id}/comment`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
    catch (e) {
      try { await axios.post(`${API}/videos/${vid.id}/comments`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
      catch { console.log("Comment saved locally only"); }
    }
  };

  const handleShare = async (idx) => {
    const shareIdx = typeof idx === "number" ? idx : current;
    if (navigator.share) {
      navigator.share({ title: "VibeHub", text: videos[shareIdx]?.title || "Check this on VibeHub", url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied!");
    }
    try { await axios.post(`${API}/videos/${videos[shareIdx].id}/view`); } catch {}
  };

  const vid = videos[current] || videos[0];
  if (!vid) return null;
  const commentsList = commentsFromDB.length > 0 ? commentsFromDB : (videos[activeComment]?.commentsList || []);
  const commentCount = commentsList.length || vid.comments || 0;

  const stories = [
    { name: "Your Story", initial: "+", isYou: true, username: user },
    { name: "design_", initial: "D", username: "design_" },
    { name: "maya_", initial: "", username: "maya_" },
    { name: "theo_", initial: "", username: "theo_" },
    { name: "naturelab", initial: "", username: "naturelab" },
  ];

  const renderComments = () => {
    if (activeComment === null) return null;
    return (
      <div style={{ position: "absolute", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", background: "rgba(0,0,0,0.65)" }} onClick={() => setActiveComment(null)}>
        <div style={{ width: "100%", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, maxHeight: "70%", display: "flex", flexDirection: "column", background: T.card, borderTop: `1px solid ${T.border}` }} onClick={e => e.stopPropagation()}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 10, color: "#fff", background: T.bg, border: `1px solid ${T.border}` }}>VH</div>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>{commentCount} comments</h3>
            </div>
            <button onClick={() => setActiveComment(null)} style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)", color: T.muted, border: "none", cursor: "pointer" }}><X size={16} /></button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
            {commentsList.length > 0 ? commentsList.map((c, idx) => (
              <div key={idx} style={{ display: "flex", gap: 8, fontSize: 12, borderRadius: 12, padding: 10, background: "rgba(255,255,255,0.05)", border: `1px solid ${T.border}` }}>
                <Avatar username={typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you")} size={28} fontSize={10} />
                <div style={{ flex: 1 }}>
                  <span style={{ fontWeight: 700 }}>@{typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you")}</span>
                  <span style={{ display: "block", color: "rgba(255,255,255,0.75)", marginTop: 2 }}>{typeof c === 'string' ? c : c.text}</span>
                </div>
              </div>
            )) : <p style={{ fontSize: 12, textAlign: "center", padding: "32px 0", color: T.muted }}>No comments yet. Be first!<br /><span style={{ fontSize: 10 }}>Comments save to database</span></p>}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddComment()} placeholder="Add comment..." style={{ flex: 1, borderRadius: 999, padding: "12px 16px", fontSize: 13, outline: "none", background: "rgba(255,255,255,0.08)", border: `1px solid ${T.border}`, color: T.text }} />
            <button onClick={handleAddComment} style={{ padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: T.text, color: "#121212", border: "none", cursor: "pointer" }}>Send</button>
          </div>
        </div>
      </div>
    );
  };

  if (selectedVideo !== null) {
    return (
      <div style={{ width: "100%", height: "100dvh", background: "#000", position: "relative", overflow: "hidden", fontFamily: "Inter, system-ui, sans-serif" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 14px", zIndex: 50, background: "linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)" }}>
          <div onClick={() => { pauseAllExcept(-1); setSelectedVideo(null); }} style={{ width: 32, height: 32, background: "rgba(0,0,0,0.4)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} color="#fff" /></div>
          <div style={{ width: 36, height: 22, background: "rgba(0,0,0,0.4)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff", letterSpacing: 1 }}>VH</div>
        </div>
        <div style={{ height: "100%", overflowY: "auto", scrollSnapType: "y mandatory", scrollbarWidth: "none" }}>
          {videos.map((v, idx) => (
            <div key={v.id} style={{ width: "100%", height: "100dvh", scrollSnapAlign: "start", position: "relative", background: "#000" }}>
              <video ref={(el) => { if (el) videoRefs.current[idx] = el; }} data-idx={idx} src={getVideoSrc(v)} autoPlay={idx === selectedVideo} loop playsInline onClick={(e) => { if (e.target.paused) { pauseAllExcept(idx); e.target.play(); } else { e.target.pause(); } }} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", zIndex: 20, background: T.overlay, border: `1px solid ${T.border}`, backdropFilter: "blur(16px)", borderRadius: 999, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
                <button onClick={() => { setCurrent(idx); handleLike(v.id); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: liked[v.id] ? "rgba(229,72,77,0.18)" : "rgba(255,255,255,0.08)" }}><Heart size={22} style={{ color: liked[v.id] ? T.like : T.text, fill: liked[v.id] ? T.like : "none" }} /></div>
                  <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{(v.like_count || v.likes || 0) >= 1000 ? ((v.like_count || v.likes || 0) / 1000).toFixed(1) + "k" : (v.like_count || v.likes || 0)}</span>
                </button>
                <button onClick={() => { setCurrent(idx); setActiveComment(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><MessageCircle size={22} style={{ color: T.text }} /></div>
                  <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.commentsList?.length || commentsFromDB.length || v.comments || 0}</span>
                </button>
                <button onClick={() => { setCurrent(idx); handleShare(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Share2 size={20} style={{ color: T.text }} /></div>
                  <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.shares || 0}</span>
                </button>
                <button onClick={() => { setCurrent(idx); navigate(`/promote/${v.id}`); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: T.card, border: `1px solid ${T.border}` }}><Rocket size={19} style={{ color: T.accent }} /></div>
                  <span style={{ fontSize: 9, marginTop: 4, fontWeight: 700, letterSpacing: 0.5, color: T.text }}>BOOST</span>
                </button>
                <button style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Bookmark size={20} style={{ color: T.text }} /></div>
                  <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.saves || 0}</span>
                </button>
              </div>
              <div style={{ position: "absolute", left: 16, right: 16, bottom: 22, zIndex: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Avatar username={v.owner_username || v.owner?.username || v.username || "Unknown"} size={32} fontSize={11} />
                  <p style={{ color: T.text, fontWeight: 700, fontSize: 15, margin: 0 }}>@{v.owner_username || v.owner?.username || v.username || "Unknown"}</p>
                </div>
                <p style={{ color: "rgba(255,255,255,0.90)", fontSize: 13, lineHeight: "18px", margin: "8px 0 10px", maxWidth: "85%" }}>{v.title || v.caption} {v.description ? `• ${v.description}` : ""}</p>
                <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.25)", borderRadius: 999, overflow: "hidden" }}><div style={{ width: "40%", height: "100%", background: T.accent }} /></div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, color: "#fff", fontSize: 11 }}><span>0:12 / 0:30</span></div>
              </div>
            </div>
          ))}
        </div>
        {renderComments()}
      </div>
    );
  }

  // ============ FEED ============
  return (
    <div style={{ width: "100%", minHeight: "100dvh", background: T.bg, color: T.text, fontFamily: "Inter, system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", paddingBottom: 75 }}>
      {/* HEADER - SEARCH NOW WORKS */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px 10px", position: "sticky", top: 0, background: T.bg, zIndex: 20 }}>
        <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px" }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <button onClick={() => setShowSearch(!showSearch)} style={{ background: showSearch ? "rgba(127,179,176,0.2)" : "none", border: "none", cursor: "pointer", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Search size={21} color={showSearch ? T.accent : T.muted} />
          </button>
          <div style={{ position: "relative" }}><Bell size={21} color={T.muted} /><span style={{ position: "absolute", top: -2, right: -2, width: 7, height: 7, background: T.accent, borderRadius: "50%" }} /></div>
        </div>
      </div>

      {/* SEARCH BAR - SHOW WHEN YOU CLICK SEARCH */}
      {showSearch && (
        <div style={{ padding: "0 16px 12px", display: "flex", gap: 8 }}>
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: "10px 14px" }}>
            <Search size={16} color={T.muted} />
            <input
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search user or video... e.g kaleel"
              style={{ flex: 1, background: "none", border: "none", outline: "none", color: T.text, fontSize: 13 }}
            />
            {searchText && <button onClick={() => setSearchText("")} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer" }}><X size={15} /></button>}
          </div>
          <button onClick={() => { setShowSearch(false); setSearchText(""); }} style={{ background: "none", border: "none", color: T.accent, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
        </div>
      )}

      {/* SEARCH RESULT COUNT */}
      {searchText.trim() && (
        <div style={{ padding: "0 16px 10px", fontSize: 12, color: T.muted }}>
          {filteredVideos.length} result{filteredVideos.length !== 1 ? "s" : ""} for "<b style={{ color: T.text }}>{searchText}</b>"
        </div>
      )}

      {/* STORIES - NOW WITH INITIALS TOO */}
      <div style={{ display: "flex", gap: 16, padding: "10px 16px 16px", overflowX: "auto", scrollbarWidth: "none" }}>
        {stories.map((s, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0, cursor: "pointer" }}>
            {s.isYou ? (
              <div style={{ width: 60, height: 60, borderRadius: "50%", background: getAvatarColor(user || "you"), display: "flex", alignItems: "center", justifyContent: "center", position: "relative", fontWeight: 700, fontSize: 18, color: "#fff" }}>
                {getInitials(user || "you")}
                <span style={{ position: "absolute", bottom: 2, right: 2, width: 16, height: 16, background: T.accent, color: "#121212", borderRadius: "50%", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, border: `2px solid ${T.bg}` }}>+</span>
              </div>
            ) : (
              <Avatar username={s.username} size={60} fontSize={18} />
            )}
            <span style={{ fontSize: 12, color: "#E5E5E5", whiteSpace: "nowrap" }}>{s.name}</span>
          </div>
        ))}
      </div>

      {/* VIDEOS - USE filteredVideos, NOT videos */}
      {filteredVideos.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 20px", color: T.muted }}>
          <Search size={28} color={T.muted} />
          <p style={{ fontSize: 14, marginTop: 10, color: T.text, fontWeight: 700 }}>No results found</p>
          <p style={{ fontSize: 12 }}>Try another username or title</p>
        </div>
      ) : filteredVideos.map((post, idx) => (
        <div key={post.id} style={{ padding: "8px 0 18px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {/* FIXED: DP NOW SHOWS INITIALS FOR EACH OWNER */}
              <Avatar username={post.owner_username || post.owner?.username || post.username || "Unknown"} size={36} fontSize={13} />
              <span style={{ fontWeight: 700, fontSize: 14 }}>@{post.owner_username || post.owner?.username || post.username || "Unknown"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted }}><span style={{ fontSize: 13 }}>• 2h</span><MoreHorizontal size={18} /></div>
          </div>

          <div onClick={() => { setCurrent(idx); setSelectedVideo(idx); }} style={{ padding: "0 16px", cursor: "pointer" }}>
            <div style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: T.card, position: "relative" }}>
              {post.video_url ? <video src={getVideoSrc(post)} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : post.image_url ? <img src={post.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <div style={{ width: "100%", height: "100%", background: T.card }} />}
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 52, height: 52, background: "rgba(0,0,0,0.5)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff" }}>▶</div></div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 8px" }}>
            <div style={{ display: "flex", gap: 18 }}>
              <Heart size={24} style={{ color: liked[post.id] ? T.like : T.text, fill: liked[post.id] ? T.like : "none", cursor: "pointer" }} onClick={() => { setCurrent(idx); handleLike(post.id); }} />
              <MessageCircle size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }} />
              <Share2 size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); handleShare(idx); }} />
            </div>
            <Bookmark size={24} style={{ color: T.text, cursor: "pointer" }} />
          </div>

          <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 7 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>{(post.like_count || post.likes || 0).toLocaleString()} likes</span>
            <p style={{ fontSize: 14, lineHeight: "19px", margin: 0, color: "#EDEDED" }}><b>@{post.owner_username || post.owner?.username || post.username || "Unknown"}</b> {post.title || post.caption}</p>
            <span style={{ fontSize: 13, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>View all {post.commentsList?.length || post.comments || 0} comments</span>
            <span style={{ fontSize: 14, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>Add a comment...</span>
          </div>
        </div>
      ))}

      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 430, margin: "0 auto", background: T.card, borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "space-around", alignItems: "flex-start", padding: "10px 8px 14px", zIndex: 50, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
        <button onClick={() => setCurrent(0)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.text, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Home size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Home</span><span style={{ width: 4, height: 4, borderRadius: "50%", background: T.accent }} /></button>
        <button onClick={() => setPage && setPage("message")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Mail size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Message</span></button>
        <button onClick={() => setPage && setPage("create")} style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginTop: -28, background: T.accent, border: `2px solid ${T.border}`, cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
        <button onClick={() => setPage("wallet")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Briefcase size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Wallet</span></button>
        <button onClick={() => setPage && setPage("profile")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><User size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Profile</span></button>
      </div>
      {renderComments()}
    </div>
  );
}










// import { useState, useEffect, useRef } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import {
//   Heart, MessageCircle, Share2, Rocket, Bookmark,
//   Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
//   Search, Bell, MoreHorizontal, ChevronLeft,
// } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
//   overlay: "rgba(0,0,0,0.55)",
// };

// export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
//   const navigate = useNavigate();

//   const [localVideos, setLocalVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound", title: "Prototyping the new dashboard flow. Keeping it clean, minimal, and thoughtful. #design #buildinpublic", owner: { username: "kaleel_dev" }, image_url: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80" }
//   ]);

//   const videos = propVideos || localVideos;
//   const setVideos = setPropVideos || setLocalVideos;

//   const [current, setCurrent] = useState(0);
//   const [liked, setLiked] = useState({});
//   const [activeComment, setActiveComment] = useState(null);
//   const [newComment, setNewComment] = useState("");
//   const [commentsFromDB, setCommentsFromDB] = useState([]);
//   const [selectedVideo, setSelectedVideo] = useState(null);

//   // --- UPGRADE ONLY: pause others when you scroll ---
//   const videoRefs = useRef({});

//   const pauseAllExcept = (keepIdx) => {
//     Object.keys(videoRefs.current).forEach((k) => {
//       const el = videoRefs.current[k];
//       if (el && Number(k) !== keepIdx) {
//         try { el.pause(); } catch {}
//       }
//     });
//   };

//   useEffect(() => {
//     if (selectedVideo === null) {
//       // Player closed - pause everything
//       Object.values(videoRefs.current).forEach((el) => { try { el.pause(); } catch {} });
//       return;
//     }
//     // Wait for player videos to render, then observe which one dey for screen
//     const t = setTimeout(() => {
//       const observer = new IntersectionObserver((entries) => {
//         entries.forEach((entry) => {
//           const idx = Number(entry.target.dataset.idx);
//           if (entry.isIntersecting) {
//             setCurrent(idx);
//             pauseAllExcept(idx);
//             try { entry.target.play().catch(() => {}); } catch {}
//           } else {
//             try { entry.target.pause(); } catch {}
//           }
//         });
//       }, { threshold: 0.6 });

//       Object.values(videoRefs.current).forEach((el) => { if (el) observer.observe(el); });
//       // Keep observer for cleanup
//       videoRefs.current._observer = observer;
//     }, 100);
//     return () => {
//       clearTimeout(t);
//       if (videoRefs.current._observer) {
//         try { videoRefs.current._observer.disconnect(); } catch {}
//         delete videoRefs.current._observer;
//       }
//     };
//     // eslint-disable-next-line
//   }, [selectedVideo, videos.length]);

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return "";
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:") ||  v.video_url.startsWith("/test")) return v.video_url;
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
//   };

//   useEffect(() => {
//     const fetchVideos = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`);
//         if (res.data && res.data.length > 0) {
//           const withComments = res.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0 }));
//           setVideos(withComments);
//         } else {
//           const res2 = await axios.get(`${API}/videos`);
//           if (res2.data && res2.data.length > 0) {
//             const withComments = res2.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0 }));
//             setVideos(withComments);
//           }
//         }
//       } catch (e) { console.log("Using demo videos", e.message); }
//     };
//     fetchVideos();
//     // eslint-disable-next-line
//   }, []);

//   useEffect(() => {
//     const fetchComments = async () => {
//       if (activeComment === null) return;
//       const vid = videos[activeComment];
//       if (!vid) return;
//       try {
//         const res = await axios.get(`${API}/videos/${vid.id}/comments`);
//         if (res.data) setCommentsFromDB(res.data);
//       } catch { setCommentsFromDB(vid.commentsList || []); }
//     };
//     fetchComments();
//     // eslint-disable-next-line
//   }, [activeComment]);

//   const handleLike = async (id) => {
//     const t = token || localStorage.getItem("token");
//     if (!t) return alert("Login first to like");
//     const isLiked = liked[id];
//     setVideos(v => v.map(vid => vid.id === id ? { ...vid, likes: isLiked ? vid.likes - 1 : vid.likes + 1, like_count: isLiked ? (vid.like_count || vid.likes || 1) - 1 : (vid.like_count || vid.likes || 0) + 1 } : vid));
//     setLiked(prev => ({ ...prev, [id]: !prev[id] }));
//     try { await axios.post(`${API}/videos/${id}/like`, {}, { headers: { Authorization: `Bearer ${t}` } }); }
//     catch (e) {
//       try { await axios.post(`${API}/videos/${id}/likes`, {}, { headers: { Authorization: `Bearer ${t}` } }); } catch {}
//     }
//   };
// const handleAddComment = async () => {
//     if (!newComment.trim() || activeComment === null) return;
//     const t = token || localStorage.getItem("token");
//     const vid = videos[activeComment];
//     const copy = [...videos];
//     if (!copy[activeComment].commentsList) copy[activeComment].commentsList = [];
//     copy[activeComment].commentsList.push({ text: newComment, username: user || "you" });
//     copy[activeComment].comments = copy[activeComment].commentsList.length;
//     setVideos(copy);
//     setCommentsFromDB(prev => [...prev, { text: newComment, username: user || "you" }]);
//     const commentText = newComment;
//     setNewComment("");
//     try { await axios.post(`${API}/videos/${vid.id}/comment`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
//     catch (e) {
//       try { await axios.post(`${API}/videos/${vid.id}/comments`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
//       catch { console.log("Comment saved locally only"); }
//     }
//   };

//   const handleShare = async (idx) => {
//     const shareIdx = typeof idx === "number" ? idx : current;
//     if (navigator.share) {
//       navigator.share({ title: "VibeHub", text: videos[shareIdx]?.title || "Check this on VibeHub", url: window.location.href });
//     } else {
//       navigator.clipboard.writeText(window.location.href);
//       alert("Link copied!");
//     }
//     try { await axios.post(`${API}/videos/${videos[shareIdx].id}/view`); } catch {}
//   };

//   const vid = videos[current] || videos[0];
//   if (!vid) return null;
//   const commentsList = commentsFromDB.length > 0 ? commentsFromDB : (videos[activeComment]?.commentsList || []);
//   const commentCount = commentsList.length || vid.comments || 0;

//   const stories = [
//     { name: "Your Story", initial: "+", isYou: true },
//     { name: "design_", initial: "D" },
//     { name: "maya_", initial: "" },
//     { name: "theo_", initial: "" },
//     { name: "naturelab", initial: "" },
//   ];

//   const renderComments = () => {
//     if (activeComment === null) return null;
//     return (
//       <div style={{ position: "absolute", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", background: "rgba(0,0,0,0.65)" }} onClick={() => setActiveComment(null)}>
//         <div style={{ width: "100%", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, maxHeight: "70%", display: "flex", flexDirection: "column", background: T.card, borderTop: `1px solid ${T.border}` }} onClick={e => e.stopPropagation()}>
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
//             <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
//               <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 10, color: "#fff", background: T.bg, border: `1px solid ${T.border}` }}>VH</div>
//               <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>{commentCount} comments</h3>
//             </div>
//             <button onClick={() => setActiveComment(null)} style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)", color: T.muted, border: "none", cursor: "pointer" }}><X size={16} /></button>
//           </div>
//           <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
//             {commentsList.length > 0 ? commentsList.map((c, idx) => (
//               <div key={idx} style={{ display: "flex", gap: 8, fontSize: 12, borderRadius: 12, padding: 10, background: "rgba(255,255,255,0.05)", border: `1px solid ${T.border}` }}>
//                 <span style={{ fontWeight: 700 }}>@{typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you")}</span>
//  <span style={{ flex: 1, color: "rgba(255,255,255,0.75)" }}>{typeof c === 'string' ? c : c.text}</span>
//               </div>
//             )) : <p style={{ fontSize: 12, textAlign: "center", padding: "32px 0", color: T.muted }}>No comments yet. Be first!<br /><span style={{ fontSize: 10 }}>Comments save to database</span></p>}
//           </div>
//           <div style={{ display: "flex", gap: 8 }}>
//             <input value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddComment()} placeholder="Add comment..." style={{ flex: 1, borderRadius: 999, padding: "12px 16px", fontSize: 13, outline: "none", background: "rgba(255,255,255,0.08)", border: `1px solid ${T.border}`, color: T.text }} />
//             <button onClick={handleAddComment} style={{ padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: T.text, color: "#121212", border: "none", cursor: "pointer" }}>Send</button>
//           </div>
//         </div>
//       </div>
//     );
//   };

//   // ============ PLAYER - RIGHT PICTURE - ALL BUTTONS WORK ============
//   if (selectedVideo !== null) {
//     return (
//       <div style={{ width: "100%", height: "100dvh", background: "#000", position: "relative", overflow: "hidden", fontFamily: "Inter, system-ui, sans-serif" }}>
//         <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 14px", zIndex: 50, background: "linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)" }}>
//           <div onClick={() => { pauseAllExcept(-1); setSelectedVideo(null); }} style={{ width: 32, height: 32, background: "rgba(0,0,0,0.4)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} color="#fff" /></div>
//           <div style={{ width: 36, height: 22, background: "rgba(0,0,0,0.4)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff", letterSpacing: 1 }}>VH</div>
//         </div>

//         <div style={{ height: "100%", overflowY: "auto", scrollSnapType: "y mandatory", scrollbarWidth: "none" }}>
//           {videos.map((v, idx) => (
//             <div key={v.id} style={{ width: "100%", height: "100dvh", scrollSnapAlign: "start", position: "relative", background: "#000" }}>
//               <video ref={(el) => { if (el) videoRefs.current[idx] = el; }} data-idx={idx} src={getVideoSrc(v)} autoPlay={idx === selectedVideo} loop playsInline onClick={(e) => { if (e.target.paused) { pauseAllExcept(idx); e.target.play(); } else { e.target.pause(); } }} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />     
//               {/* RIGHT PILL - ALL WORK IN PLAYER */}
//               <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", zIndex: 20, background: T.overlay, border: `1px solid ${T.border}`, backdropFilter: "blur(16px)", borderRadius: 999, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
//                 <button onClick={() => { setCurrent(idx); handleLike(v.id); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: liked[v.id] ? "rgba(229,72,77,0.18)" : "rgba(255,255,255,0.08)" }}><Heart size={22} style={{ color: liked[v.id] ? T.like : T.text, fill: liked[v.id] ? T.like : "none" }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{(v.like_count || v.likes || 0) >= 1000 ? ((v.like_count || v.likes || 0) / 1000).toFixed(1) + "k" : (v.like_count || v.likes || 0)}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); setActiveComment(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><MessageCircle size={22} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.commentsList?.length || commentsFromDB.length || v.comments || 0}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); handleShare(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Share2 size={20} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.shares || 0}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); navigate(`/promote/${v.id}`); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: T.card, border: `1px solid ${T.border}` }}><Rocket size={19} style={{ color: T.accent }} /></div>
//                   <span style={{ fontSize: 9, marginTop: 4, fontWeight: 700, letterSpacing: 0.5, color: T.text }}>BOOST</span>
//                 </button>
//                 <button style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Bookmark size={20} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.saves || 0}</span>
//                 </button>
//               </div>

//               <div style={{ position: "absolute", left: 16, right: 16, bottom: 22, zIndex: 20 }}>
//                 <p style={{ color: T.text, fontWeight: 700, fontSize: 15, margin: 0 }}>@{v.owner_username || v.owner?.username || v.username || "Unknown"}</p>
//                 <p style={{ color: "rgba(255,255,255,0.90)", fontSize: 13, lineHeight: "18px", margin: "8px 0 10px", maxWidth: "85%" }}>{v.title || v.caption} {v.description ? `• ${v.description}` : ""}</p>
//                 <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.25)", borderRadius: 999, overflow: "hidden" }}><div style={{ width: "40%", height: "100%", background: T.accent }} /></div>
//                 <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, color: "#fff", fontSize: 11 }}><span>0:12 / 0:30</span></div>
//               </div>
//             </div>
//           ))}
//         </div>
//         {renderComments()}
//       </div>
//     );
//   }

//   // ============ FEED - LEFT PICTURE - ALL BUTTONS WORK ============
//   return (
//     <div style={{ width: "100%", minHeight: "100dvh", background: T.bg, color: T.text, fontFamily: "Inter, system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", paddingBottom: 75 }}>
//       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px 10px", position: "sticky", top: 0, background: T.bg, zIndex: 20 }}>
//         <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px" }}>Vibe<span style={{color:T.accent}}>Hub</span></span>
//         <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
//           <Search size={21} color={T.muted} style={{ cursor: "pointer" }} />
//           <div style={{ position: "relative" }}><Bell size={21} color={T.muted} /><span style={{ position: "absolute", top: -2, right: -2, width: 7, height: 7, background: T.accent, borderRadius: "50%" }} /></div>
//         </div>
//       </div>

//       <div style={{ display: "flex", gap: 16, padding: "10px 16px 16px", overflowX: "auto", scrollbarWidth: "none" }}>
//         {stories.map((s, i) => (
//           <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0, cursor: "pointer" }}>
//             <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#2A2A2A", border: s.isYou ? "1px dashed #555" : "none", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", fontWeight: 700, fontSize: 20 }}>
//               {s.initial}
//               {s.isYou && <span style={{ position: "absolute", bottom: 2, right: 2, width: 16, height: 16, background: T.accent, color: "#121212", borderRadius: "50%", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, border: `2px solid ${T.bg}` }}>+</span>}
//             </div>
//             <span style={{ fontSize: 12, color: "#E5E5E5", whiteSpace: "nowrap" }}>{s.name}</span>
//           </div>
//         ))}
//       </div>

//       {videos.map((post, idx) => (
//         <div key={post.id} style={{ padding: "8px 0 18px", borderBottom: `1px solid ${T.border}` }}>
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 12px" }}>
//             <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//               <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#3A3A3A", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}><img src="https://i.pravatar.cc/100?img=12" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
//               <span style={{ fontWeight: 700, fontSize: 14 }}>@{post.owner_username || post.owner?.username || post.username || "Unknown"}</span>
//             </div>
//             <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted }}><span style={{ fontSize: 13 }}>• 2h</span><MoreHorizontal size={18} /></div>
//           </div>

//           <div onClick={() => { setCurrent(idx); setSelectedVideo(idx); }} style={{ padding: "0 16px", cursor: "pointer" }}>
//             <div style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: T.card, position: "relative" }}>
//               {post.video_url ? <video src={getVideoSrc(post)} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : post.image_url ? <img src={post.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <div style={{ width: "100%", height: "100%", background: T.card }} />}
//               <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 52, height: 52, background: "rgba(0,0,0,0.5)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff" }}>▶</div></div>
//             </div>
//           </div>

//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 8px" }}>
//             <div style={{ display: "flex", gap: 18 }}>
//               <Heart size={24} style={{ color: liked[post.id] ? T.like : T.text, fill: liked[post.id] ? T.like : "none", cursor: "pointer" }} onClick={() => { setCurrent(idx); handleLike(post.id); }} />
//  <MessageCircle size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }} />
//               <Share2 size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); handleShare(idx); }} />
//             </div>
//             <Bookmark size={24} style={{ color: T.text, cursor: "pointer" }} />
//           </div>

//           <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 7 }}>
//             <span style={{ fontWeight: 700, fontSize: 15 }}>{(post.like_count || post.likes || 0).toLocaleString()} likes</span>
//             <p style={{ fontSize: 14, lineHeight: "19px", margin: 0, color: "#EDEDED" }}><b>@{post.owner_username || post.owner?.username || post.username || "Unknown"}</b> {post.title || post.caption}</p>
//             <span style={{ fontSize: 13, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>View all {post.commentsList?.length || post.comments || 0} comments</span>
//             <span style={{ fontSize: 14, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>Add a comment...</span>
//           </div>
//         </div>
//       ))}

//       <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 430, margin: "0 auto", background: T.card, borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "space-around", alignItems: "flex-start", padding: "10px 8px 14px", zIndex: 50, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
//         <button onClick={() => setCurrent(0)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.text, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Home size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Home</span><span style={{ width: 4, height: 4, borderRadius: "50%", background: T.accent }} /></button>
//         <button onClick={() => setPage && setPage("message")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Mail size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Message</span></button>
//         <button onClick={() => setPage && setPage("create")} style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginTop: -28, background: T.accent, border: `2px solid ${T.border}`, cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//         <button onClick={() => setPage("wallet")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Briefcase size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Wallet</span></button>
//         <button onClick={() => setPage && setPage("profile")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><User size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Profile</span></button>
//       </div>
//       {renderComments()}
//     </div>
//   );
// }







// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import {
//   Heart, MessageCircle, Share2, Rocket, Bookmark,
//   Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
//   Search, Bell, MoreHorizontal, ChevronLeft,
// } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
//   overlay: "rgba(0,0,0,0.55)",
// };

// export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
//   const navigate = useNavigate();

//   const [localVideos, setLocalVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound", title: "Prototyping the new dashboard flow. Keeping it clean, minimal, and thoughtful. #design #buildinpublic", owner: { username: "kaleel_dev" }, image_url: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80" }
//   ]);

//   const videos = propVideos || localVideos;
//   const setVideos = setPropVideos || setLocalVideos;

//   const [current, setCurrent] = useState(0);
//   const [liked, setLiked] = useState({});
//   const [activeComment, setActiveComment] = useState(null);
//   const [newComment, setNewComment] = useState("");
//   const [commentsFromDB, setCommentsFromDB] = useState([]);
//   const [selectedVideo, setSelectedVideo] = useState(null);

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return "";
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:") ||  v.video_url.startsWith("/test")) return v.video_url;
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
//   };

//   useEffect(() => {
//     const fetchVideos = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`);
//         if (res.data && res.data.length > 0) {
//           const withComments = res.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0 }));
//           setVideos(withComments);
//         } else {
//           const res2 = await axios.get(`${API}/videos`);
//           if (res2.data && res2.data.length > 0) {
//             const withComments = res2.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0 }));
//             setVideos(withComments);
//           }
//         }
//       } catch (e) { console.log("Using demo videos", e.message); }
//     };
//     fetchVideos();
//     // eslint-disable-next-line
//   }, []);

//   useEffect(() => {
//     const fetchComments = async () => {
//       if (activeComment === null) return;
//       const vid = videos[activeComment];
//       if (!vid) return;
//       try {
//         const res = await axios.get(`${API}/videos/${vid.id}/comments`);
//         if (res.data) setCommentsFromDB(res.data);
//       } catch { setCommentsFromDB(vid.commentsList || []); }
//     };
//     fetchComments();
//     // eslint-disable-next-line
//   }, [activeComment]);

//   const handleLike = async (id) => {
//     const t = token || localStorage.getItem("token");
//     if (!t) return alert("Login first to like");
//     const isLiked = liked[id];
//     setVideos(v => v.map(vid => vid.id === id ? { ...vid, likes: isLiked ? vid.likes - 1 : vid.likes + 1, like_count: isLiked ? (vid.like_count || vid.likes || 1) - 1 : (vid.like_count || vid.likes || 0) + 1 } : vid));
//     setLiked(prev => ({ ...prev, [id]: !prev[id] }));
//     try { await axios.post(`${API}/videos/${id}/like`, {}, { headers: { Authorization: `Bearer ${t}` } }); }
//     catch (e) {
//       try { await axios.post(`${API}/videos/${id}/likes`, {}, { headers: { Authorization: `Bearer ${t}` } }); } catch {}
//     }
//   };
// const handleAddComment = async () => {
//     if (!newComment.trim() || activeComment === null) return;
//     const t = token || localStorage.getItem("token");
//     const vid = videos[activeComment];
//     const copy = [...videos];
//     if (!copy[activeComment].commentsList) copy[activeComment].commentsList = [];
//     copy[activeComment].commentsList.push({ text: newComment, username: user || "you" });
//     copy[activeComment].comments = copy[activeComment].commentsList.length;
//     setVideos(copy);
//     setCommentsFromDB(prev => [...prev, { text: newComment, username: user || "you" }]);
//     const commentText = newComment;
//     setNewComment("");
//     try { await axios.post(`${API}/videos/${vid.id}/comment`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
//     catch (e) {
//       try { await axios.post(`${API}/videos/${vid.id}/comments`, { text: commentText }, { headers: t ? { Authorization: `Bearer ${t}` } : {} }); }
//       catch { console.log("Comment saved locally only"); }
//     }
//   };

//   const handleShare = async (idx) => {
//     const shareIdx = typeof idx === "number" ? idx : current;
//     if (navigator.share) {
//       navigator.share({ title: "VibeHub", text: videos[shareIdx]?.title || "Check this on VibeHub", url: window.location.href });
//     } else {
//       navigator.clipboard.writeText(window.location.href);
//       alert("Link copied!");
//     }
//     try { await axios.post(`${API}/videos/${videos[shareIdx].id}/view`); } catch {}
//   };

//   const vid = videos[current] || videos[0];
//   if (!vid) return null;
//   const commentsList = commentsFromDB.length > 0 ? commentsFromDB : (videos[activeComment]?.commentsList || []);
//   const commentCount = commentsList.length || vid.comments || 0;

//   const stories = [
//     { name: "Your Story", initial: "+", isYou: true },
//     { name: "design_", initial: "D" },
//     { name: "maya_", initial: "" },
//     { name: "theo_", initial: "" },
//     { name: "naturelab", initial: "" },
//   ];

//   const renderComments = () => {
//     if (activeComment === null) return null;
//     return (
//       <div style={{ position: "absolute", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", background: "rgba(0,0,0,0.65)" }} onClick={() => setActiveComment(null)}>
//         <div style={{ width: "100%", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, maxHeight: "70%", display: "flex", flexDirection: "column", background: T.card, borderTop: `1px solid ${T.border}` }} onClick={e => e.stopPropagation()}>
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
//             <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
//               <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 10, color: "#fff", background: T.bg, border: `1px solid ${T.border}` }}>VH</div>
//               <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>{commentCount} comments</h3>
//             </div>
//             <button onClick={() => setActiveComment(null)} style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)", color: T.muted, border: "none", cursor: "pointer" }}><X size={16} /></button>
//           </div>
//           <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
//             {commentsList.length > 0 ? commentsList.map((c, idx) => (
//               <div key={idx} style={{ display: "flex", gap: 8, fontSize: 12, borderRadius: 12, padding: 10, background: "rgba(255,255,255,0.05)", border: `1px solid ${T.border}` }}>
//                 <span style={{ fontWeight: 700 }}>@{typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you")}</span>
//  <span style={{ flex: 1, color: "rgba(255,255,255,0.75)" }}>{typeof c === 'string' ? c : c.text}</span>
//               </div>
//             )) : <p style={{ fontSize: 12, textAlign: "center", padding: "32px 0", color: T.muted }}>No comments yet. Be first!<br /><span style={{ fontSize: 10 }}>Comments save to database</span></p>}
//           </div>
//           <div style={{ display: "flex", gap: 8 }}>
//             <input value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddComment()} placeholder="Add comment..." style={{ flex: 1, borderRadius: 999, padding: "12px 16px", fontSize: 13, outline: "none", background: "rgba(255,255,255,0.08)", border: `1px solid ${T.border}`, color: T.text }} />
//             <button onClick={handleAddComment} style={{ padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: T.text, color: "#121212", border: "none", cursor: "pointer" }}>Send</button>
//           </div>
//         </div>
//       </div>
//     );
//   };

//   // ============ PLAYER - RIGHT PICTURE - ALL BUTTONS WORK ============
//   if (selectedVideo !== null) {
//     return (
//       <div style={{ width: "100%", height: "100dvh", background: "#000", position: "relative", overflow: "hidden", fontFamily: "Inter, system-ui, sans-serif" }}>
//         <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 14px", zIndex: 50, background: "linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)" }}>
//           <div onClick={() => setSelectedVideo(null)} style={{ width: 32, height: 32, background: "rgba(0,0,0,0.4)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} color="#fff" /></div>
//           <div style={{ width: 36, height: 22, background: "rgba(0,0,0,0.4)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff", letterSpacing: 1 }}>VH</div>
//         </div>

//         <div style={{ height: "100%", overflowY: "auto", scrollSnapType: "y mandatory", scrollbarWidth: "none" }}>
//           {videos.map((v, idx) => (
//             <div key={v.id} style={{ width: "100%", height: "100dvh", scrollSnapAlign: "start", position: "relative", background: "#000" }}>
//               <video src={getVideoSrc(v)} autoPlay={idx === selectedVideo}  loop playsInline onClick={(e) => e.target.paused ? e.target.play() : e.target.pause()} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />     
//               {/* RIGHT PILL - ALL WORK IN PLAYER */}
//               <div style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", zIndex: 20, background: T.overlay, border: `1px solid ${T.border}`, backdropFilter: "blur(16px)", borderRadius: 999, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
//                 <button onClick={() => { setCurrent(idx); handleLike(v.id); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: liked[v.id] ? "rgba(229,72,77,0.18)" : "rgba(255,255,255,0.08)" }}><Heart size={22} style={{ color: liked[v.id] ? T.like : T.text, fill: liked[v.id] ? T.like : "none" }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{(v.like_count || v.likes || 0) >= 1000 ? ((v.like_count || v.likes || 0) / 1000).toFixed(1) + "k" : (v.like_count || v.likes || 0)}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); setActiveComment(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><MessageCircle size={22} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.commentsList?.length || commentsFromDB.length || v.comments || 0}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); handleShare(idx); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Share2 size={20} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.shares || 0}</span>
//                 </button>
//                 <button onClick={() => { setCurrent(idx); navigate(`/promote/${v.id}`); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: T.card, border: `1px solid ${T.border}` }}><Rocket size={19} style={{ color: T.accent }} /></div>
//                   <span style={{ fontSize: 9, marginTop: 4, fontWeight: 700, letterSpacing: 0.5, color: T.text }}>BOOST</span>
//                 </button>
//                 <button style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)" }}><Bookmark size={20} style={{ color: T.text }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: T.text }}>{v.saves || 0}</span>
//                 </button>
//               </div>

//               <div style={{ position: "absolute", left: 16, right: 16, bottom: 22, zIndex: 20 }}>
//                 <p style={{ color: T.text, fontWeight: 700, fontSize: 15, margin: 0 }}>@{v.owner?.username || v.username || user}</p>
//                 <p style={{ color: "rgba(255,255,255,0.90)", fontSize: 13, lineHeight: "18px", margin: "8px 0 10px", maxWidth: "85%" }}>{v.title || v.caption} {v.description ? `• ${v.description}` : ""}</p>
//                 <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.25)", borderRadius: 999, overflow: "hidden" }}><div style={{ width: "40%", height: "100%", background: T.accent }} /></div>
//                 <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, color: "#fff", fontSize: 11 }}><span>0:12 / 0:30</span></div>
//               </div>
//             </div>
//           ))}
//         </div>
//         {renderComments()}
//       </div>
//     );
//   }

//   // ============ FEED - LEFT PICTURE - ALL BUTTONS WORK ============
//   return (
//     <div style={{ width: "100%", minHeight: "100dvh", background: T.bg, color: T.text, fontFamily: "Inter, system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", paddingBottom: 75 }}>
//       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px 10px", position: "sticky", top: 0, background: T.bg, zIndex: 20 }}>
//         <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px" }}>VibeHub</span>
//         <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
//           <Search size={21} color={T.muted} style={{ cursor: "pointer" }} />
//           <div style={{ position: "relative" }}><Bell size={21} color={T.muted} /><span style={{ position: "absolute", top: -2, right: -2, width: 7, height: 7, background: T.accent, borderRadius: "50%" }} /></div>
//         </div>
//       </div>

//       <div style={{ display: "flex", gap: 16, padding: "10px 16px 16px", overflowX: "auto", scrollbarWidth: "none" }}>
//         {stories.map((s, i) => (
//           <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0, cursor: "pointer" }}>
//             <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#2A2A2A", border: s.isYou ? "1px dashed #555" : "none", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", fontWeight: 700, fontSize: 20 }}>
//               {s.initial}
//               {s.isYou && <span style={{ position: "absolute", bottom: 2, right: 2, width: 16, height: 16, background: T.accent, color: "#121212", borderRadius: "50%", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, border: `2px solid ${T.bg}` }}>+</span>}
//             </div>
//             <span style={{ fontSize: 12, color: "#E5E5E5", whiteSpace: "nowrap" }}>{s.name}</span>
//           </div>
//         ))}
//       </div>

//       {videos.map((post, idx) => (
//         <div key={post.id} style={{ padding: "8px 0 18px", borderBottom: `1px solid ${T.border}` }}>
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 12px" }}>
//             <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//               <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#3A3A3A", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}><img src="https://i.pravatar.cc/100?img=12" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
//               <span style={{ fontWeight: 700, fontSize: 14 }}>@{post.owner?.username || post.username || user}</span>
//             </div>
//             <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted }}><span style={{ fontSize: 13 }}>• 2h</span><MoreHorizontal size={18} /></div>
//           </div>

//           <div onClick={() => { setCurrent(idx); setSelectedVideo(idx); }} style={{ padding: "0 16px", cursor: "pointer" }}>
//             <div style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: T.card, position: "relative" }}>
//               {post.video_url ? <video src={getVideoSrc(post)} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : post.image_url ? <img src={post.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <div style={{ width: "100%", height: "100%", background: T.card }} />}
//               <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 52, height: 52, background: "rgba(0,0,0,0.5)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff" }}>▶</div></div>
//             </div>
//           </div>

//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 8px" }}>
//             <div style={{ display: "flex", gap: 18 }}>
//               <Heart size={24} style={{ color: liked[post.id] ? T.like : T.text, fill: liked[post.id] ? T.like : "none", cursor: "pointer" }} onClick={() => { setCurrent(idx); handleLike(post.id); }} />
//  <MessageCircle size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }} />
//               <Share2 size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); handleShare(idx); }} />
//             </div>
//             <Bookmark size={24} style={{ color: T.text, cursor: "pointer" }} />
//           </div>

//           <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 7 }}>
//             <span style={{ fontWeight: 700, fontSize: 15 }}>{(post.like_count || post.likes || 0).toLocaleString()} likes</span>
//             <p style={{ fontSize: 14, lineHeight: "19px", margin: 0, color: "#EDEDED" }}><b>@{post.owner?.username || post.username || user}</b> {post.title || post.caption}</p>
//             <span style={{ fontSize: 13, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>View all {post.commentsList?.length || post.comments || 0} comments</span>
//             <span style={{ fontSize: 14, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>Add a comment...</span>
//           </div>
//         </div>
//       ))}

//       <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 430, margin: "0 auto", background: T.card, borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "space-around", alignItems: "flex-start", padding: "10px 8px 14px", zIndex: 50, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
//         <button onClick={() => setCurrent(0)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.text, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Home size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Home</span><span style={{ width: 4, height: 4, borderRadius: "50%", background: T.accent }} /></button>
//         <button onClick={() => setPage && setPage("message")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Mail size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Message</span></button>
//         <button onClick={() => setPage && setPage("create")} style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginTop: -28, background: T.card, border: `2px solid ${T.border}`, cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//         <button onClick={() => setPage("wallet")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Briefcase size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Wallet</span></button>
//         <button onClick={() => setPage && setPage("profile")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><User size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Profile</span></button>
//       </div>
//       {renderComments()}
//     </div>
//   );
// }






// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import {
//   Heart, MessageCircle, Share2, Rocket, Bookmark,
//   Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
// } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// // --- MATURED DESIGN TOKENS - DO NOT HARDCODE COLORS IN JSX ---
// const T = {
//   bg: "#121212",
//   card: "#1C1C1C",
//   border: "#2A2A2A",
//   text: "#FFFFFF",
//   muted: "#A8A8A8",
//   faint: "rgba(255,255,255,0.30)",
//   accent: "#7FB3B0",
//   like: "#E5484D",
//   overlay: "rgba(0,0,0,0.55)",
// };

// export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
//   const navigate = useNavigate();

//   const [localVideos, setLocalVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound" }
//   ]);

//   const videos = propVideos || localVideos;
//   const setVideos = setPropVideos || setLocalVideos;

//   const [current, setCurrent] = useState(0);
//   const [liked, setLiked] = useState({});
//   const [activeComment, setActiveComment] = useState(null);
//   const [newComment, setNewComment] = useState("");
//   const [commentsFromDB, setCommentsFromDB] = useState([]);

//   const getVideoSrc = (v) => {
//     if (!v?.video_url) return "";
//     if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:") || v.video_url.startsWith("/test")) return v.video_url;
//     return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
//   };

//   useEffect(() => {
//     const fetchVideos = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`);
//         if (res.data && res.data.length > 0) {
//           const withComments = res.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0 }));
//           setVideos(withComments);
//         } else {
//           const res2 = await axios.get(`${API}/videos`);
//           if (res2.data && res2.data.length > 0) {
//             const withComments = res2.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0 }));
//             setVideos(withComments);
//           }
//         }
//       } catch (e) {
//         console.log("Using demo videos", e.message);
//       }
//     };
//     fetchVideos();
//     // eslint-disable-next-line
//   }, []);

//   useEffect(() => {
//     const fetchComments = async () => {
//       if (activeComment === null) return;
//       const vid = videos[activeComment];
//       if (!vid) return;
//       try {
//         const res = await axios.get(`${API}/videos/${vid.id}/comments`);
//         if (res.data) setCommentsFromDB(res.data);
//       } catch {
//         setCommentsFromDB(vid.commentsList || []);
//       }
//     };
//     fetchComments();
//     // eslint-disable-next-line
//   }, [activeComment]);

//   const handleLike = async (id) => {
//     const t = token || localStorage.getItem("token");
//     if (!t) return alert("Login first to like");
//     const isLiked = liked[id];

//     setVideos(v => v.map(vid => vid.id === id ? { ...vid, likes: isLiked ? vid.likes - 1 : vid.likes + 1, like_count: isLiked ? (vid.like_count || vid.likes || 1) - 1 : (vid.like_count || vid.likes || 0) + 1 } : vid));
//     setLiked(prev => ({ ...prev, [id]: !prev[id] }));

//     try {
//       await axios.post(`${API}/videos/${id}/like`, {}, {
//         headers: { Authorization: `Bearer ${t}` }
//       });
//     } catch (e) {
//       console.log("Like saved locally, backend:", e.message);
//       try {
//         await axios.post(`${API}/videos/${id}/likes`, {}, {
//           headers: { Authorization: `Bearer ${t} `}
//         });
//       } catch {}
//     }
//   };

//   const handleAddComment = async () => {
//     if (!newComment.trim() || activeComment === null) return;
//     const t = token || localStorage.getItem("token");
//     const vid = videos[activeComment];
//  const copy = [...videos];
//     if (!copy[activeComment].commentsList) copy[activeComment].commentsList = [];
//     copy[activeComment].commentsList.push({ text: newComment, username: user || "you" });
//     copy[activeComment].comments = copy[activeComment].commentsList.length;
//     setVideos(copy);
//     setCommentsFromDB(prev => [...prev, { text: newComment, username: user || "you" }]);
//     const commentText = newComment;
//     setNewComment("");

//     try {
//       await axios.post(`${API}/videos/${vid.id}/comment`, { text: commentText }, {
//         headers: t ? { Authorization: `Bearer ${t}` } : {}
//       });
//     } catch (e) {
//       try {
//         await axios.post(`${API}/videos/${vid.id}/comments`, { text: commentText }, {
//           headers: t ? { Authorization: `Bearer ${t}` } : {}
//         });
//       } catch {
//         console.log("Comment saved locally only");
//       }
//     }
//   };

//   const handleShare = async () => {
//     if (navigator.share) {
//       navigator.share({ title: "VibeHub", text: videos[current]?.title || "Check this on VibeHub", url: window.location.href });
//     } else {
//       navigator.clipboard.writeText(window.location.href);
//       alert("Link copied!");
//     }
//     try {
//       await axios.post(`${API}/videos/${videos[current].id}/view`);
//     } catch {}
//   };

//   const vid = videos[current] || videos[0];
//   if (!vid) return null;

//   const commentsList = commentsFromDB.length > 0 ? commentsFromDB : (videos[activeComment]?.commentsList || []);
//   const commentCount = commentsList.length || vid.comments || 0;

//   return (
//     <div className="h-screen w-full relative overflow-hidden" style={{ background: T.bg }}>
//       <div className="h-full relative">
//         <video
//           key={vid.id}
//           src={getVideoSrc(vid)}
//           className="h-full w-full object-cover"
//           autoPlay loop playsInline
//           onClick={() => setCurrent((p) => (p + 1) % videos.length)}
//         />

//         {/* HEADER - MATURED */}
//         <div className="absolute top-0 left-0 right-0 p-3 flex justify-between items-center z-10" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.75), rgba(0,0,0,0.15), transparent)" }}>
//           <div className="flex items-center gap-2">
//             <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-[12px]" style={{ background: T.card, border: `1px solid ${T.border}` }}>
//               VH <span className="w-1.5 h-1.5 rounded-full ml-0.5" style={{ background: T.accent }} />
//             </div>
//             {vid.is_promoted === 1 && <span className="ml-1 text-[8px] px-2 py-0.5 rounded-full text-white font-bold tracking-widest" style={{ background: T.card, border: `1px solid ${T.border}` }}>PROMOTED</span>}
//           </div>
//           <button onClick={() => setPage && setPage("profile")} className="w-9 h-9 rounded-full flex items-center justify-center text-white active:scale-90 transition" style={{ background: T.overlay, border: `1px solid ${T.border}` }}><User size={16} /></button>
//         </div>

//         {/* RIGHT ACTION BAR - MATURED GLASS */}
//         <div className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full py-4 px-2.5 flex flex-col gap-5 z-10" style={{ background: T.overlay, border: `1px solid ${T.border}`, backdropFilter: "blur(16px)" }}>
//           <button onClick={() => handleLike(vid.id)} className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: liked[vid.id] ? "rgba(229,72,77,0.18)" : "rgba(255,255,255,0.08)" }}>
//               <Heart size={22} style={{ color: liked[vid.id] ? T.like : T.text, fill: liked[vid.id] ? T.like : "none" }} />
//             </div>
//             <span className="text-[10px] mt-1 font-semibold" style={{ color: T.text }}>{vid.like_count || vid.likes || 0}</span>
//           </button>
// <button onClick={() => setActiveComment(current)} className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.08)" }}>
//               <MessageCircle size={22} style={{ color: T.text }} />
//             </div>
//             <span className="text-[10px] mt-1 font-semibold" style={{ color: T.text }}>{vid.commentsList?.length || commentsFromDB.length || vid.comments || 0}</span>
//           </button>

//           <button onClick={handleShare} className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.08)" }}>
//               <Share2 size={20} style={{ color: T.text }} />
//             </div>
//             <span className="text-[10px] mt-1 font-semibold" style={{ color: T.text }}>{vid.shares || 0}</span>
//           </button>

//           <button onClick={() => navigate(`/promote/${vid.id}`)} className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: T.card, border: `1px solid ${T.border} `}}>
//               <Rocket size={19} style={{ color: T.accent }} />
//             </div>
//             <span className="text-[9px] mt-1 font-bold tracking-wider" style={{ color: T.text }}>BOOST</span>
//           </button>

//           <button className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.08)" }}>
//               <Bookmark size={20} style={{ color: T.text }} />
//             </div>
//             <span className="text-[10px] mt-1 font-semibold" style={{ color: T.text }}>{vid.saves || 0}</span>
//           </button>
//         </div>

//         {/* BOTTOM CAPTION */}
//         <div className="absolute bottom-24 left-3 right-16 z-10">
//           <p className="font-bold text-[15px]" style={{ color: T.text }}>@{vid.owner?.username || vid.username || user}</p>
//           <p className="text-[13px] mt-1 leading-snug" style={{ color: "rgba(255,255,255,0.90)" }}>{vid.title || vid.caption} {vid.description ? `• ${vid.description}` : ""}</p>
//           <div className="flex items-center gap-3 mt-2 text-[11px]" style={{ color: T.muted }}>
//             <span className="flex items-center gap-1"><Music2 size={12} /> {vid.sound_name || "Original sound"}</span>
//             <span className="flex items-center gap-1"><Eye size={12} /> {vid.view_count || 0} views</span>
//           </div>
//           <p className="text-[10px] mt-2" style={{ color: T.faint }}>Tap video for next • {current + 1}/{videos.length}</p>
//         </div>

//         BOTTOM NAV - MATURED
//         <div className="fixed bottom-0 w-full max-w-[430px] flex justify-around items-center py-2.5 px-6 rounded-t-[24px] z-20" style={{ background: `${T.card}F2`, borderTop: `1px solid ${T.border}`, backdropFilter: "blur(16px)" }}>
//           <button onClick={() => setPage?.("dashboard")} className="flex flex-col items-center transition" style={{ color: T.text }}>
//             <Home size={20} /><span className="text-[9px] mt-1">Home</span><span className="w-1 h-1 rounded-full mt-0.5" style={{ background: T.accent }} />
//           </button>
//           <button onClick={() => setPage?.("message")}  className="flex flex-col items-center transition" style={{ color: T.muted }}><Mail size={20} /><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-[52px] h-[52px] rounded-full flex items-center justify-center -mt-7" style={{ background: T.card, border: `2px solid ${T.border}`, boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}>
//  <Plus size={26} style={{ color: T.text }} />
//           </button>
//           <button onClick={() => setPage?.("wallet")} className="flex flex-col items-center transition" style={{ color: T.muted }}><Briefcase size={20} /><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage?.("profile")} className="flex flex-col items-center transition" style={{ color: T.muted }}><User size={20} /><span className="text-[9px] mt-1">Profile</span></button>
//         </div>
//       </div>

//       {/* COMMENTS - MATURED */}
//       {activeComment !== null && (
//         <div className="absolute inset-0 z-30 flex items-end" style={{ background: "rgba(0,0,0,0.65)" }} onClick={() => setActiveComment(null)}>
//           <div className="w-full rounded-t-[24px] p-4 max-h-[70%] flex flex-col shadow-2xl" style={{ background: T.card, borderTop: `1px solid ${T.border}` }} onClick={e => e.stopPropagation()}>
//             <div className="flex justify-between items-center mb-4">
//               <div className="flex items-center gap-2">
//                 <div className="w-6 h-6 rounded-md flex items-center justify-center font-black text-white text-[10px]" style={{ background: T.bg, border: `1px solid ${T.border}` }}>VH</div>
//                 <h3 className="text-[14px] font-bold" style={{ color: T.text }}>{commentCount} comments</h3>
//               </div>
//               <button onClick={() => setActiveComment(null)} className="w-8 h-8 rounded-full flex items-center justify-center transition" style={{ background: "rgba(255,255,255,0.08)", color: T.muted }}><X size={16} /></button>
//             </div>

//             <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
//               {commentsList.length > 0 ? (
//                 commentsList.map((c, idx) => (
//                   <div key={idx} className="flex gap-2 text-[12px] rounded-xl p-2.5" style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${T.border}` }}>
//                     <span className="font-bold" style={{ color: T.text }}>@{typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you")}</span>
//                     <span className="flex-1" style={{ color: "rgba(255,255,255,0.75)" }}>{typeof c === 'string' ? c : c.text}</span>
//                   </div>
//                 ))
//               ) : (
//                 <p className="text-[12px] text-center py-8" style={{ color: T.muted }}>No comments yet. Be first!<br /><span className="text-[10px]">Comments save to database</span></p>
//               )}
//             </div>

//             <div className="flex gap-2">
//               <input
//                 value={newComment}
//                 onChange={e => setNewComment(e.target.value)}
//                 onKeyDown={e => e.key === "Enter" && handleAddComment()}
//                 placeholder="Add comment..."
//                 className="flex-1 rounded-full px-4 py-3 text-[13px] outline-none"
//                 style={{ background: "rgba(255,255,255,0.08)", border: `1px solid ${T.border}`, color: T.text }}
//               />
//               <button onClick={handleAddComment} className="px-6 py-3 rounded-full text-[13px] font-bold active:scale-95 transition" style={{ background: T.text, color: "#121212" }}>Send</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }



// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import {
//   Heart, MessageCircle, Share2, Rocket, Bookmark,
//   Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
//   Wallet
// } from "lucide-react";

// const API = "http://127.0.0.1:8000";

// export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos }) {
//   const navigate = useNavigate();

//   const [localVideos, setLocalVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound" }
//   ]);

//   const videos = propVideos || localVideos;
//   const setVideos = setPropVideos || setLocalVideos;

//   const [current, setCurrent] = useState(0);
//   const [liked, setLiked] = useState({});
//   const [activeComment, setActiveComment] = useState(null);
//   const [newComment, setNewComment] = useState("");
//   const [commentsFromDB, setCommentsFromDB] = useState([]);

//   const getVideoSrc = (v) => {
//     if(!v?.video_url) return "";
//     if(v.video_url.startsWith("http") || v.video_url.startsWith("blob:") || v.video_url.startsWith("/test")) return v.video_url;
//     return `${API}${v.video_url.startsWith("/")? "" : "/"}${v.video_url}`;
//   }

//   useEffect(() => {
//     const fetchVideos = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`);
//         if (res.data && res.data.length > 0) {
//           const withComments = res.data.map(v => ({...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0 }));
//           setVideos(withComments);
//         } else {
//           const res2 = await axios.get(`${API}/videos`);
//           if (res2.data && res2.data.length > 0) {
//             const withComments = res2.data.map(v => ({...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0 }));
//             setVideos(withComments);
//           }
//         }
//       } catch (e) {
//         console.log("Using demo videos", e.message);
//       }
//     };
//     fetchVideos();
//   }, []);

//   // FETCH COMMENTS FROM DB WHEN YOU OPEN COMMENTS
//   useEffect(() => {
//     const fetchComments = async () => {
//       if(activeComment === null) return;
//       const vid = videos[activeComment];
//       if(!vid) return;
//       try {
//         const res = await axios.get(`${API}/videos/${vid.id}/comments`);
//         if(res.data) setCommentsFromDB(res.data);
//       } catch {
//         setCommentsFromDB(vid.commentsList || []);
//       }
//     }
//     fetchComments();
//   }, [activeComment]);

//   const handleLike = async (id) => {
//     const t = token || localStorage.getItem("token");
//     if (!t) return alert("Login first to like");
//     const isLiked = liked[id];

//     // Optimistic UI update
//     setVideos(v => v.map(vid => vid.id === id? {...vid, likes: isLiked? vid.likes - 1 : vid.likes + 1, like_count: isLiked? (vid.like_count||vid.likes||1)-1 : (vid.like_count||vid.likes||0)+1 } : vid));
//     setLiked(prev => ({...prev, [id]:!prev[id] }));

//     // SAVE TO DATABASE - LOCKED
//     try {
//       await axios.post(`${API}/videos/${id}/like`, {}, {
//         headers: { Authorization: `Bearer ${t}` }
//       });
//     } catch (e) {
//       console.log("Like saved locally, backend:", e.message);
//       try {
//         await axios.post(`${API}/videos/${id}/likes`, {}, {
//           headers: { Authorization: `Bearer ${t}` }
//         });
//       } catch {}
//     }
//   };

//   const handleAddComment = async () => {
//     if (!newComment.trim() || activeComment === null) return;
//     const t = token || localStorage.getItem("token");
//     const vid = videos[activeComment];

//     // Optimistic UI
//     const copy = [...videos];
//     if (!copy[activeComment].commentsList) copy[activeComment].commentsList = [];
//  copy[activeComment].commentsList.push({ text: newComment, username: user || "you" });
//     copy[activeComment].comments = copy[activeComment].commentsList.length;
//     setVideos(copy);
//     setCommentsFromDB(prev => [...prev, { text: newComment, username: user || "you" }]);
//     const commentText = newComment;
//     setNewComment("");

//     // SAVE TO DATABASE - LOCKED
//     try {
//       await axios.post(`${API}/videos/${vid.id}/comment`, { text: commentText }, {
//         headers: t? { Authorization: `Bearer ${t}` } : {}
//       });
//     } catch (e) {
//       try {
//         await axios.post(`${API}/videos/${vid.id}/comments`, { text: commentText }, {
//           headers: t? { Authorization: `Bearer ${t}` } : {}
//         });
//       } catch {
//         console.log("Comment saved locally only");
//       }
//     }
//   };

//   const handleShare = async () => {
//     if (navigator.share) {
//       navigator.share({ title: "VibeHub", text: videos[current]?.title || "Check this on VibeHub", url: window.location.href });
//     } else {
//       navigator.clipboard.writeText(window.location.href);
//       alert("Link copied!");
//     }
//     // Increase view count in DB
//     try {
//       await axios.post(`${API}/videos/${videos[current].id}/view`);
//     } catch {}
//   };

//   const vid = videos[current] || videos[0];
//   if (!vid) return null;

//   return (
//     <div className="h-screen w-full bg-black relative overflow-hidden">
//       <div className="h-full relative">
//         <video
//           key={vid.id}
//           src={getVideoSrc(vid)}
//           className="h-full w-full object-cover"
//           autoPlay loop playsInline 
//           onClick={() => setCurrent((p) => (p + 1) % videos.length)}
//         />

//         {/* HEADER - VH LOGO LOCKED + UPDATED ICONS */}
//         <div className="absolute top-0 left-0 right-0 p-3 flex justify-between items-center bg-gradient-to-b from-black/80 via-black/20 to-transparent z-10">
//           <div className="flex items-center gap-2">
//             <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6A1BFF] to-[#E893FD] flex items-center justify-center font-black text-white text-[12px] shadow-lg shadow-purple-500/20">VH</div>
//             <h1 className="text-white font-bold tracking-widest text-[14px]"></h1>
//             {vid.is_promoted === 1 && <span className="ml-2 bg-gradient-to-r from-[#6A1BFF] to-[#E893FD] text-[8px] px-2 py-0.5 rounded-full text-white font-black">PROMOTED</span>}
//           </div>
//           <button onClick={() => setPage && setPage("profile")} className="w-9 h-9 rounded-full bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center text-white active:scale-90 transition"><User size={16} /></button>
//         </div>

//         {/* GLASS ACTION BAR - RIGHT SIDE - UPDATED ICONS */}
//         <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full py-4 px-3 flex flex-col gap-6 z-10 shadow-2xl">
//           <button onClick={() => handleLike(vid.id)} className="flex flex-col items-center active:scale-90 transition group">
//             <div className={`w-10 h-10 rounded-full flex items-center justify-center transition ${liked[vid.id]? "bg-red-500/20" : "bg-white/10 group-hover:bg-white/20"}`}>
//               <Heart size={22} className={`${liked[vid.id]? "text-red-500 fill-red-500" : "text-white"} transition`} />
//             </div>
//             <span className="text-[10px] text-white mt-1 font-bold">{vid.like_count || vid.likes || 0}</span>
//           </button>

//           <button onClick={() => setActiveComment(current)} className="flex flex-col items-center active:scale-90 transition group">
//             <div className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition">
//               <MessageCircle size={22} className="text-white" />
//             </div>
//             <span className="text-[10px] text-white mt-1 font-bold">{vid.commentsList?.length||  commentsFromDB.length || vid.comments || 0}</span>
//           </button>
// <button onClick={handleShare} className="flex flex-col items-center active:scale-90 transition group">
//             <div className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition">
//               <Share2 size={20} className="text-white" />
//             </div>
//             <span className="text-[10px] text-white mt-1 font-bold">{vid.shares || 0}</span>
//           </button>

//           <button onClick={()=>navigate(`/promote/${vid.id}`)} className="flex flex-col items-center active:scale-90 transition">
//             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00FFFF] to-[#FF00FF] flex items-center justify-center shadow-lg shadow-purple-500/20">
//               <Rocket size={20} className="text-white" />
//             </div>
//             <span className="text-[9px] text-white mt-1 font-black tracking-wider">BOOST</span>
//           </button>


//           <button className="flex flex-col items-center active:scale-90 transition group">
//             <div className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition">
//               <Bookmark size={20} className="text-white" />
//             </div>
//             <span className="text-[10px] text-white mt-1 font-bold">{vid.saves || 0}</span>
//           </button>
//         </div>

//         {/* BOTTOM CAPTION - DB CONNECTED */}
//         <div className="absolute bottom-24 left-3 right-16 z-10">
//           <p className="text-white font-bold text-[15px]">@{vid.owner?.username || vid.username || user}</p>
//           <p className="text-white/90 text-[13px] mt-1 leading-snug">{vid.title || vid.caption} {vid.description? `• ${vid.description}` : ""}</p>
//           <div className="flex items-center gap-3 mt-2 text-white/60 text-[11px]">
//             <span className="flex items-center gap-1"><Music2 size={12} /> {vid.sound_name || "Original sound"}</span>
//             <span className="flex items-center gap-1"><Eye size={12} /> {vid.view_count || 0} views</span>
//           </div>
//           <p className="text-white/30 text-[10px] mt-2">Tap video for next • {current + 1}/{videos.length}</p>
//         </div>

//         {/* BOTTOM NAV - GLASS + VH GRADIENT + UPDATED ICONS */}
//    <div className="fixed bottom-0 w-full max-w-[430px] bg-[#1A1A1A]/95 backdrop-blur-xl border-t border-white/10 flex justify-around items-center py-2.5 px-6 rounded-t-[24px]">
//           <button onClick={() => setCurrent(0)}className="flex flex-col items-center text-[#FF00FF]  hover:text-white/80 transition"><Home size={20}/><span className="text-[9px] mt-1">Home</span></button>
//           <button className="flex flex-col items-center text-white/40  hover:text-white/80 transition"><Mail size={20}/><span className="text-[9px] mt-1">Message</span></button>
//           <button onClick={() => setPage && setPage("create")} className="w-13 h-13 bg-gradient-to-br from-cyan-400 to-fuchsia-500 rounded-full flex items-center justify-center -mt-7 border-4 border-[#121212]"><Plus size={26} className="text-white"/></button>
//           <button onClick={()=>navigate("/wallet")}  className="flex flex-col items-center text-white/40   hover:text-white/80 transition"><Briefcase size={20}/><span className="text-[9px] mt-1">Wallet</span></button>
//           <button onClick={() => setPage && setPage("profile")} className="flex flex-col items-center text-white/40  hover:text-white/80 transition"><User size={20}/><span className="text-[9px] mt-1">Profile</span></button>
//         </div>


//         {/* <div className="absolute bottom-3 left-3 right-3 bg-zinc-800/90 backdrop-blur-xl border border-white/10 rounded-full px-6 py-3 flex justify-between items-center z-20 shadow-2xl">
//           <button onClick={() => setCurrent(0)} className="text-white hover:text-white/80 transition"><Home size={22} /></button>
//           <button className="text-white/40 hover:text-white/80 transition"><Mail size={22} /></button>
//           <button
//             onClick={() => setPage && setPage("create")}
//             className="bg-gradient-to-br from-[#00FFFF] to-[#FF00FF] w-11 h-11 rounded-full flex items-center justify-center text-white"
//           >
//             <Plus size={24} />
//           </button>
//          <button onClick={()=>navigate("/wallet")} className="text-white/40 hover:text-white transition"><Wallet size={22} /></button>
//           <button onClick={() => setPage && setPage("profile")} className="text-white/40 hover:text-white transition"><User size={22} /></button>
//         </div> */}
//       </div>

//       {/* COMMENTS - DB CONNECTED + VH LOGO */}
//       {activeComment!== null && (
//         <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-sm flex items-end animate-in fade-in" onClick={()=>setActiveComment(null)}>
//           <div className="w-full bg-zinc-900 rounded-t-[24px] p-4 max-h-[70%] flex flex-col border-t border-white/10 shadow-2xl" onClick={e=>e.stopPropagation()}>
//             <div className="flex justify-between items-center mb-4">
//               <div className="flex items-center gap-2">
//  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#6A1BFF] to-[#E893FD] flex items-center justify-center font-black text-white text-[10px]">VH</div>
//                 <h3 className="text-white text-[14px] font-bold">{commentsFromDB.length || videos[activeComment]?.commentsList?.length || 0} comments</h3>
//               </div>
//               <button onClick={() => setActiveComment(null)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition"><X size={16} /></button>
//             </div>

//             <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
//               {(commentsFromDB.length > 0? commentsFromDB : videos[activeComment]?.commentsList || []).length > 0? (
//                 (commentsFromDB.length > 0? commentsFromDB : videos[activeComment].commentsList).map((c, idx) => (
//                   <div key={idx} className="flex gap-2 text-[12px] bg-white/5 rounded-xl p-2.5 border border-white/5">
//                     <span className="text-white font-bold">@{typeof c === 'string'? (user||"you") : (c.username || c.user?.username || user || "you")}</span>
//                     <span className="text-white/70 flex-1">{typeof c === 'string'? c : c.text}</span>
//                   </div>
//                 ))
//               ) : (
//                 <p className="text-white/30 text-[12px] text-center py-8">No comments yet. Be first! 🔥<br/><span className="text-[10px]">Comments go save for database</span></p>
//               )}
//             </div>

//             <div className="flex gap-2">
//               <input
//                 value={newComment}
//                 onChange={e=>setNewComment(e.target.value)}
//                 onKeyDown={e=> e.key==="Enter" && handleAddComment()}
//                 placeholder="Add comment... (saves to DB)"
//                 className="flex-1 bg-white/10 rounded-full px-4 py-3 text-white text-[13px] outline-none border border-white/10 focus:border-[#7c3aed] focus:bg-white/15 transition"
//               />
//               <button onClick={handleAddComment} className="bg-gradient-to-r from-[#6A1BFF] to-[#E893FD] px-6 py-3 rounded-full text-white text-[13px] font-bold active:scale-95 transition shadow-lg shadow-purple-500/20">Send</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }



