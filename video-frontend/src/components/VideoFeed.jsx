// import { useState, useEffect, useRef } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import {
//   Heart, MessageCircle, Share2, Rocket, Bookmark,
//   Home, Mail, Briefcase, User, Plus, X, Eye, Music2,
//   Search, Bell, MoreHorizontal, ChevronLeft,
// } from "lucide-react";

// const API = "https://vibehub-cdvr.onrender.com";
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

// const getInitials = (name) => {
//   if (!name) return "??";
//   const clean = String(name).replace("@", "").replace("_", " ").trim();
//   const parts = clean.split(" ").filter(Boolean);
//   if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
//   return clean.slice(0, 2).toUpperCase();
// };

// const getAvatarColor = (name) => {
//   const colors = ["#7FB3B0", "#E5484D", "#F59E0B", "#8B5CF6", "#10B981", "#EC4899", "#3B82F6"];
//   let sum = 0;
//   for (let c of (name || "?")) sum += c.charCodeAt(0);
//   return colors[sum % colors.length];
// };

// const normalizeAvatar = (url) => {
//   if (!url) return "";
//   if (url.startsWith("http") || url.startsWith("blob:") || url.startsWith("data:")) return url;
//   return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
// };

// // DP FIX: Backend first, then per-user local, then video obj
// const getAvatarUrl = (username, obj, loggedUser, myAvatar, avatarsByUser) => {
//   if (username && loggedUser && String(username).toLowerCase() === String(loggedUser).toLowerCase()) {
//     if (myAvatar) return myAvatar;
//     const local = localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_avatar") || "";
//     if (local && (local.startsWith("data:") || local.startsWith("http"))) return local;
//   }
//   if (avatarsByUser && avatarsByUser[String(username || "").toLowerCase()]) return avatarsByUser[String(username).toLowerCase()];
//   if (avatarsByUser && avatarsByUser[username]) return avatarsByUser[username];
//   const url = obj?.avatar_url || obj?.profile_pic || obj?.avatar || obj?.owner?.avatar_url || obj?.owner?.profile_pic;
//   if (!url) return "";
//   return normalizeAvatar(url);
// };

// const Avatar = ({ username, size = 36, fontSize = 13, avatarUrl, userObj, loggedUser, myAvatar, avatarsByUser }) => {
//   const initials = getInitials(username);
//   const url = avatarUrl || getAvatarUrl(username, userObj, loggedUser, myAvatar, avatarsByUser);
//   return (
//     <div style={{
//       width: size, height: size, borderRadius: "50%", flexShrink: 0,
//       background: getAvatarColor(username), display: "flex",
//       alignItems: "center", justifyContent: "center",
//       fontWeight: 800, fontSize, color: "#fff", overflow: "hidden",
//     }}>
//       {url ? <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
//     </div>
//   );
// };

// export default function VideoFeed({ user, setPage, token, videos: propVideos, setVideos: setPropVideos, onOpenProfile }) {
//   const navigate = useNavigate();
//   const loggedUser = user || localStorage.getItem("username") || "you";
//   const [myAvatar, setMyAvatar] = useState(() => {
//     const v = localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_avatar") || "";
//     if (v.startsWith("blob:")) return "";
//     return v;
//   });
//   // const [avatarsByUser, setAvatarsByUser] = useState({});
// const [avatarsByUser, setAvatarsByUser] = useState({});
// const [notifications, setNotifications] = useState([]);
// const [showNotifications, setShowNotifications] = useState(false);
// const [notifLoading, setNotifLoading] = useState(false);
// const unreadCount = notifications.filter(n => !n.is_read && !n.read).length;

// const fetchNotifications = async () => {
//   const t = token || localStorage.getItem("token");
//   if (!t) return;
//   setNotifLoading(true);
//   try {
//     let data = null;
//     for (const url of [`${API}/notifications`, `${API}/notifications/me`]) {
//       try { const r = await axios.get(url, { headers: { Authorization: `Bearer ${t}` } }); if (Array.isArray(r.data)) { data = r.data; break; } } catch {}
//     }
//     setNotifications(data || []);
//   } catch { setNotifications([]); }
//   finally { setNotifLoading(false); }
// };
// const openBell = async () => { if (!showNotifications) await fetchNotifications(); setShowNotifications(!showNotifications); };
//   // --- DP STAY: Fetch my DP from backend on login ---
//   useEffect(() => {
//     const fetchMyDP = async () => {
//       const t = token || localStorage.getItem("token");
//       if (!t || !loggedUser) return;
//       try {
//         const res = await axios.get(`${API}/users/me`, { headers: { Authorization: `Bearer ${t}` } });
//         const av = res.data?.avatar_url || res.data?.profile_pic;
//         if (av) {
//           const full = normalizeAvatar(av);
//           setMyAvatar(full);
//           localStorage.setItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`, full);
//           localStorage.setItem("vibehub_avatar", full);
//         }
//       } catch {}
//     };
//     fetchMyDP();
//   }, [loggedUser, token]);

//   useEffect(() => {
//     const sync = () => {
//       const v = localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`) || localStorage.getItem("vibehub_avatar") || "";
//       if (v && !v.startsWith("blob:")) setMyAvatar(v);
//     };
//     window.addEventListener("storage", sync);
//     const iv = setInterval(sync, 1500);
//     return () => { window.removeEventListener("storage", sync); clearInterval(iv); };
//   }, [loggedUser]);

//   const [localVideos, setLocalVideos] = useState([
//     { id: 1, username: "alexander", caption: "Skate run tonight", likes: 1200, comments: 1, shares: 23, saves: 13, video_url: "/test.mp4", commentsList: ["Fire 🔥"], like_count: 1200, view_count: 500, sound_name: "Original sound", title: "Prototyping the new dashboard flow.", owner: { username: "kaleel_dev" }, image_url: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80" }
//   ]);

// const videos = propVideos && propVideos.length ? propVideos : localVideos;
//   const [current, setCurrent] = useState(0);
//   const [liked, setLiked] = useState({});
//   const [saved, setSaved] = useState(() => {
//     try {
//       const key = `vibehub_saved_${String(loggedUser).toLowerCase()}`;
//       return JSON.parse(localStorage.getItem(key) || localStorage.getItem("vibehub_saved") || "{}");
//     } catch { return {}; }
//   });
//   const [activeComment, setActiveComment] = useState(null);
//   const [newComment, setNewComment] = useState("");
//   const [commentsFromDB, setCommentsFromDB] = useState([]);
//   const [selectedVideo, setSelectedVideo] = useState(null);
//   const [showSearch, setShowSearch] = useState(false);
//   const [searchText, setSearchText] = useState("");

//   const [stories, setStories] = useState([]);
//   const [storyViewer, setStoryViewer] = useState(null);
//   const [storyIndex, setStoryIndex] = useState(0);
//   const [storyCaption, setStoryCaption] = useState("");
//   const [uploadingStory, setUploadingStory] = useState(false);
//   const storyFileRef = useRef(null);

//   // --- Fetch DP for other people in feed ---
//   useEffect(() => {
//     const fetchOthers = async () => {
//       const usernames = [...new Set(videos.map(v => v.owner_username || v.owner?.username || v.username).filter(Boolean))];
//       const t = token || localStorage.getItem("token");
//       for (let uname of usernames) {
//         const low = String(uname).toLowerCase();
//         if (low === String(loggedUser).toLowerCase()) continue;
//         if (avatarsByUser[low]) continue;
//         try {
//           const res = await axios.get(`${API}/users/${uname}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
//           const av = res.data?.avatar_url || res.data?.profile_pic;
//           if (av) setAvatarsByUser(prev => ({ ...prev, [low]: normalizeAvatar(av), [uname]: normalizeAvatar(av) }));
//         } catch {}
//       }
//     };
//     if (videos.length) fetchOthers();
//     // eslint-disable-next-line
//   }, [videos.length]);

//   const filteredVideos = searchText.trim()
//     ? videos.filter(v => {
//         const q = searchText.toLowerCase();
//         const uname = (v.owner_username || v.owner?.username || v.username || "").toLowerCase();
//         const title = (v.title || v.caption || "").toLowerCase();
//         return uname.includes(q) || title.includes(q);
//       })
//     : videos;

//   const videoRefs = useRef({});
//   const trackedViews = useRef(new Set());
//   const viewTimers = useRef({});

//   const handleView = (videoId) => {
//     if (!videoId) return;
//     if (trackedViews.current.has(videoId)) return;
//     if (viewTimers.current[videoId]) clearTimeout(viewTimers.current[videoId]);
//     viewTimers.current[videoId] = setTimeout(async () => {
//       try {
//         const t = token || localStorage.getItem("token");
//         if (!t) return;
//         await axios.post(`${API}/videos/${videoId}/view`, {}, { headers: { Authorization: `Bearer ${t}` } });
//         trackedViews.current.add(videoId);
//         setVideos(prev => prev.map(v => v.id === videoId ? { ...v, view_count: (v.view_count || 0) + 1 } : v));
//       } catch (e) { console.log("view failed", e.response?.data || e.message); }
//     }, 3000);
//   };

//   const pauseAllExcept = (keepIdx) => {
//     Object.keys(videoRefs.current).forEach((k) => {
//       const el = videoRefs.current[k];
//       if (el && Number(k) !== keepIdx) { try { el.pause(); } catch {} }
//     });
//   };

//   useEffect(() => {
//     if (selectedVideo === null) {
//       Object.values(videoRefs.current).forEach((el) => { try { el.pause(); } catch {} });
//       return;
//     }
//     const t = setTimeout(() => {
//       const observer = new IntersectionObserver((entries) => {
//         entries.forEach((entry) => {
//           const idx = Number(entry.target.dataset.idx);
//           if (entry.isIntersecting) {
//             setCurrent(idx);
//             pauseAllExcept(idx);
//             try { entry.target.play().catch(() => {}); } catch {}
//             const vid = videos[idx];
//             if (vid?.id) handleView(vid.id);
//           } else { try { entry.target.pause(); } catch {} }
//         });
//       }, { threshold: 0.6 });
//       Object.values(videoRefs.current).forEach((el) => { if (el) observer.observe(el); });
//       videoRefs.current._observer = observer;
//     }, 100);
//     return () => {
//       clearTimeout(t);
//       if (videoRefs.current._observer) { try { videoRefs.current._observer.disconnect(); } catch {} delete videoRefs.current._observer; }
//     };
//     // eslint-disable-next-line
//   }, [selectedVideo, videos.length]);

//   // const getVideoSrc = (v) => {
//   //   if (!v?.video_url) return "";
//   //   if (v.video_url.startsWith("http") || v.video_url.startsWith("blob:") || v.video_url.startsWith("/test")) return v.video_url;
//   //   return `${API}${v.video_url.startsWith("/") ? "" : "/"}${v.video_url}`;
//   // };

//   const getVideoSrc = (v) => {
//   if (!v?.video_url) return "";
//   let url = v.video_url;
//   if (url.includes("127.0.0.1:8000")) url = url.replace("http://127.0.0.1:8000", API);
//   if (url.includes("localhost:8000")) url = url.replace("http://localhost:8000", API);
//   if (url.startsWith("http") || url.startsWith("blob:") || url.startsWith("/test")) return url;
//   return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
// };

//   const getStoryMedia = (s) => {
//     if (!s?.media_url) return "";
//     if (s.media_url.startsWith("http") || s.media_url.startsWith("blob:") || s.media_url.startsWith("data:")) return s.media_url;
//     return `${API}${s.media_url.startsWith("/") ? "" : "/"}${s.media_url}`;
//   };

//   useEffect(() => {
//     const fetchVideos = async () => {
//       try {
//         const res = await axios.get(`${API}/videos/feed`);
//         if (res.data && res.data.length > 0) {
//           const withComments = res.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, view_count: v.view_count || 0, saves: v.save_count ?? v.saves ?? 0, is_saved: v.is_saved || saved[v.id] || false }));
//           setVideos(withComments);
//         } else {
//           const res2 = await axios.get(`${API}/videos`);
//           if (res2.data && res2.data.length > 0) {
//             const withComments = res2.data.map(v => ({ ...v, commentsList: v.commentsList || [], likes: v.like_count || v.likes || 0, saves: v.save_count ?? v.saves ?? 0 }));
//             setVideos(withComments);
//           }
//         }
//       } catch (e) { console.log("Using demo videos", e.message); }
//     };
//     fetchVideos();
//     // eslint-disable-next-line
//   }, []);

//   const fetchStories = async () => {
//     try {
//       const t = token || localStorage.getItem("token");
//       if (!t) return;
//       const res = await axios.get(`${API}/stories/feed`, { headers: { Authorization: `Bearer ${t}` } });
//       setStories(res.data || []);
//     } catch (e) { console.log("stories feed failed", e.response?.data || e.message); setStories([]); }
//   };

//   useEffect(() => { fetchStories(); // eslint-disable-next-line
//   }, []);

//   useEffect(() => {
//     if (!storyViewer) return;
//     const cur = storyViewer.stories[storyIndex];
//     if (!cur) return;
//     if (cur.media_type === "video") return;
//     const timer = setTimeout(() => {
//       if (storyIndex < storyViewer.stories.length - 1) setStoryIndex(storyIndex + 1);
//       else setStoryViewer(null);
//     }, 5000);
//     return () => clearTimeout(timer);
//   }, [storyViewer, storyIndex]);

//   const handleAddStory = async (e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     const t = token || localStorage.getItem("token");
//     if (!t) return alert("Login first to post status");
//     setUploadingStory(true);
//     try {
//       const form = new FormData();
//       form.append("file", file);
//       form.append("caption", storyCaption || "");
//       await axios.post(`${API}/stories/upload`, form, { headers: { Authorization: `Bearer ${t}`, "Content-Type": "multipart/form-data" } });
//       setStoryCaption("");
//       if (storyFileRef.current) storyFileRef.current.value = "";
//       await fetchStories();
//       alert("Status posted!");
//     } catch (err) { console.log("story upload failed", err.response?.data || err.message); alert(err.response?.data?.detail || "Failed to post status."); }
//     finally { setUploadingStory(false); }
//   };

//   const openStory = (group) => {
//     setStoryIndex(0);
//     setStoryViewer(group);
//     try {
//       const t = token || localStorage.getItem("token");
//       const firstId = group.stories?.[0]?.id;
//       if (t && firstId) axios.get(`${API}/stories/${firstId}`, { headers: { Authorization: `Bearer ${t}` } }).catch(() => {});
//     } catch {}
//   };

//   const deleteCurrentStory = async () => {
//     if (!storyViewer) return;
//     const cur = storyViewer.stories[storyIndex];
//     if (!cur?.id) return;
//     if (!window.confirm("Delete this status?")) return;
//     try {
//       const t = token || localStorage.getItem("token");
//       await axios.delete(`${API}/stories/${cur.id}`, { headers: { Authorization: `Bearer ${t}` } });
//       await fetchStories();
//       setStoryViewer(null);
//     } catch (e) { alert(e.response?.data?.detail || "Cannot delete"); }
//   };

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
//     catch (e) { try { await axios.post(`${API}/videos/${id}/likes`, {}, { headers: { Authorization: `Bearer ${t}` } }); } catch {} }
//   };

//   const handleSave = async (id) => {
//     const t = token || localStorage.getItem("token");
//     const isSaved = saved[id];
//     const next = { ...saved, [id]: !isSaved };
//     if (isSaved) delete next[id];
//     setSaved(next);
//     localStorage.setItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`, JSON.stringify(next));
//     localStorage.setItem("vibehub_saved", JSON.stringify(next));
//     setVideos(prev => prev.map(v => v.id === id ? { ...v, saves: Math.max(0, (v.saves || v.save_count || 0) + (isSaved ? -1 : 1)), save_count: Math.max(0, (v.save_count ?? v.saves ?? 0) + (isSaved ? -1 : 1)), is_saved: !isSaved } : v));
//     if (!t) return;
//     try {
//       if (!isSaved) await axios.post(`${API}/videos/${id}/save`, {}, { headers: { Authorization: `Bearer ${t}` } });
//       else { try { await axios.delete(`${API}/videos/${id}/save`, { headers: { Authorization: `Bearer ${t}` } }); } catch { await axios.post(`${API}/videos/${id}/unsave`, {}, { headers: { Authorization: `Bearer ${t}` } }); } }
//     } catch (e) { console.log("save backend not yet, using local", e.response?.data || e.message); }
//   };

//   const isSaved = (v) => {
//     if (!v) return false;
//     if (saved[v.id] !== undefined) return !!saved[v.id];
//     return !!(v.is_saved || v.isSaved);
//   };

//   const handleAddComment = async () => {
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
//     if (navigator.share) { navigator.share({ title: "VibeHub", text: videos[shareIdx]?.title || "Check this on VibeHub", url: window.location.href }); }
//     else { navigator.clipboard.writeText(window.location.href); alert("Link copied!"); }
//   };

//   const openUserProfile = (uname) => {
//     if (!uname) return;
//     if (onOpenProfile) onOpenProfile(uname);
//     else if (setPage) setPage("profile");
//   };
// const vid = videos[current] || videos[0] || localVideos[0];
//   if (!vid) return null;
//   const commentsList = commentsFromDB.length > 0 ? commentsFromDB : (videos[activeComment]?.commentsList || []);
//   const commentCount = commentsList.length || vid.comments || 0;

//   const myStoryGroup = stories.find(s => s.username === user);
//   const otherStories = stories.filter(s => s.username !== user);

//   const renderComments = () => {
//     if (activeComment === null) return null;
//     return (
//       <div style={{ position: "fixed", inset: 0, zIndex: 80, display: "flex", alignItems: "flex-end", background: "rgba(0,0,0,0.65)" }} onClick={() => setActiveComment(null)}>
//         <div style={{ width: "100%", maxWidth: 430, margin: "0 auto", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 24, maxHeight: "70%", display: "flex", flexDirection: "column", background: T.card, borderTop: `1px solid ${T.border}` }} onClick={e => e.stopPropagation()}>
//           <div style={{ width: 40, height: 4, background: "rgba(255,255,255,0.25)", borderRadius: 999, margin: "0 auto 12px" }} />
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
//             <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
//               <div style={{ width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 10, color: "#fff", background: T.bg, border: `1px solid ${T.border}` }}>VH</div>
//               <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>{commentCount} comments</h3>
//             </div>
//             <button onClick={() => setActiveComment(null)} style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.08)", color: T.muted, border: "none", cursor: "pointer" }}><X size={16} /></button>
//           </div>
//           <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
//             {commentsList.length > 0 ? commentsList.map((c, idx) => {
//               const cUname = typeof c === 'string' ? (user || "you") : (c.username || c.user?.username || user || "you");
//               return (
//               <div key={idx} style={{ display: "flex", gap: 8, fontSize: 12, borderRadius: 12, padding: 10, background: "rgba(255,255,255,0.05)", border: `1px solid ${T.border}` }}>
//                 <div onClick={() => openUserProfile(cUname)} style={{ cursor: "pointer" }}>
//                   <Avatar username={cUname} size={28} fontSize={10} userObj={typeof c === 'object' ? c : null} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser} />
//                 </div>
//                 <div style={{ flex: 1 }}>
//                   <span onClick={() => openUserProfile(cUname)} style={{ fontWeight: 700, cursor: "pointer" }}>@{cUname}</span>
//                   <span style={{ display: "block", color: "rgba(255,255,255,0.75)", marginTop: 2 }}>{typeof c === 'string' ? c : c.text}</span>
//                 </div>
//               </div>
//               );
//             }) : <p style={{ fontSize: 12, textAlign: "center", padding: "32px 0", color: T.muted }}>No comments yet. Be first!</p>}
//           </div>
//           <div style={{ display: "flex", gap: 8 }}>
//             <input value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddComment()} placeholder="Add comment..." style={{ flex: 1, borderRadius: 999, padding: "12px 16px", fontSize: 13, outline: "none", background: "rgba(255,255,255,0.08)", border: `1px solid ${T.border}`, color: T.text }} />
//             <button onClick={handleAddComment} style={{ padding: "12px 24px", borderRadius: 999, fontSize: 13, fontWeight: 700, background: T.text, color: "#121212", border: "none", cursor: "pointer" }}>Send</button>
//           </div>
//         </div>
//       </div>
//     );
//   };

//   const renderStoryViewer = () => {
//     if (!storyViewer) return null;
//     const cur = storyViewer.stories[storyIndex];
//     if (!cur) return null;
//     const isMine = storyViewer.username === user;
//     return (
//       <div style={{ position: "fixed", inset: 0, zIndex: 100, background: "#000", display: "flex", flexDirection: "column" }}>
//         <div style={{ display: "flex", gap: 4, padding: "12px 12px 0" }}>
//           {storyViewer.stories.map((_, i) => (
//             <div key={i} style={{ flex: 1, height: 3, background: i < storyIndex ? "#fff" : i === storyIndex ? T.accent : "rgba(255,255,255,0.3)", borderRadius: 999 }} />
//           ))}
//         </div>
//         <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 14 }}>
//           <div onClick={() => { setStoryViewer(null); openUserProfile(storyViewer.username); }} style={{ cursor: "pointer" }}>
//             <Avatar username={storyViewer.username} size={36} userObj={storyViewer} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser} />
//           </div>
//           <div style={{ flex: 1 }} onClick={() => { setStoryViewer(null); openUserProfile(storyViewer.username); }}>
//             <p style={{ color: "#fff", fontWeight: 700, fontSize: 14, margin: 0, cursor: "pointer" }}>@{storyViewer.username}</p>
//             <p style={{ color: T.muted, fontSize: 11, margin: 0 }}>{storyIndex + 1} / {storyViewer.stories.length}</p>
//           </div>
//           {isMine && <button onClick={deleteCurrentStory} style={{ background: "rgba(229,72,77,0.2)", border: "none", color: "#ff8080", padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Delete</button>}
//           <button onClick={() => setStoryViewer(null)} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 16 }}>✕</button>
//         </div>
//         <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }} onClick={(e) => {
//           const rect = e.currentTarget.getBoundingClientRect();
//           const x = e.clientX - rect.left;
//           if (x < rect.width * 0.3 && storyIndex > 0) setStoryIndex(storyIndex - 1);
//           else if (x > rect.width * 0.7 && storyIndex < storyViewer.stories.length - 1) setStoryIndex(storyIndex + 1);
//           else if (x > rect.width * 0.7) setStoryViewer(null);
//         }}>
//           {cur.media_type === "video"
//             ? <video key={cur.id} src={getStoryMedia(cur)} autoPlay controls playsInline style={{ width: "100%", height: "100%", objectFit: "contain" }} />
//             : <img key={cur.id} src={getStoryMedia(cur)} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
//           }
//         </div>
//         {cur.caption && <p style={{ color: "#fff", padding: "12px 16px", fontSize: 14 }}>{cur.caption}</p>}
//       </div>
//     );
//   };

//   if (selectedVideo !== null) {
//     return (
//       <div style={{ width: "100%", height: "100dvh", background: "#000", position: "relative", overflow: "hidden", fontFamily: "Inter, system-ui, sans-serif" }}>
//         <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 14px", zIndex: 50, background: "linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)" }}>
//           <div onClick={() => { pauseAllExcept(-1); setSelectedVideo(null); }} style={{ width: 32, height: 32, background: "rgba(0,0,0,0.4)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><ChevronLeft size={20} color="#fff" /></div>
//           <div style={{ width: 36, height: 22, background: "rgba(0,0,0,0.4)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff", letterSpacing: 1 }}>VH</div>
//         </div>
//         <div style={{ height: "100%", overflowY: "auto", scrollSnapType: "y mandatory", scrollbarWidth: "none" }}>
//           {videos.map((v, idx) => {
//             const vUname = v.owner_username || v.owner?.username || v.username || "Unknown";
//             return (
//             <div key={v.id} style={{ width: "100%", height: "100dvh", scrollSnapAlign: "start", position: "relative", background: "#000" }}>
//               <video ref={(el) => { if (el) videoRefs.current[idx] = el; }} data-idx={idx} src={getVideoSrc(v)} autoPlay={idx === selectedVideo} loop playsInline onClick={(e) => { if (e.target.paused) { pauseAllExcept(idx); e.target.play(); } else { e.target.pause(); } }} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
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
//                 <button onClick={() => { setCurrent(idx); handleSave(v.id); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "none", border: "none", cursor: "pointer" }}>
//                   <div style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: isSaved(v) ? "rgba(127,179,176,0.25)" : "rgba(255,255,255,0.08)" }}><Bookmark size={20} style={{ color: isSaved(v) ? T.accent : T.text, fill: isSaved(v) ? T.accent : "none" }} /></div>
//                   <span style={{ fontSize: 10, marginTop: 4, fontWeight: 600, color: isSaved(v) ? T.accent : T.text }}>{v.saves ?? v.save_count ?? 0}</span>
//                 </button>
//               </div>
//               <div style={{ position: "absolute", left: 16, right: 16, bottom: 22, zIndex: 20 }}>
//                 <div onClick={() => openUserProfile(vUname)} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
//                   <Avatar username={vUname} size={32} fontSize={11} userObj={v} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser} />
//                   <p style={{ color: T.text, fontWeight: 700, fontSize: 15, margin: 0 }}>@{vUname}</p>
//                 </div>
//                 <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.25)", borderRadius: 999, overflow: "hidden", marginTop: 10 }}><div style={{ width: "40%", height: "100%", background: T.accent }} /></div>
//                 <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, color: "#fff", fontSize: 11 }}><span>0:12 / 0:30</span></div>
//               </div>
//             </div>
//             );
//           })}
//         </div>
//         {renderComments()}
//         {renderStoryViewer()}
//       </div>
//     );
//   }

//   return (
//     <div style={{ width: "100%", minHeight: "100dvh", background: T.bg, color: T.text, fontFamily: "Inter, system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", paddingBottom: 75 }}>
//       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px 10px", position: "sticky", top: 0, background: T.bg, zIndex: 20 }}>
//         <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px" }}>Vibe<span style={{ color: T.accent }}>Hub</span></span>
//         <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
//           <button onClick={() => setShowSearch(!showSearch)} style={{ background: showSearch ? "rgba(127,179,176,0.2)" : "none", border: "none", cursor: "pointer", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
//             <Search size={21} color={showSearch ? T.accent : T.muted} />
//           </button>
//          <button onClick={openBell} style={{ position: "relative", background: "none", border: "none", cursor: "pointer", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
//   <Bell size={21} color={T.muted} />
//   {unreadCount > 0 && <span style={{ position: "absolute", top: -2, right: -2, minWidth: 16, height: 16, padding: "0 4px", background: "#E5484D", color: "#fff", fontSize: 10, fontWeight: 800, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>{unreadCount}</span>}
// </button>
//         </div>
//       </div>
//       {showSearch && (
//         <div style={{ padding: "0 16px 12px", display: "flex", gap: 8 }}>
//           <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: T.card, border: `1px solid ${T.border}`, borderRadius: 999, padding: "10px 14px" }}>
//             <Search size={16} color={T.muted} />
//             <input autoFocus value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search user or video... e.g kaleel" style={{ flex: 1, background: "none", border: "none", outline: "none", color: T.text, fontSize: 13 }} />
//             {searchText && <button onClick={() => setSearchText("")} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer" }}><X size={15} /></button>}
//           </div>
//           <button onClick={() => { setShowSearch(false); setSearchText(""); }} style={{ background: "none", border: "none", color: T.accent, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
//         </div>
//       )}
//       {searchText.trim() && (
//         <div style={{ padding: "0 16px 10px", fontSize: 12, color: T.muted }}>
//           {filteredVideos.length} result{filteredVideos.length !== 1 ? "s" : ""} for "<b style={{ color: T.text }}>{searchText}</b>"
//         </div>
//       )}

//       <div style={{ display: "flex", gap: 16, padding: "10px 16px 16px", overflowX: "auto", scrollbarWidth: "none" }}>
//         <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
//           <div onClick={() => { if (myStoryGroup) openStory(myStoryGroup); else storyFileRef.current?.click(); }} style={{ width: 60, height: 60, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", fontWeight: 700, fontSize: 18, color: "#fff", cursor: "pointer", border: myStoryGroup ? `2px solid ${T.accent}` : "none", overflow: "hidden", background: getAvatarColor(loggedUser) }}>
//             {myAvatar ? <img src={myAvatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : getInitials(loggedUser)}
//             <span onClick={(e) => { e.stopPropagation(); storyFileRef.current?.click(); }} style={{ position: "absolute", bottom: 2, right: 2, width: 16, height: 16, background: T.accent, color: "#121212", borderRadius: "50%", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, border: `2px solid ${T.bg}`, cursor: "pointer" }}>+</span>
//           </div>
//           <span style={{ fontSize: 12, color: "#E5E5E5", whiteSpace: "nowrap" }}>Your Story</span>
//           <input ref={storyFileRef} type="file" accept="image/*,video/*" onChange={handleAddStory} style={{ display: "none" }} />
//           {uploadingStory && <span style={{ fontSize: 10, color: T.accent }}>Posting...</span>}
//         </div>
//         {otherStories.map((s, i) => (
//           <div key={s.username || i} onClick={() => openStory(s)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0, cursor: "pointer" }}>
//             <div style={{ width: 60, height: 60, borderRadius: "50%", padding: 2, background: T.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
//               <Avatar username={s.username} size={56} fontSize={18} userObj={s} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser} />
//             </div>
//             <span style={{ fontSize: 12, color: "#E5E5E5", whiteSpace: "nowrap" }}>{s.username}</span>
//           </div>
//         ))}
//       </div>

//       {filteredVideos.length === 0 ? (
//         <div style={{ textAlign: "center", padding: "40px 20px", color: T.muted }}>
//           <Search size={28} color={T.muted} />
//           <p style={{ fontSize: 14, marginTop: 10, color: T.text, fontWeight: 700 }}>No results found</p>
//           <p style={{ fontSize: 12 }}>Try another username or title</p>
//         </div>
//       ) : filteredVideos.map((post, idx) => {
//         const pUname = post.owner_username || post.owner?.username || post.username || "Unknown";
//         return (
//         <div key={post.id} style={{ padding: "8px 0 18px", borderBottom: `1px solid ${T.border}` }}>
//           <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px 12px" }}>
//             <div onClick={() => openUserProfile(pUname)} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
//               <Avatar username={pUname} size={36} fontSize={13} userObj={post} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser} />
//               <span style={{ fontWeight: 700, fontSize: 14 }}>@{pUname}</span>
//             </div>
//             <div style={{ display: "flex", alignItems: "center", gap: 8, color: T.muted }}><span style={{ fontSize: 13 }}>• 2h</span><MoreHorizontal size={18} /></div>
//           </div>
//           <div onClick={() => { setCurrent(idx); setSelectedVideo(idx); if (post?.id) handleView(post.id); }} style={{ padding: "0 16px", cursor: "pointer" }}>
//             <div style={{ width: "100%", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: T.card, position: "relative" }}>
//               {post.video_url ? <video src={getVideoSrc(post)} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : post.image_url ? <img src={post.image_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <div style={{ width: "100%", height: "100%", background: T.card }} />}
//               <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 52, height: 52, background: "rgba(0,0,0,0.5)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff" }}>▶</div></div>
//             </div>
//           </div>
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px 8px" }}>
//             <div style={{ display: "flex", gap: 18 }}>
//               <Heart size={24} style={{ color: liked[post.id] ? T.like : T.text, fill: liked[post.id] ? T.like : "none", cursor: "pointer" }} onClick={() => { setCurrent(idx); handleLike(post.id); }} />
//               <MessageCircle size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }} />
//               <Share2 size={24} style={{ color: T.text, cursor: "pointer" }} onClick={() => { setCurrent(idx); handleShare(idx); }} />
//             </div>
//             <Bookmark size={24} style={{ color: isSaved(post) ? T.accent : T.text, fill: isSaved(post) ? T.accent : "none", cursor: "pointer" }} onClick={() => handleSave(post.id)} />
//           </div>
//           <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 7 }}>
//             <span style={{ fontWeight: 700, fontSize: 15 }}>{(post.like_count || post.likes || 0).toLocaleString()} likes</span>
//             <span style={{ fontSize: 13, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>View all {post.commentsList?.length || post.comments || 0} comments</span>
//             <span style={{ fontSize: 14, color: T.muted, cursor: "pointer" }} onClick={() => { setCurrent(idx); setActiveComment(idx); }}>Add a comment...</span>
//             {isSaved(post) && <span style={{ fontSize: 12, color: T.accent, fontWeight: 700 }}>✓ Saved - check Profile &gt; Saved</span>}
//           </div>
//         </div>
//         );
//       })}

//         <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 430, margin: "0 auto", background: T.card, borderTop: `1px solid ${T.border}`, display: "flex", justifyContent: "space-around", alignItems: "flex-start", padding: "10px 8px 14px", zIndex: 50, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
//         <button onClick={() => setCurrent(0)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.text, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Home size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Home</span><span style={{ width: 4, height: 4, borderRadius: "50%", background: T.accent }} /></button>
//         <button onClick={() => setPage && setPage("message")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Mail size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Message</span></button>
//         <button onClick={() => setPage && setPage("create")} style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginTop: -28, background: T.accent, border: `2px solid ${T.border}`, cursor: "pointer", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}><Plus size={26} style={{ color: T.text }} /></button>
//         <button onClick={() => setPage("wallet")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><Briefcase size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Wallet</span></button>
//         <button onClick={() => setPage && setPage("profile")} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, color: T.muted, background: "none", border: "none", cursor: "pointer", minWidth: 60 }}><User size={20} /><span style={{ fontSize: 9, marginTop: 1 }}>Profile</span></button>
//       </div>


//         {showNotifications && (
//   <div style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(0,0,0,0.6)" }} onClick={() => setShowNotifications(false)}>
//     <div style={{ width: "100%", maxWidth: 430, margin: "0 auto", background: T.card, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, padding: 16, maxHeight: "70vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
//       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
//         <h3 style={{ margin: 0, fontSize: 16 }}>Notifications</h3>
//         <button onClick={() => setShowNotifications(false)} style={{ background: "none", border: "none", color: "#fff", fontSize: 18, cursor: "pointer" }}>✕</button>
//       </div>
//       {notifLoading && <p style={{ textAlign: "center", color: T.muted }}>Loading...</p>}
//       {!notifLoading && notifications.length === 0 && <p style={{ textAlign: "center", color: T.muted, padding: 20 }}>No notifications yet.<br/>Likes & comments go show here.</p>}
//       {notifications.map((n, i) => (
//         <div key={n.id || i} style={{ padding: "12px 8px", borderBottom: `1px solid ${T.border}`, fontSize: 13 }}>
//           <b>@{n.actor_username || n.username || "vibehub"}</b> {n.message || n.text || `${n.type || "liked"} your post`}
//         </div>
//       ))}
//     </div>
//   </div>
// )}
// {renderComments()}
// {renderStoryViewer()}
// </div>
// );
// }

  
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Heart, MessageCircle, Share2, Rocket, Bookmark, Home, Mail, Briefcase, User, Plus, X, Eye, Search, Bell, MoreHorizontal, ChevronLeft } from "lucide-react";
const API = "https://vibehub-cdvr.onrender.com";
const T = { bg:"#121212", card:"#1C1C1C", border:"#2A2A2A", text:"#FFFFFF", muted:"#A8A8A8", accent:"#7FB3B0", like:"#E5484D", overlay:"rgba(0,0,0,0.55)" };
const getInitials = (n) => { if(!n) return "??"; const c=String(n).replace("@","").replace("_"," ").trim(); const p=c.split(" ").filter(Boolean); return p.length>=2 ? (p[0][0]+p[1][0]).toUpperCase() : c.slice(0,2).toUpperCase(); };
const getAvatarColor = (n) => { const c=["#7FB3B0","#E5484D","#F59E0B","#8B5CF6","#10B981","#EC4899","#3B82F6"]; let s=0; for(let x of (n||"?")) s+=x.charCodeAt(0); return c[s%c.length]; };
const normalizeAvatar = (u) => !u ? "" : (u.startsWith("http")||u.startsWith("blob:")||u.startsWith("data:")) ? u : `${API}${u.startsWith("/")?"":"/"}${u}`;
const getAvatarUrl = (username,obj,loggedUser,myAvatar,avatarsByUser) => {
  if(username && loggedUser && String(username).toLowerCase()===String(loggedUser).toLowerCase()){
    if(myAvatar) return myAvatar;
    const l=localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`)||localStorage.getItem("vibehub_avatar")||"";
    if(l && (l.startsWith("data:")||l.startsWith("http"))) return l;
  }
  if(avatarsByUser?.[String(username||"").toLowerCase()]) return avatarsByUser[String(username).toLowerCase()];
  const url=obj?.avatar_url||obj?.profile_pic||obj?.avatar||obj?.owner?.avatar_url||obj?.owner?.profile_pic;
  return url ? normalizeAvatar(url) : "";
};
const Avatar = ({username,size=36,fontSize=13,userObj,loggedUser,myAvatar,avatarsByUser}) => {
  const url=getAvatarUrl(username,userObj,loggedUser,myAvatar,avatarsByUser);
  return <div style={{width:size,height:size,borderRadius:"50%",flexShrink:0,background:getAvatarColor(username),display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize,color:"#fff",overflow:"hidden"}}>{url?<img src={url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:getInitials(username)}</div>;
};

export default function VideoFeed({user,setPage,token,videos:propVideos,setVideos:setPropVideos,onOpenProfile}){
  const navigate=useNavigate();
  const loggedUser=user||localStorage.getItem("username")||"you";
  const [myAvatar,setMyAvatar]=useState(()=>{const v=localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`)||localStorage.getItem("vibehub_avatar")||"";return v.startsWith("blob:")?"":v;});
  const [avatarsByUser,setAvatarsByUser]=useState({});
  const [notifications,setNotifications]=useState([]);
  const [showNotifications,setShowNotifications]=useState(false);
  const [notifLoading,setNotifLoading]=useState(false);
  const unreadCount=notifications.filter(n=>!n.is_read&&!n.read).length;
  const fetchNotifications=async()=>{const t=token||localStorage.getItem("token");if(!t)return;setNotifLoading(true);try{let d=null;for(const u of [`${API}/notifications`,`${API}/notifications/me`]){try{const r=await axios.get(u,{headers:{Authorization:`Bearer ${t}`}});if(Array.isArray(r.data)){d=r.data;break;}}catch{}}setNotifications(d||[]);}catch{setNotifications([]);}finally{setNotifLoading(false);}};
  const openBell=async()=>{if(!showNotifications)await fetchNotifications();setShowNotifications(!showNotifications);};
  useEffect(()=>{fetchNotifications();},[token]);

  useEffect(()=>{(async()=>{const t=token||localStorage.getItem("token");if(!t)return;try{const r=await axios.get(`${API}/users/me`,{headers:{Authorization:`Bearer ${t}`}});const av=r.data?.avatar_url||r.data?.profile_pic;if(av){const f=normalizeAvatar(av);setMyAvatar(f);localStorage.setItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`,f);localStorage.setItem("vibehub_avatar",f);}}catch{}})();},[loggedUser,token]);
  useEffect(()=>{const s=()=>{const v=localStorage.getItem(`vibehub_avatar_${String(loggedUser).toLowerCase()}`)||localStorage.getItem("vibehub_avatar")||"";if(v&&!v.startsWith("blob:"))setMyAvatar(v);};window.addEventListener("storage",s);const iv=setInterval(s,1500);return()=>{window.removeEventListener("storage",s);clearInterval(iv);};},[loggedUser]);

  const [localVideos,setLocalVideos]=useState([{id:1,username:"alexander",likes:1200,comments:1,shares:23,saves:13,video_url:"/test.mp4",commentsList:["Fire"],like_count:1200,view_count:500,title:"Demo",owner:{username:"kaleel_dev"},image_url:"https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80"}]);
  const videos=propVideos&&propVideos.length?propVideos:localVideos;
  const setVideos=setPropVideos||setLocalVideos;
  const [current,setCurrent]=useState(0);
  const [liked,setLiked]=useState({});
  const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`)||localStorage.getItem("vibehub_saved")||"{}");}catch{return{};}});
  const [activeComment,setActiveComment]=useState(null);
  const [newComment,setNewComment]=useState("");
  const [commentsFromDB,setCommentsFromDB]=useState([]);
  const [selectedVideo,setSelectedVideo]=useState(null);
  const [showSearch,setShowSearch]=useState(false);
  const [searchText,setSearchText]=useState("");
  const [stories,setStories]=useState([]);
  const [storyViewer,setStoryViewer]=useState(null);
  const [storyIndex,setStoryIndex]=useState(0);
  const [storyCaption,setStoryCaption]=useState("");
  const [uploadingStory,setUploadingStory]=useState(false);
  const storyFileRef=useRef(null);
  const videoRefs=useRef({}); const feedRefs=useRef({}); const trackedViews=useRef(new Set()); const viewTimers=useRef({});

  useEffect(()=>{(async()=>{const usernames=[...new Set(videos.map(v=>v.owner_username||v.owner?.username||v.username).filter(Boolean))];const t=token||localStorage.getItem("token");for(let uname of usernames){const low=String(uname).toLowerCase();if(low===String(loggedUser).toLowerCase()||avatarsByUser[low])continue;try{const r=await axios.get(`${API}/users/${uname}`,{headers:t?{Authorization:`Bearer ${t}`}:{}});const av=r.data?.avatar_url||r.data?.profile_pic;if(av)setAvatarsByUser(p=>({...p,[low]:normalizeAvatar(av)}));}catch{}}})();},[videos.length]);

  const filteredVideos=searchText.trim()?videos.filter(v=>{const q=searchText.toLowerCase();return (v.owner_username||v.owner?.username||v.username||"").toLowerCase().includes(q)||(v.title||v.caption||"").toLowerCase().includes(q);}):videos;
  const getVideoSrc=(v)=>{if(!v?.video_url)return"";let u=v.video_url.replace("http://127.0.0.1:8000",API).replace("http://localhost:8000",API);return (u.startsWith("http")||u.startsWith("blob:")||u.startsWith("/test"))?u:`${API}${u.startsWith("/")?"":"/"}${u}`;};
  // const getStoryMedia=(s)=>!s?.media_url?"":(s.media_url.startsWith("http")||s.media_url.startsWith("blob:")||s.media_url.startsWith("data:"))?s.media_url:`${API}${s.media_url.startsWith("/")?"":"/"}${s.media_url}`;

    const getStoryMedia = (s) => {
    if (!s?.media_url) return "";
    let url = s.media_url.replace("http://127.0.0.1:8000", API).replace("http://localhost:8000", API);
    if (url.startsWith("http") || url.startsWith("blob:") || url.startsWith("data:")) return url;
    return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
  };


  const isStoryVideo = (c) => c?.media_type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(c?.media_url || "");
  const handleView=(id)=>{if(!id||trackedViews.current.has(id))return;clearTimeout(viewTimers.current[id]);viewTimers.current[id]=setTimeout(async()=>{try{const t=token||localStorage.getItem("token");if(!t)return;await axios.post(`${API}/videos/${id}/view`,{},{headers:{Authorization:`Bearer ${t}`}});trackedViews.current.add(id);setVideos(p=>p.map(v=>String(v.id)===String(id)?{...v,view_count:(v.view_count||0)+1}:v));}catch{}},3000);};
  const pauseAllExcept=(k)=>Object.entries(videoRefs.current).forEach(([i,el])=>{if(el&&Number(i)!==k)try{el.pause();}catch{}});

  useEffect(()=>{
    if(selectedVideo!==null){Object.values(feedRefs.current).forEach(el=>{try{el.pause();}catch{}});return;}
    const ob=new IntersectionObserver(es=>{es.forEach(e=>{const el=e.target;if(e.isIntersecting&&e.intersectionRatio>=0.5){Object.entries(feedRefs.current).forEach(([k,x])=>{if(x&&k!==el.dataset.vid)try{x.pause();}catch{}});el.muted=true;el.play().catch(()=>{});handleView(el.dataset.vid);}else try{el.pause();}catch{}});},{threshold:[0.5]});
    const t=setTimeout(()=>Object.values(feedRefs.current).forEach(el=>el&&ob.observe(el)),200);
    return()=>{clearTimeout(t);ob.disconnect();};
  },[filteredVideos.length,selectedVideo]);

  useEffect(()=>{
    if(selectedVideo===null){Object.values(videoRefs.current).forEach(el=>{try{el.pause();}catch{}});return;}
    const t=setTimeout(()=>{const ob=new IntersectionObserver(es=>{es.forEach(e=>{const i=Number(e.target.dataset.idx);if(e.isIntersecting){setCurrent(i);pauseAllExcept(i);e.target.play().catch(()=>{});if(videos[i]?.id)handleView(videos[i].id);}else try{e.target.pause();}catch{}});},{threshold:0.6});Object.values(videoRefs.current).forEach(el=>el&&ob.observe(el));videoRefs.current._ob=ob;},100);
    return()=>{clearTimeout(t);videoRefs.current._ob?.disconnect();};
  },[selectedVideo,videos.length]);

  useEffect(()=>{(async()=>{try{const r=await axios.get(`${API}/videos/feed`);const d=r.data?.length?r.data:(await axios.get(`${API}/videos`)).data;if(d?.length){setVideos(d.map(v=>({...v,commentsList:v.commentsList||[],likes:v.like_count||v.likes||0,view_count:v.view_count||0,saves:v.save_count??v.saves??0,is_saved:v.is_saved||saved[v.id]||false})));const lk={};d.forEach(v=>{if(v.is_liked||v.liked)lk[v.id]=true;});setLiked(lk);}}catch{}})();},[]);
  const fetchStories=async()=>{try{const t=token||localStorage.getItem("token");if(!t)return;const r=await axios.get(`${API}/stories/feed`,{headers:{Authorization:`Bearer ${t}`}});setStories(r.data||[]);}catch{setStories([]);}};
  useEffect(()=>{fetchStories();},[]);
  useEffect(()=>{if(!storyViewer)return;const c=storyViewer.stories[storyIndex];if(!c||c.media_type==="video")return;const t=setTimeout(()=>storyIndex<storyViewer.stories.length-1?setStoryIndex(storyIndex+1):setStoryViewer(null),5000);return()=>clearTimeout(t);},[storyViewer,storyIndex]);
  useEffect(()=>{if(activeComment===null)return;const v=videos[activeComment];if(!v)return;axios.get(`${API}/videos/${v.id}/comments`).then(r=>setCommentsFromDB(r.data||[])).catch(()=>setCommentsFromDB(v.commentsList||[]));},[activeComment]);

  const handleAddStory=async(e)=>{const f=e.target.files?.[0];if(!f)return;const t=token||localStorage.getItem("token");if(!t)return alert("Login first to post status");setUploadingStory(true);try{const fd=new FormData();fd.append("file",f);fd.append("caption",storyCaption||"");await axios.post(`${API}/stories/upload`,fd,{headers:{Authorization:`Bearer ${t}`,"Content-Type":"multipart/form-data"}});setStoryCaption("");await fetchStories();alert("Status posted!");}catch(err){alert(err.response?.data?.detail||"Failed to post status.");}finally{setUploadingStory(false);}};
  const openStory=(g)=>{setStoryIndex(0);setStoryViewer(g);};
  const deleteCurrentStory=async()=>{const c=storyViewer?.stories[storyIndex];if(!c?.id||!window.confirm("Delete this status?"))return;try{const t=token||localStorage.getItem("token");await axios.delete(`${API}/stories/${c.id}`,{headers:{Authorization:`Bearer ${t}`}});await fetchStories();setStoryViewer(null);}catch(e){alert(e.response?.data?.detail||"Cannot delete");}};
  const handleLike=async(id)=>{const t=token||localStorage.getItem("token");if(!t)return alert("Login first to like");const was=!!liked[id];setLiked(p=>({...p,[id]:!was}));setVideos(p=>p.map(v=>v.id===id?{...v,likes:Math.max(0,(v.likes||v.like_count||0)+(was?-1:1)),like_count:Math.max(0,(v.like_count||v.likes||0)+(was?-1:1))}:v));try{await axios.post(`${API}/videos/${id}/like`,{},{headers:{Authorization:`Bearer ${t}`}});}catch{try{await axios.post(`${API}/videos/${id}/likes`,{},{headers:{Authorization:`Bearer ${t}`}});}catch{}}};
  const isSaved=(v)=>saved[v.id]!==undefined?!!saved[v.id]:!!(v.is_saved||v.isSaved);
  const handleSave=async(id)=>{const t=token||localStorage.getItem("token");const was=!!saved[id];const next={...saved};was?delete next[id]:next[id]=true;setSaved(next);localStorage.setItem(`vibehub_saved_${String(loggedUser).toLowerCase()}`,JSON.stringify(next));localStorage.setItem("vibehub_saved",JSON.stringify(next));setVideos(p=>p.map(v=>v.id===id?{...v,saves:Math.max(0,(v.saves||0)+(was?-1:1)),save_count:Math.max(0,(v.save_count??v.saves??0)+(was?-1:1)),is_saved:!was}:v));if(t)try{was?await axios.delete(`${API}/videos/${id}/save`,{headers:{Authorization:`Bearer ${t}`}}):await axios.post(`${API}/videos/${id}/save`,{},{headers:{Authorization:`Bearer ${t}`}});}catch{}};
  const handleAddComment=async()=>{if(!newComment.trim()||activeComment===null)return;const t=token||localStorage.getItem("token");const v=videos[activeComment];const txt=newComment;setNewComment("");setCommentsFromDB(p=>[...p,{text:txt,username:loggedUser}]);try{await axios.post(`${API}/videos/${v.id}/comment`,{text:txt},{headers:t?{Authorization:`Bearer ${t}`}:{}});}catch{try{await axios.post(`${API}/videos/${v.id}/comments`,{text:txt},{headers:t?{Authorization:`Bearer ${t}`}:{}});}catch{}}};
  const handleShare=(idx)=>{navigator.share?navigator.share({title:"VibeHub",text:videos[idx]?.title||"Check this on VibeHub",url:window.location.href}):(navigator.clipboard.writeText(window.location.href),alert("Link copied!"));};
  const openUserProfile=(u)=>{if(!u)return;onOpenProfile?onOpenProfile(u):setPage&&setPage("profile");};
  const openReels=(post)=>{const i=videos.findIndex(v=>String(v.id)===String(post.id));setCurrent(i>=0?i:0);setSelectedVideo(i>=0?i:0);handleView(post.id);};

  const vid=videos[current]||videos[0]; if(!vid) return null;
  const commentsList=commentsFromDB.length?commentsFromDB:(videos[activeComment]?.commentsList||[]);
  const myStoryGroup=stories.find(s=>s.username===user||s.username===loggedUser);
  const otherStories=stories.filter(s=>s.username!==user&&s.username!==loggedUser);

  const renderComments=()=>activeComment===null?null:(
    <div style={{position:"fixed",inset:0,zIndex:110,display:"flex",alignItems:"flex-end",background:"rgba(0,0,0,0.65)"}} onClick={()=>setActiveComment(null)}>
      <div style={{width:"100%",maxWidth:430,margin:"0 auto",borderTopLeftRadius:24,borderTopRightRadius:24,padding:16,maxHeight:"70%",display:"flex",flexDirection:"column",background:T.card}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><b>{commentsList.length} comments</b><button onClick={()=>setActiveComment(null)} style={{background:"none",border:"none",color:"#fff",cursor:"pointer"}}><X size={18}/></button></div>
        <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:10,marginBottom:12}}>{commentsList.length?commentsList.map((c,i)=>{const u=typeof c==="string"?loggedUser:(c.username||c.user?.username||loggedUser);return <div key={i} style={{display:"flex",gap:8,fontSize:12,background:"rgba(255,255,255,0.05)",padding:10,borderRadius:12}}><Avatar username={u} size={28} fontSize={10} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser}/><div><b>@{u}</b><div style={{color:T.muted}}>{typeof c==="string"?c:c.text}</div></div></div>}):<p style={{textAlign:"center",color:T.muted}}>No comments yet. Be first!</p>}</div>
        <div style={{display:"flex",gap:8}}><input value={newComment} onChange={e=>setNewComment(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleAddComment()} placeholder="Add comment..." style={{flex:1,borderRadius:999,padding:"12px 16px",background:"rgba(255,255,255,0.08)",border:`1px solid ${T.border}`,color:"#fff",outline:"none"}}/><button onClick={handleAddComment} style={{padding:"12px 20px",borderRadius:999,fontWeight:700,border:"none",cursor:"pointer"}}>Send</button></div>
      </div>
    </div>
  );
  const renderStoryViewer=()=>{if(!storyViewer)return null;const c=storyViewer.stories[storyIndex];if(!c)return null;const isMine=storyViewer.username===user||storyViewer.username===loggedUser;return(
    <div style={{position:"fixed",inset:0,zIndex:120,background:"#000",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",gap:4,padding:"12px 12px 0"}}>{storyViewer.stories.map((_,i)=><div key={i} style={{flex:1,height:3,background:i<storyIndex?"#fff":i===storyIndex?T.accent:"rgba(255,255,255,0.3)",borderRadius:999}}/>)}</div>
      <div style={{display:"flex",alignItems:"center",gap:10,padding:14}}><Avatar username={storyViewer.username} size={36} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser}/><b style={{flex:1,color:"#fff"}}>@{storyViewer.username}</b>{isMine&&<button onClick={deleteCurrentStory} style={{background:"rgba(229,72,77,0.2)",border:"none",color:"#ff8080",padding:"6px 12px",borderRadius:999,cursor:"pointer"}}>Delete</button>}<button onClick={()=>setStoryViewer(null)} style={{background:"none",border:"none",color:"#fff",fontSize:18,cursor:"pointer"}}>✕</button></div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();e.clientX-r.left>r.width*0.7?(storyIndex<storyViewer.stories.length-1?setStoryIndex(storyIndex+1):setStoryViewer(null)):storyIndex>0&&setStoryIndex(storyIndex-1);}}>{c.media_type==="video"?<video src={getStoryMedia(c)} autoPlay muted loop controls playsInline style={{width:"100%",height:"100%",objectFit:"contain"}}/>:<img src={getStoryMedia(c)} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}}/>}</div>
      {c.caption&&<p style={{color:"#fff",padding:"12px 16px"}}>{c.caption}</p>}
    </div>);};

  if(selectedVideo!==null) return (
    <div style={{position:"fixed",inset:0,width:"100%",maxWidth:430,margin:"0 auto",height:"100dvh",background:"#000",overflow:"hidden",zIndex:95,fontFamily:"Inter,system-ui,sans-serif"}}>
      <div style={{position:"absolute",top:0,left:0,right:0,display:"flex",justifyContent:"space-between",padding:14,zIndex:50}}><div onClick={()=>{pauseAllExcept(-1);setSelectedVideo(null);}} style={{width:32,height:32,background:"rgba(0,0,0,0.4)",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><ChevronLeft size={20} color="#fff"/></div><b style={{color:"#fff"}}>VH</b></div>
      <div style={{height:"100%",overflowY:"auto",scrollSnapType:"y mandatory",scrollbarWidth:"none"}}>
        {videos.map((v,idx)=>{const u=v.owner_username||v.owner?.username||v.username||"Unknown";return(
          <div key={v.id} style={{width:"100%",height:"100dvh",scrollSnapAlign:"start",position:"relative",background:"#000"}}>
            <video ref={el=>{if(el)videoRefs.current[idx]=el;}} data-idx={idx} src={getVideoSrc(v)} autoPlay={idx===selectedVideo} muted loop playsInline onClick={e=>e.target.paused?(pauseAllExcept(idx),e.target.play()):e.target.pause()} style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
            <div style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",zIndex:20,background:T.overlay,border:`1px solid ${T.border}`,borderRadius:999,padding:"16px 10px",display:"flex",flexDirection:"column",gap:20,alignItems:"center"}}>
              <button onClick={()=>handleLike(v.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center"}}><Heart size={24} style={{color:liked[v.id]?T.like:"#fff",fill:liked[v.id]?T.like:"none"}}/><span style={{fontSize:10}}>{v.like_count||v.likes||0}</span></button>
              <button onClick={()=>{setCurrent(idx);setActiveComment(idx);}} style={{background:"none",border:"none",cursor:"pointer",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center"}}><MessageCircle size={24}/><span style={{fontSize:10}}>{v.comments||0}</span></button>
              <button onClick={()=>handleShare(idx)} style={{background:"none",border:"none",cursor:"pointer",color:"#fff"}}><Share2 size={22}/></button>
              <button onClick={()=>navigate(`/promote/${v.id}`)} style={{background:"none",border:"none",cursor:"pointer",color:T.accent}}><Rocket size={22}/></button>
              <button onClick={()=>handleSave(v.id)} style={{background:"none",border:"none",cursor:"pointer",color:isSaved(v)?T.accent:"#fff"}}><Bookmark size={22} style={{fill:isSaved(v)?T.accent:"none"}}/></button>
            </div>
            <div onClick={()=>openUserProfile(u)} style={{position:"absolute",left:16,bottom:22,zIndex:20,display:"flex",alignItems:"center",gap:8,cursor:"pointer"}}><Avatar username={u} size={32} fontSize={11} userObj={v} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser}/><b style={{color:"#fff"}}>@{u}</b></div>
          </div>);})}
      </div>
      {renderComments()}{renderStoryViewer()}
    </div>
  );

  return (
    <div style={{width:"100%",minHeight:"100dvh",background:T.bg,color:T.text,fontFamily:"Inter,system-ui,sans-serif",paddingBottom:75}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px 10px",position:"sticky",top:0,background:T.bg,zIndex:20}}>
        <span style={{fontSize:22,fontWeight:700}}>Vibe<span style={{color:T.accent}}>Hub</span></span>
        <div style={{display:"flex",gap:14,alignItems:"center"}}>
          <button onClick={()=>setShowSearch(!showSearch)} style={{background:"none",border:"none",cursor:"pointer"}}><Search size={21} color={showSearch?T.accent:T.muted}/></button>
          <button onClick={openBell} style={{position:"relative",background:"none",border:"none",cursor:"pointer",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center"}}><Bell size={21} color={T.muted}/>{unreadCount>0&&<span style={{position:"absolute",top:-2,right:-2,minWidth:16,height:16,background:T.like,color:"#fff",fontSize:10,fontWeight:800,borderRadius:999,display:"flex",alignItems:"center",justifyContent:"center"}}>{unreadCount}</span>}</button>
        </div>
      </div>
      {showSearch&&<div style={{padding:"0 16px 12px",display:"flex",gap:8}}><input autoFocus value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder="Search user or video..." style={{flex:1,background:T.card,border:`1px solid ${T.border}`,borderRadius:999,padding:"10px 14px",color:"#fff",outline:"none"}}/><button onClick={()=>{setShowSearch(false);setSearchText("");}} style={{background:"none",border:"none",color:T.accent,fontWeight:700,cursor:"pointer"}}>Cancel</button></div>}
      <div style={{display:"flex",gap:16,padding:"10px 16px 16px",overflowX:"auto",scrollbarWidth:"none"}}>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flexShrink:0}}>
          <div onClick={()=>myStoryGroup?openStory(myStoryGroup):storyFileRef.current?.click()} style={{width:60,height:60,borderRadius:"50%",overflow:"hidden",background:getAvatarColor(loggedUser),display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,cursor:"pointer",position:"relative",border:myStoryGroup?`2px solid ${T.accent}`:"none"}}>{myAvatar?<img src={myAvatar} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:getInitials(loggedUser)}<span onClick={e=>{e.stopPropagation();storyFileRef.current?.click();}} style={{position:"absolute",bottom:2,right:2,width:16,height:16,background:T.accent,color:"#121212",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800}}>+</span></div>
          <span style={{fontSize:12}}>Your Story</span><input ref={storyFileRef} type="file" accept="image/*,video/*" onChange={handleAddStory} style={{display:"none"}}/>{uploadingStory&&<span style={{fontSize:10,color:T.accent}}>Posting...</span>}
        </div>
        {otherStories.map((s,i)=><div key={s.username||i} onClick={()=>openStory(s)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,flexShrink:0,cursor:"pointer"}}><Avatar username={s.username} size={60} fontSize={18} userObj={s} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser}/><span style={{fontSize:12}}>{s.username}</span></div>)}
      </div>
      {filteredVideos.length===0?<p style={{textAlign:"center",color:T.muted,padding:40}}>No results found</p>:filteredVideos.map((post)=>{
        const u=post.owner_username||post.owner?.username||post.username||"Unknown";
        const realIdx=videos.findIndex(v=>String(v.id)===String(post.id));
        return(
        <div key={post.id} style={{padding:"8px 0 18px",borderBottom:`1px solid ${T.border}`}}>
          <div style={{display:"flex",justifyContent:"space-between",padding:"0 16px 12px"}}><div onClick={()=>openUserProfile(u)} style={{display:"flex",gap:10,alignItems:"center",cursor:"pointer"}}><Avatar username={u} size={36} userObj={post} loggedUser={loggedUser} myAvatar={myAvatar} avatarsByUser={avatarsByUser}/><b>@{u}</b></div><span style={{color:T.muted,fontSize:13}}>• 2h <MoreHorizontal size={18}/></span></div>
          <div onClick={()=>openReels(post)} style={{padding:"0 16px",cursor:"pointer"}}><div style={{width:"100%",aspectRatio:"4/3",borderRadius:12,overflow:"hidden",background:T.card,position:"relative"}}>{post.video_url?<video ref={el=>{if(el)feedRefs.current[post.id]=el;}} data-vid={post.id} src={getVideoSrc(post)} muted loop playsInline preload="metadata" style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>:post.image_url?<img src={post.image_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<div style={{width:"100%",height:"100%",background:T.card}}/>}<div style={{position:"absolute",bottom:8,left:8,background:"rgba(0,0,0,0.6)",padding:"3px 8px",borderRadius:999,fontSize:11,display:"flex",gap:4,pointerEvents:"none"}}><Eye size={12}/>{post.view_count||0}</div></div></div>
          <div style={{display:"flex",justifyContent:"space-between",padding:"14px 16px 8px"}}><div style={{display:"flex",gap:18}}><Heart size={24} onClick={()=>handleLike(post.id)} style={{color:liked[post.id]?T.like:"#fff",fill:liked[post.id]?T.like:"none",cursor:"pointer"}}/><MessageCircle size={24} onClick={()=>setActiveComment(realIdx)} style={{cursor:"pointer"}}/><Share2 size={24} onClick={()=>handleShare(realIdx)} style={{cursor:"pointer"}}/></div><Bookmark size={24} onClick={()=>handleSave(post.id)} style={{color:isSaved(post)?T.accent:"#fff",fill:isSaved(post)?T.accent:"none",cursor:"pointer"}}/></div>
          <div style={{padding:"0 16px",display:"flex",flexDirection:"column",gap:6}}><b>{(post.like_count||post.likes||0).toLocaleString()} likes</b>{post.title&&<span style={{fontSize:14}}>{post.title}</span>}<span style={{fontSize:13,color:T.muted,cursor:"pointer"}} onClick={()=>setActiveComment(realIdx)}>View all {post.comments||0} comments</span>{isSaved(post)&&<span style={{fontSize:12,color:T.accent,fontWeight:700}}>✓ Saved</span>}</div>
        </div>);})}
      <div style={{position:"fixed",bottom:0,left:0,right:0,maxWidth:430,margin:"0 auto",background:T.card,borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"space-around",padding:"10px 8px 14px",zIndex:50,borderTopLeftRadius:24,borderTopRightRadius:24}}>
        <button style={{background:"none",border:"none",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer"}}><Home size={20}/><span style={{fontSize:9}}>Home</span></button>
        <button onClick={()=>setPage&&setPage("message")} style={{background:"none",border:"none",color:T.muted,display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer"}}><Mail size={20}/><span style={{fontSize:9}}>Message</span></button>
        <button onClick={()=>setPage&&setPage("create")} style={{width:52,height:52,borderRadius:"50%",background:T.accent,border:"none",marginTop:-28,cursor:"pointer"}}><Plus size={26} color="#fff"/></button>
        <button onClick={()=>setPage&&setPage("wallet")} style={{background:"none",border:"none",color:T.muted,display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer"}}><Briefcase size={20}/><span style={{fontSize:9}}>Wallet</span></button>
        <button onClick={()=>setPage&&setPage("profile")} style={{background:"none",border:"none",color:T.muted,display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer"}}><User size={20}/><span style={{fontSize:9}}>Profile</span></button>
      </div>
      {showNotifications&&<div style={{position:"fixed",inset:0,zIndex:90,background:"rgba(0,0,0,0.6)"}} onClick={()=>setShowNotifications(false)}><div style={{width:"100%",maxWidth:430,margin:"0 auto",background:T.card,borderBottomLeftRadius:24,borderBottomRightRadius:24,padding:16,maxHeight:"70vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}><div style={{display:"flex",justifyContent:"space-between"}}><b>Notifications</b><button onClick={()=>setShowNotifications(false)} style={{background:"none",border:"none",color:"#fff",cursor:"pointer"}}>✕</button></div>{notifLoading&&<p style={{textAlign:"center",color:T.muted}}>Loading...</p>}{!notifLoading&&!notifications.length&&<p style={{textAlign:"center",color:T.muted,padding:20}}>No notifications yet.</p>}{notifications.map((n,i)=><div key={n.id||i} style={{padding:"12px 8px",borderBottom:`1px solid ${T.border}`,fontSize:13}}><b>@{n.actor_username||n.username||"vibehub"}</b> {n.message||n.text||`${n.type||"liked"} your post`}</div>)}</div></div>}
      {renderComments()}{renderStoryViewer()}
    </div>
  );
}