import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Eye, EyeOff, Mail, AlertCircle, ArrowRight, Bus, Shield, UserPlus, X, Sparkles, ChevronRight } from "lucide-react";
import ForgotPasswordPage from "./ForgotPasswordPage";

interface Props {
  onLogin: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  onSignUp: () => void;
  lang?: "en" | "ta";
}

// ── Register Popup Modal ───────────────────────────────────
function RegisterPopup({ onConfirm, onClose, lang }: { onConfirm: () => void; onClose: () => void; lang: "en" | "ta" }) {
  const ta = (en: string, t: string) => lang === "ta" ? t : en;

  const features = [
    { icon: "🎫", en: "Get your unique Season Ticket ID", ta: "உங்கள் Season Ticket ID பெறுங்கள்" },
    { icon: "📅", en: "Track monthly payments easily", ta: "மாத கட்டணங்களை எளிதாக கண்காணிக்கவும்" },
    { icon: "🔔", en: "Real-time payment notifications", ta: "Real-time கட்டண அறிவிப்புகள்" },
    { icon: "🚌", en: "Secure A.M.V Season Ticket access", ta: "பாதுகாப்பான A.M.V Season Ticket அணுகல்" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(20px)" }}
      onClick={onClose}
    >
      {/* Ambient light beams */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/2 left-1/2 w-[800px] h-[800px] -translate-x-1/2 -translate-y-1/2"
          style={{
            background: "conic-gradient(from 0deg, transparent 0deg, rgba(99,102,241,0.06) 60deg, transparent 120deg, rgba(168,85,247,0.04) 180deg, transparent 240deg, rgba(99,102,241,0.05) 300deg, transparent 360deg)",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 80, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 60, scale: 0.94 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-[420px] mx-4 mb-0 sm:mb-auto rounded-t-[32px] sm:rounded-[32px] overflow-hidden"
        style={{
          background: "linear-gradient(160deg, rgba(12,10,35,0.99) 0%, rgba(7,8,24,0.99) 100%)",
          border: "1px solid rgba(255,255,255,0.07)",
          boxShadow: "0 -8px 60px rgba(99,102,241,0.25), 0 60px 120px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
      >
        {/* Animated gradient top bar */}
        <motion.div
          animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="h-[3px] w-full"
          style={{
            background: "linear-gradient(90deg, #4f46e5, #818cf8, #a78bfa, #7c3aed, #6366f1, #4f46e5)",
            backgroundSize: "200% 100%",
          }}
        />

        {/* Top glow blob */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-72 h-40 pointer-events-none"
          style={{ background: "radial-gradient(ellipse, rgba(99,102,241,0.22) 0%, transparent 70%)", filter: "blur(24px)" }} />

        {/* Floating micro particles */}
        {[
          { x: 10, y: 15, s: 2, d: 0 }, { x: 85, y: 20, s: 3, d: 0.7 },
          { x: 20, y: 70, s: 2, d: 1.4 }, { x: 90, y: 60, s: 2, d: 2.1 },
          { x: 50, y: 85, s: 3, d: 0.3 }, { x: 70, y: 10, s: 2, d: 1.8 },
        ].map((p, i) => (
          <motion.div key={i}
            className="absolute rounded-full pointer-events-none"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, background: "rgba(129,140,248,0.7)" }}
            animate={{ y: [-8, -20, -8], opacity: [0, 0.9, 0], scale: [0.5, 1, 0.5] }}
            transition={{ duration: 3 + p.d, repeat: Infinity, delay: p.d, ease: "easeInOut" }}
          />
        ))}

        {/* Close button */}
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
          className="absolute top-5 right-5 z-20 w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)" }}
        >
          <X className="w-3.5 h-3.5" />
        </motion.button>

        <div className="px-7 pt-7 pb-6 space-y-5 relative">

          {/* Hero section */}
          <div className="flex flex-col items-center text-center space-y-4">
            {/* Animated icon */}
            <div className="relative">
              <motion.div
                animate={{ scale: [1, 1.12, 1], opacity: [0.4, 0.8, 0.4] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-2xl"
                style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", filter: "blur(14px)", transform: "scale(1.3)" }}
              />
              <motion.div
                animate={{ boxShadow: ["0 0 0px rgba(99,102,241,0)", "0 0 30px rgba(99,102,241,0.7)", "0 0 0px rgba(99,102,241,0)"] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="relative w-[72px] h-[72px] rounded-2xl flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #4338ca, #6d28d9)" }}
              >
                <motion.div
                  animate={{ rotate: [0, -8, 8, 0], y: [0, -2, 0] }}
                  transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                >
                  <UserPlus className="w-9 h-9 text-white" />
                </motion.div>
              </motion.div>
            </div>

            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)" }}
            >
              <motion.div animate={{ rotate: [0, 20, -20, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}>
                <Sparkles className="w-3 h-3" style={{ color: "#818cf8" }} />
              </motion.div>
              <span className="text-[9px] font-black tracking-[0.2em] uppercase" style={{ color: "#818cf8" }}>
                {ta("New Registration", "புதிய பதிவு")}
              </span>
              <motion.div animate={{ rotate: [0, -20, 20, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}>
                <Sparkles className="w-3 h-3" style={{ color: "#818cf8" }} />
              </motion.div>
            </motion.div>

            <div className="space-y-1.5">
              <motion.h2
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-[22px] font-black text-white tracking-tight leading-tight"
              >
                {ta("Join A.M.V Season", "A.M.V Season-ல் இணையுங்கள்")}
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.28 }}
                className="text-xs leading-relaxed"
                style={{ color: "rgba(148,163,184,0.5)" }}
              >
                {ta("Create your student account and get your Season Ticket in seconds.", "சில வினாடிகளில் உங்கள் மாணவர் கணக்கை உருவாக்குங்கள்.")}
              </motion.p>
            </div>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-2">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.25 + i * 0.07, type: "spring", stiffness: 300, damping: 24 }}
                className="flex items-center gap-2.5 rounded-2xl px-3 py-3"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <span className="text-lg leading-none">{f.icon}</span>
                <span className="text-[10px] font-semibold leading-tight" style={{ color: "rgba(148,163,184,0.65)" }}>
                  {ta(f.en, f.ta)}
                </span>
              </motion.div>
            ))}
          </div>

          {/* CTA Button */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: "0 16px 48px rgba(99,102,241,0.65)" }}
              whileTap={{ scale: 0.97 }}
              onClick={onConfirm}
              className="relative w-full rounded-2xl font-black text-sm text-white overflow-hidden"
              style={{
                height: "56px",
                background: "linear-gradient(135deg, #4338ca 0%, #6366f1 50%, #7c3aed 100%)",
                boxShadow: "0 8px 32px rgba(99,102,241,0.55), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            >
              {/* Shimmer sweep */}
              <motion.div
                animate={{ x: ["-120%", "220%"] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 1.5 }}
                className="absolute inset-y-0 w-2/5 pointer-events-none"
                style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)", transform: "skewX(-15deg)" }}
              />
              {/* Bottom inner glow */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-px"
                style={{ background: "rgba(255,255,255,0.25)" }} />
              <span className="relative flex items-center justify-center gap-2.5">
                <UserPlus className="w-4.5 h-4.5" />
                <span>{ta("Proceed to Registration", "பதிவுக்கு தொடரவும்")}</span>
                <motion.div
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ChevronRight className="w-4 h-4" />
                </motion.div>
              </span>
            </motion.button>
          </motion.div>

          {/* Cancel */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
            onClick={onClose}
            className="w-full text-[11px] font-semibold text-center py-1 transition-all"
            style={{ color: "rgba(148,163,184,0.28)" }}
            onMouseEnter={e => (e.currentTarget.style.color = "rgba(148,163,184,0.55)")}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(148,163,184,0.28)")}
          >
            {ta("Cancel, stay on login", "ரத்து, login-ல் இரு")}
          </motion.button>
        </div>

        {/* Bottom shimmer */}
        <motion.div
          animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="h-px w-full"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(168,85,247,0.3), transparent)",
            backgroundSize: "200% 100%",
          }}
        />
      </motion.div>
    </motion.div>
  );
}

// ── Main Login Page ────────────────────────────────────────
export default function LoginPage({ onLogin, onSignUp, lang = "en" }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [currentLang, setCurrentLang] = useState<"en" | "ta">(lang);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [showRegisterPopup, setShowRegisterPopup] = useState(false);

  const ta = (en: string, ta: string) => currentLang === "ta" ? ta : en;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleSubmit = async () => {
    if (!email.trim() || !password || submitting) return;
    setSubmitting(true);
    setError("");
    try {
    const result = await onLogin(email.trim().toLowerCase(), password);
    if (!result.success) {
      const raw = result.error?.toLowerCase() ?? "";
      let msg = result.error ?? ta("Login failed.", "Login தோல்வியடைந்தது.");
      if (raw.includes("invalid login") || raw.includes("invalid credentials")) {
        msg = ta("Incorrect email or password.", "Email அல்லது password தவறு.");
      } else if (raw.includes("email not confirmed")) {
        msg = ta("Email not verified. Open Student Registration to request a verification code.", "Email verify ஆகவில்லை. Student Registration-ல் OTP பெறுங்கள்.");
      } else if (raw.includes("too many requests") || raw.includes("rate limit")) {
        msg = ta("Too many attempts. Please wait.", "அதிக முயற்சி. காத்திருங்க.");
      } else if (raw.includes("network") || raw.includes("fetch")) {
        msg = ta("Network error. Check connection.", "Network பிரச்சனை.");
      }
      setError(msg);
    }
    } catch {
      setError(ta("Unable to sign in. Check your connection and try again.", "இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்."));
    } finally { setSubmitting(false); }
  };

  if (showForgotPassword) return <ForgotPasswordPage onBack={() => setShowForgotPassword(false)} lang={currentLang} />;

  const canSubmit = email.trim() && password.trim() && !submitting;

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "#020817" }}
    >
      {/* Register Popup */}
      <AnimatePresence>
        {showRegisterPopup && (
          <RegisterPopup
            lang={currentLang}
            onClose={() => setShowRegisterPopup(false)}
            onConfirm={() => { setShowRegisterPopup(false); onSignUp(); }}
          />
        )}
      </AnimatePresence>

      {/* Mouse-follow glow */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 60% 50% at ${mousePos.x}% ${mousePos.y}%, rgba(99,102,241,0.12) 0%, transparent 70%)`,
        }}
      />

      {/* Corner glows */}
      <div className="absolute top-0 left-0 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)", transform: "translate(-30%, -30%)" }} />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.07) 0%, transparent 70%)", transform: "translate(30%, 30%)" }} />

      {/* Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }} />

      {/* Floating particles */}
      {[
        { x: 15, y: 20, size: 4, delay: 0 },
        { x: 80, y: 15, size: 3, delay: 1 },
        { x: 90, y: 70, size: 5, delay: 2 },
        { x: 10, y: 80, size: 3, delay: 0.5 },
        { x: 50, y: 90, size: 4, delay: 1.5 },
        { x: 70, y: 40, size: 2, delay: 3 },
      ].map((orb, i) => (
        <motion.div key={i} className="absolute rounded-full pointer-events-none"
          style={{ left: `${orb.x}%`, top: `${orb.y}%`, width: orb.size, height: orb.size, background: "rgba(129,140,248,0.6)" }}
          animate={{ y: [-20, -50, -20], opacity: [0, 0.8, 0] }}
          transition={{ duration: 4 + orb.delay, repeat: Infinity, delay: orb.delay, ease: "easeInOut" }}
        />
      ))}

      {/* Lang toggle */}
      <motion.button
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        onClick={() => setCurrentLang(l => l === "en" ? "ta" : "en")}
        className="fixed top-5 right-5 z-50 px-4 py-1.5 rounded-full text-xs font-bold"
        style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", color: "#a5b4fc", backdropFilter: "blur(12px)" }}
      >
        {currentLang === "en" ? "தமிழ்" : "English"}
      </motion.button>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-[420px]"
      >
        {/* Card outer glow */}
        <div className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.08))", filter: "blur(20px)", transform: "scale(1.05)" }} />

        <div className="relative rounded-3xl overflow-hidden"
          style={{
            background: "rgba(10,14,30,0.85)",
            border: "1px solid rgba(99,102,241,0.2)",
            backdropFilter: "blur(32px)",
            boxShadow: "0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04) inset",
          }}
        >
          {/* Top shimmer */}
          <div className="h-px w-full"
            style={{ background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.8), rgba(168,85,247,0.6), transparent)" }} />

          <div className="p-8 space-y-7">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 8px 24px rgba(99,102,241,0.4)" }}>
                <Bus className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white">
                  {ta("Welcome Back", "மீண்டும் வரவேற்கிறோம்")}
                </h1>
                <p className="text-xs mt-0.5" style={{ color: "rgba(148,163,184,0.6)" }}>
                  A.M.V Season Tickets
                </p>
              </div>
              <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)" }}>
                <Shield className="w-3 h-3 text-green-400" />
                <span className="text-[9px] font-bold text-green-400 tracking-widest">SECURE</span>
              </div>
            </motion.div>

            <div className="h-px" style={{ background: "rgba(99,102,241,0.1)" }} />

            {/* Form */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="space-y-4">

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold tracking-widest uppercase pl-1"
                  style={{ color: "rgba(148,163,184,0.5)" }}>
                  {ta("Email Address", "மின்னஞ்சல்")}
                </label>
                <motion.div animate={{ scale: focusedField === "email" ? 1.01 : 1 }} transition={{ duration: 0.15 }} className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200"
                    style={{ color: focusedField === "email" ? "#818cf8" : "rgba(148,163,184,0.3)" }} />
                  <input
                    type="email" placeholder="your@email.com" value={email}
                    onChange={e => { setEmail(e.target.value); setError(""); }}
                    onFocus={() => setFocusedField("email")} onBlur={() => setFocusedField(null)}
                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                    className="w-full pl-11 pr-4 rounded-2xl outline-none transition-all duration-200 text-sm font-medium"
                    style={{
                      height: "52px",
                      background: "rgba(7,11,26,0.7)",
                      border: focusedField === "email" ? "1px solid rgba(99,102,241,0.6)" : "1px solid rgba(99,102,241,0.12)",
                      boxShadow: focusedField === "email" ? "0 0 0 3px rgba(99,102,241,0.1)" : "none",
                      color: "#e2e8f0", caretColor: "#818cf8",
                    }}
                  />
                </motion.div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold tracking-widest uppercase pl-1"
                  style={{ color: "rgba(148,163,184,0.5)" }}>
                  {ta("Password", "கடவுச்சொல்")}
                </label>
                <motion.div animate={{ scale: focusedField === "password" ? 1.01 : 1 }} transition={{ duration: 0.15 }} className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200"
                    style={{ color: focusedField === "password" ? "#818cf8" : "rgba(148,163,184,0.3)" }} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={ta("Enter your password", "கடவுச்சொல் உள்ளிடுங்க")}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(""); }}
                    onFocus={() => setFocusedField("password")} onBlur={() => setFocusedField(null)}
                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                    className="w-full pl-11 pr-12 rounded-2xl outline-none transition-all duration-200 text-sm font-medium"
                    style={{
                      height: "52px",
                      background: "rgba(7,11,26,0.7)",
                      border: focusedField === "password" ? "1px solid rgba(99,102,241,0.6)" : "1px solid rgba(99,102,241,0.12)",
                      boxShadow: focusedField === "password" ? "0 0 0 3px rgba(99,102,241,0.1)" : "none",
                      color: "#e2e8f0", caretColor: "#818cf8",
                    }}
                  />
                  <button type="button" onClick={() => setShowPassword(s => !s)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: "rgba(148,163,184,0.35)" }}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </motion.div>
              </div>

              {/* Forgot */}
              <div className="flex justify-end -mt-1">
                <button type="button" onClick={() => setShowForgotPassword(true)}
                  className="text-[11px] font-semibold"
                  style={{ color: "rgba(129,140,248,0.7)" }}>
                  {ta("Forgot Password?", "கடவுச்சொல் மறந்தீர்களா?")}
                </button>
              </div>

              {/* Error */}
              <AnimatePresence>
                {error && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl overflow-hidden"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-red-400" />
                    <p className="text-[11px] font-medium text-red-400">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit */}
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit} disabled={!canSubmit}
                className="relative w-full rounded-2xl font-bold text-sm text-white overflow-hidden transition-all"
                style={{
                  height: "52px",
                  background: canSubmit ? "linear-gradient(135deg, #4f46e5, #6366f1, #7c3aed)" : "rgba(30,27,75,0.4)",
                  boxShadow: canSubmit ? "0 8px 28px rgba(99,102,241,0.45)" : "none",
                  opacity: canSubmit ? 1 : 0.5,
                  cursor: canSubmit ? "pointer" : "not-allowed",
                }}>
                {canSubmit && (
                  <motion.div animate={{ x: ["-100%", "200%"] }}
                    transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
                    className="absolute inset-y-0 w-1/3 pointer-events-none"
                    style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)", transform: "skewX(-12deg)" }} />
                )}
                <span className="relative flex items-center justify-center gap-2">
                  {submitting ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{ta("Signing in...", "உள்நுழைகிறது...")}</>
                  ) : (
                    <>{ta("Sign In", "உள்நுழை")}<ArrowRight className="w-4 h-4" /></>
                  )}
                </span>
              </motion.button>
            </motion.div>
            
{/* Footer — Register New Student button */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="space-y-3 pt-1">

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px" style={{ background: "rgba(99,102,241,0.15)" }} />
                <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "rgba(148,163,184,0.3)" }}>
                  {ta("New Student?", "புதிய மாணவரா?")}
                </span>
                <div className="flex-1 h-px" style={{ background: "rgba(99,102,241,0.15)" }} />
              </div>

              {/* ── ULTRA LIVE REGISTER BUTTON ── */}
              <div className="relative">
                {/* Outer pulse rings — always animating */}
                <motion.div
                  animate={{ scale: [1, 1.08, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                  className="absolute inset-0 rounded-2xl pointer-events-none"
                  style={{ border: "2px solid rgba(99,102,241,0.5)" }}
                />
                <motion.div
                  animate={{ scale: [1, 1.16, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.4 }}
                  className="absolute inset-0 rounded-2xl pointer-events-none"
                  style={{ border: "1.5px solid rgba(168,85,247,0.35)" }}
                />
                {/* Glow behind */}
                <motion.div
                  animate={{ opacity: [0.4, 0.85, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute inset-0 rounded-2xl pointer-events-none"
                  style={{ background: "linear-gradient(135deg, rgba(79,70,229,0.3), rgba(124,58,237,0.25))", filter: "blur(8px)", transform: "scale(1.04)" }}
                />
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setShowRegisterPopup(true)}
                  className="relative w-full rounded-2xl font-black text-sm overflow-hidden"
                  style={{
                    height: "58px",
                    background: "linear-gradient(135deg, rgba(55,48,163,0.6) 0%, rgba(79,70,229,0.5) 50%, rgba(109,40,217,0.5) 100%)",
                    border: "1.5px solid rgba(129,140,248,0.45)",
                    boxShadow: "0 4px 24px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1)",
                  }}
                >
                  {/* Shimmer sweep — always running */}
                  <motion.div
                    animate={{ x: ["-120%", "220%"] }}
                    transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 0.8 }}
                    className="absolute inset-y-0 w-1/3 pointer-events-none"
                    style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)", transform: "skewX(-15deg)" }}
                  />
                  {/* Color wave */}
                  <motion.div
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: "linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.12) 40%, rgba(99,102,241,0.15) 60%, transparent 100%)" }}
                  />
                  <span className="relative flex items-center justify-center gap-2.5">
                    <motion.div
                      animate={{ rotate: [0, -12, 12, -6, 6, 0], scale: [1, 1.15, 1] }}
                      transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
                    >
                      <UserPlus className="w-5 h-5" style={{ color: "#a5b4fc" }} />
                    </motion.div>
                    <motion.span
                      animate={{ letterSpacing: ["0em", "0.03em", "0em"] }}
                      transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
                      style={{ color: "#c7d2fe" }}
                    >
                      {ta("Register as New Student", "புதிய மாணவராக பதிவு செய்யுங்கள்")}
                    </motion.span>
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <ChevronRight className="w-4 h-4" style={{ color: "#818cf8" }} />
                    </motion.div>
                  </span>
                </motion.button>
              </div>

              {/* Sub text */}
              <p className="text-center text-[10px]" style={{ color: "rgba(148,163,184,0.25)" }}>
                {ta("HipHopTamizhaKavi", "முதல் முறையா? உங்கள் Season Ticket கணக்கை உருவாக்குங்கள்")}
              </p>
            </motion.div>

          </div>{/* end p-8 space-y-7 */}

          {/* Bottom shimmer */}
          <div className="h-px w-full"
            style={{ background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.2), transparent)" }} />
        </div>{/* end relative rounded-3xl */}
      </motion.div>
    </div>
  );
}