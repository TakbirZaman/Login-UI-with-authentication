import { useState, useEffect } from "react";
import { authAPI } from "./api";

/* ── Design Tokens ──────────────────────────────────────────────────── */
const T = {
  grad1: "linear-gradient(135deg, #f97316, #ec4899, #8b5cf6, #06b6d4)",
  grad2: "linear-gradient(135deg, #f97316, #ec4899)",
  grad3: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
  orange: "#f97316",
  pink: "#ec4899",
  purple: "#8b5cf6",
  cyan: "#06b6d4",
  err: "#ef4444",
  ok: "#22c55e",
  white: "#ffffff",
  textDark: "#1a1a2e",
  textMid: "#4b5563",
  textLight: "#9ca3af",
  inputBg: "#f9fafb",
  inputBorder: "#e5e7eb",
  cardBg: "#ffffff",
  font: "'Poppins', sans-serif",
};

/* ── Floating Background Blobs ──────────────────────────────────────── */
function Background() {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", background: "linear-gradient(160deg,#fff7f0 0%,#fdf2f8 40%,#f0f9ff 100%)" }}>
      <div style={{ position:"absolute", top:"-10%", left:"-10%", width:"55vw", height:"55vw", borderRadius:"50%", background:"radial-gradient(circle,rgba(249,115,22,.18),transparent 70%)", animation:"blobA 12s ease-in-out infinite alternate" }}/>
      <div style={{ position:"absolute", bottom:"-12%", right:"-8%", width:"60vw", height:"60vw", borderRadius:"50%", background:"radial-gradient(circle,rgba(139,92,246,.15),transparent 70%)", animation:"blobB 14s ease-in-out infinite alternate" }}/>
      <div style={{ position:"absolute", top:"40%", right:"20%", width:"30vw", height:"30vw", borderRadius:"50%", background:"radial-gradient(circle,rgba(6,182,212,.12),transparent 70%)", animation:"blobC 10s ease-in-out infinite alternate" }}/>
      <div style={{ position:"absolute", top:"20%", left:"30%", width:"20vw", height:"20vw", borderRadius:"50%", background:"radial-gradient(circle,rgba(236,72,153,.13),transparent 70%)", animation:"blobA 9s ease-in-out infinite alternate-reverse" }}/>
    </div>
  );
}

/* ── Logo ────────────────────────────────────────────────────────────── */
function Logo() {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10, marginBottom:28 }}>
      <div style={{
        width:64, height:64, borderRadius:18,
        background: T.grad1,
        display:"flex", alignItems:"center", justifyContent:"center",
        boxShadow:"0 8px 32px rgba(236,72,153,.35)",
        animation:"logoFloat 3s ease-in-out infinite",
      }}>
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
          <circle cx="17" cy="17" r="8" stroke="white" strokeWidth="2.5" fill="none"/>
          <circle cx="17" cy="17" r="2.5" fill="white"/>
          <circle cx="25.5" cy="8.5" r="2.2" fill="white"/>
        </svg>
      </div>
      <div style={{ fontSize:24, fontWeight:800, background:T.grad1, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", letterSpacing:"-0.5px" }}>
        NeuralVault
      </div>
      <div style={{ fontSize:13, color:T.textLight, fontWeight:400, letterSpacing:"0.02em" }}>
        Connect. Create. Collaborate.
      </div>
    </div>
  );
}

/* ── Input Field ─────────────────────────────────────────────────────── */
function Field({ label, name, type="text", value, onChange, onFocus, onBlur, active, err, icon }) {
  return (
    <div style={{ marginBottom: err ? 28 : 16 }}>
      <div style={{
        display:"flex", alignItems:"center", gap:10,
        background: active ? "#fff" : T.inputBg,
        border:`1.5px solid ${err ? T.err : active ? T.pink : T.inputBorder}`,
        borderRadius:12, padding:"0 14px",
        transition:"all .2s ease",
        boxShadow: active ? `0 0 0 3px ${err ? T.err+"22" : "rgba(236,72,153,.12)"},0 2px 16px rgba(0,0,0,.06)` : "0 1px 4px rgba(0,0,0,.04)",
      }}>
        <span style={{ fontSize:17, flexShrink:0 }}>{icon}</span>
        <div style={{ flex:1, position:"relative" }}>
          <label style={{
            position:"absolute", left:0, top: (active || value.length>0) ? 4 : 14,
            fontSize: (active || value.length>0) ? 10 : 14,
            color: err ? T.err : active ? T.pink : T.textLight,
            transition:"all .18s ease", pointerEvents:"none", fontWeight:500,
          }}>{label}</label>
          <input
            type={type} value={value}
            onChange={e => onChange(name, e.target.value)}
            onFocus={() => onFocus(name)} onBlur={() => onBlur()}
            style={{
              width:"100%", paddingTop: (active || value.length>0) ? 20 : 13,
              paddingBottom:6, border:"none", background:"transparent",
              color:T.textDark, fontSize:14, fontFamily:T.font,
              outline:"none", boxSizing:"border-box",
            }}
          />
        </div>
      </div>
      {err && (
        <div style={{ color:T.err, fontSize:11, marginTop:5, marginLeft:4, display:"flex", alignItems:"center", gap:4, animation:"slideUp .18s ease" }}>
          <span>⚠</span> {err}
        </div>
      )}
    </div>
  );
}

/* ── Password Strength ───────────────────────────────────────────────── */
function StrengthBar({ pw }) {
  const s = Math.min(4, Math.floor(pw.length / 2.5));
  const cols = ["", "#ef4444", "#fb923c", "#f59e0b", "#22c55e"];
  const labels = ["", "Weak", "Fair", "Good", "Strong 🔒"];
  return (
    <div style={{ marginBottom:16, marginTop:-8 }}>
      <div style={{ display:"flex", gap:4, marginBottom:5 }}>
        {[1,2,3,4].map(i=>(
          <div key={i} style={{ flex:1, height:3, borderRadius:99, background:i<=s?cols[s]:"#e5e7eb", transition:"background .3s" }}/>
        ))}
      </div>
      {s>0 && <span style={{ fontSize:11, color:cols[s], fontWeight:600 }}>{labels[s]}</span>}
    </div>
  );
}

/* ── Divider ─────────────────────────────────────────────────────────── */
function OrDivider() {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12, margin:"20px 0" }}>
      <div style={{ flex:1, height:1, background:"#e5e7eb" }}/>
      <span style={{ fontSize:12, color:T.textLight, fontWeight:500 }}>OR</span>
      <div style={{ flex:1, height:1, background:"#e5e7eb" }}/>
    </div>
  );
}

/* ── Social Button ───────────────────────────────────────────────────── */
function SocialBtn({ label, icon, color }) {
  return (
    <button style={{
      flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:8,
      padding:"10px 14px", borderRadius:10, border:`1.5px solid #e5e7eb`,
      background:"#fff", cursor:"pointer", fontFamily:T.font, fontSize:12, fontWeight:600, color:T.textMid,
      transition:"all .2s ease",
    }}
    onMouseEnter={e=>{e.currentTarget.style.borderColor=color;e.currentTarget.style.color=color;e.currentTarget.style.transform="translateY(-1px)";}}
    onMouseLeave={e=>{e.currentTarget.style.borderColor="#e5e7eb";e.currentTarget.style.color=T.textMid;e.currentTarget.style.transform="none";}}>
      <span style={{ fontSize:16 }}>{icon}</span> {label}
    </button>
  );
}

/* ── Success Panel ───────────────────────────────────────────────────── */
function SuccessPanel({ data, mode, onReset }) {
  return (
    <div style={{ textAlign:"center", padding:"12px 0", animation:"popIn .4s cubic-bezier(0.175,0.885,0.32,1.275) both" }}>
      <div style={{
        width:72, height:72, margin:"0 auto 16px",
        background:"linear-gradient(135deg,#22c55e,#06b6d4)",
        borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center",
        boxShadow:"0 8px 24px rgba(34,197,94,.35)",
        animation:"logoFloat 2s ease-in-out infinite",
      }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
      <div style={{ fontSize:22, fontWeight:800, color:T.textDark, marginBottom:4 }}>
        {mode==="login" ? "Welcome back! 👋" : "You're all set! 🎉"}
      </div>
      <div style={{ fontSize:14, color:T.textMid, marginBottom:20 }}>
        Logged in as <strong style={{ color:T.purple }}>{data.user?.username}</strong>
      </div>
      <button onClick={onReset} style={{
        background:T.grad2, border:"none", color:"#fff", borderRadius:12,
        padding:"12px 32px", cursor:"pointer", fontFamily:T.font, fontSize:14, fontWeight:700,
        boxShadow:"0 4px 16px rgba(236,72,153,.35)", transition:"transform .2s,box-shadow .2s",
      }}
      onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(236,72,153,.45)";}}
      onMouseLeave={e=>{e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow="0 4px 16px rgba(236,72,153,.35)";}}>
        Continue →
      </button>
    </div>
  );
}

/* ── Main App ────────────────────────────────────────────────────────── */
export default function App() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username:"", email:"", password:"", confirm:"" });
  const [active, setActive] = useState(null);
  const [errs, setErrs] = useState({});
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [transitioning, setTrans] = useState(false);

  const handleChange = (name, val) => {
    setForm(f=>({...f,[name]:val}));
    setErrs(e=>({...e,[name]:""}));
    setApiErr("");
  };
  const handleFocus = name => setActive(name);
  const handleBlur = () => setActive(null);

  const validate = () => {
    const e = {};
    if (!form.username.trim()) e.username = "Username is required";
    if (mode==="register") {
      if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
      if (form.password.length<8) e.password = "Minimum 8 characters";
      if (form.confirm!==form.password) e.confirm = "Passwords don't match";
    } else {
      if (!form.password) e.password = "Password is required";
    }
    return e;
  };

  const submit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrs(e); return; }
    setLoading(true); setApiErr("");
    try {
      const { data } = mode==="login"
        ? await authAPI.login({ username:form.username, password:form.password })
        : await authAPI.register({ username:form.username, email:form.email, password:form.password });
      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      setSuccess(data);
    } catch(ex) {
      setApiErr(ex.response?.data?.error || "Network error — is the server running?");
    } finally { setLoading(false); }
  };

  const switchMode = () => {
    if (transitioning) return;
    setTrans(true);
    setTimeout(() => {
      setMode(m=>m==="login"?"register":"login");
      setForm({ username:"", email:"", password:"", confirm:"" });
      setErrs({}); setApiErr(""); setSuccess(null); setTrans(false);
    }, 280);
  };

  const isLogin = mode==="login";

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:T.font, position:"relative", padding:"24px 16px", boxSizing:"border-box" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        @keyframes blobA{0%{transform:translate(0,0) scale(1)}100%{transform:translate(4%,4%) scale(1.08)}}
        @keyframes blobB{0%{transform:translate(0,0) scale(1)}100%{transform:translate(-4%,-3%) scale(1.1)}}
        @keyframes blobC{0%{transform:translate(0,0) scale(1)}100%{transform:translate(3%,-4%) scale(1.06)}}
        @keyframes logoFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        @keyframes fadeSlideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
        @keyframes slideUp{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
        @keyframes popIn{from{transform:scale(.82);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeOut{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-8px)}}
        input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #f9fafb inset!important;-webkit-text-fill-color:#1a1a2e!important}
        * { box-sizing: border-box; }
        ::selection { background: rgba(236,72,153,.2); }
      `}</style>

      <Background />

      {/* Card */}
      <div style={{
        position:"relative", zIndex:1, width:"100%", maxWidth:420,
        background:"rgba(255,255,255,0.82)",
        backdropFilter:"blur(24px)",
        borderRadius:24,
        boxShadow:"0 4px 6px rgba(0,0,0,.04),0 20px 60px rgba(0,0,0,.1),0 0 0 1px rgba(255,255,255,.6)",
        padding:"36px 32px",
        animation: transitioning
          ? "fadeOut .28s ease both"
          : "fadeSlideUp .5s cubic-bezier(0.23,1,0.32,1) both",
      }}>
        <Logo />

        {success ? (
          <SuccessPanel data={success} mode={mode} onReset={()=>{ setSuccess(null); setForm({username:"",email:"",password:"",confirm:""}); }}/>
        ) : (
          <>
            {/* Social sign-in */}
            <div style={{ display:"flex", gap:8, marginBottom:4 }}>
              <SocialBtn label="Google" icon="🌐" color="#ea4335"/>
              <SocialBtn label="Facebook" icon="📘" color="#1877f2"/>
            </div>
            <OrDivider />

            {/* Fields */}
            <Field label="Username" name="username" value={form.username} icon="👤"
              onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
              active={active==="username"} err={errs.username}/>

            {!isLogin && (
              <Field label="Email address" name="email" value={form.email} icon="✉️"
                onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
                active={active==="email"} err={errs.email}/>
            )}

            <Field label="Password" name="password" type="password" value={form.password} icon="🔑"
              onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
              active={active==="password"} err={errs.password}/>

            {!isLogin && form.password.length>0 && <StrengthBar pw={form.password}/>}

            {!isLogin && (
              <Field label="Confirm Password" name="confirm" type="password" value={form.confirm} icon="🔐"
                onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
                active={active==="confirm"} err={errs.confirm}/>
            )}

            {isLogin && (
              <div style={{ textAlign:"right", marginTop:-8, marginBottom:16 }}>
                <span style={{ fontSize:12, color:T.pink, fontWeight:600, cursor:"pointer" }}>Forgot password?</span>
              </div>
            )}

            {/* API error */}
            {apiErr && (
              <div style={{
                background:"rgba(239,68,68,.07)", border:"1.5px solid rgba(239,68,68,.2)",
                borderRadius:10, padding:"10px 14px", marginBottom:14,
                color:T.err, fontSize:12, fontWeight:500, display:"flex", alignItems:"center", gap:8,
                animation:"slideUp .2s ease",
              }}>
                ⚠️ {apiErr}
              </div>
            )}

            {/* Submit */}
            <button
              disabled={loading} onClick={submit}
              style={{
                width:"100%", padding:"14px",
                background: loading ? "#e5e7eb" : T.grad2,
                border:"none", borderRadius:12, cursor:loading?"wait":"pointer",
                color: loading ? T.textLight : "#fff",
                fontFamily:T.font, fontSize:15, fontWeight:700,
                boxShadow: loading ? "none" : "0 4px 20px rgba(236,72,153,.38)",
                display:"flex", alignItems:"center", justifyContent:"center", gap:10,
                transition:"all .2s ease",
              }}
              onMouseEnter={e=>{ if(!loading){e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 28px rgba(236,72,153,.5)";} }}
              onMouseLeave={e=>{ e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow=loading?"none":"0 4px 20px rgba(236,72,153,.38)"; }}
            >
              {loading ? (
                <><div style={{ width:16,height:16,border:"2.5px solid rgba(255,255,255,.35)",borderTopColor:"#aaa",borderRadius:"50%",animation:"spin .65s linear infinite"}}/>  Signing in…</>
              ) : (
                isLogin ? "Sign In ✨" : "Create Account 🚀"
              )}
            </button>

            {/* Terms for register */}
            {!isLogin && (
              <p style={{ fontSize:11, color:T.textLight, textAlign:"center", marginTop:14, lineHeight:1.6 }}>
                By creating an account you agree to our{" "}
                <span style={{ color:T.pink, cursor:"pointer" }}>Terms</span> and{" "}
                <span style={{ color:T.pink, cursor:"pointer" }}>Privacy Policy</span>.
              </p>
            )}
          </>
        )}
      </div>

      {/* Switch mode footer */}
      {!success && (
        <div style={{
          position:"relative", zIndex:1, width:"100%", maxWidth:420, marginTop:16,
          background:"rgba(255,255,255,0.75)", backdropFilter:"blur(16px)",
          borderRadius:16, padding:"16px 24px", textAlign:"center",
          boxShadow:"0 2px 20px rgba(0,0,0,.06),0 0 0 1px rgba(255,255,255,.6)",
        }}>
          <span style={{ fontSize:14, color:T.textMid }}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
          </span>
          <span
            onClick={switchMode}
            style={{ fontSize:14, fontWeight:700, cursor:"pointer", background:T.grad2, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", transition:"opacity .2s" }}
            onMouseEnter={e=>e.currentTarget.style.opacity=".7"}
            onMouseLeave={e=>e.currentTarget.style.opacity="1"}
          >
            {isLogin ? "Sign up" : "Log in"}
          </span>
        </div>
      )}
    </div>
  );
}
