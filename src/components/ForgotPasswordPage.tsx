import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bus, Mail, ArrowLeft, Shield, AlertCircle, Send, CheckCircle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  onBack: () => void;
  lang?: "en" | "ta";
}

export default function ForgotPasswordPage({ onBack, lang = "en" }: Props) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [focusedField, setFocusedField] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  const ta = (en: string, ta: string) => lang === "ta" ? ta : en;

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
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError(ta("Enter a valid email address.", "சரியான மின்னஞ்சலை உள்ளிடுங்கள்."));
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err: any) {
      setError(err?.message || ta("Unable to send reset email. Try again.", "மீண்டும் முயற்சிக்கவும்."));
    } finally { setSubmitting(false); }
  };

  const canSubmit = email.trim() && !submitting;

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "#020817" }}
    >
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
              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
                onClick={onBack}
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#818cf8" }}
              >
                <ArrowLeft className="w-4 h-4" />
              </motion.button>
              <div className="flex-1">
                <h1 className="text-xl font-black tracking-tight text-white">
                  {ta("Forgot Password", "கடவுச்சொல் மறந்தது")}
                </h1>
                <p className="text-xs mt-0.5" style={{ color: "rgba(148,163,184,0.6)" }}>
                  A.M.V Season Tickets
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 8px 24px rgba(99,102,241,0.4)" }}>
                <Bus className="w-6 h-6 text-white" />
              </div>
            </motion.div>

            <div className="h-px" style={{ background: "rgba(99,102,241,0.1)" }} />

            <AnimatePresence mode="wait">
              {!sent ? (
                /* ── Send Reset Form ── */
                <motion.div key="form"
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
                  transition={{ delay: 0.1 }}
                  className="space-y-5"
                >
                  {/* Info box */}
                  <div className="rounded-2xl p-4 flex items-start gap-3"
                    style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" }}>
                    <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "#818cf8" }} />
                    <p className="text-xs leading-relaxed" style={{ color: "rgba(148,163,184,0.65)" }}>
                      {ta(
                        "Enter your registered email address. We'll send a secure password reset link to your inbox.",
                        "பதிவு செய்த மின்னஞ்சல் முகவரியை உள்ளிடுங்கள். உங்கள் inbox-க்கு secure reset link அனுப்புவோம்."
                      )}
                    </p>
                  </div>

                  {/* Email field */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold tracking-widest uppercase pl-1"
                      style={{ color: "rgba(148,163,184,0.5)" }}>
                      {ta("Email Address", "மின்னஞ்சல்")}
                    </label>
                    <motion.div animate={{ scale: focusedField ? 1.01 : 1 }} transition={{ duration: 0.15 }} className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200"
                        style={{ color: focusedField ? "#818cf8" : "rgba(148,163,184,0.3)" }} />
                      <input
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={e => { setEmail(e.target.value); setError(""); }}
                        onFocus={() => setFocusedField(true)}
                        onBlur={() => setFocusedField(false)}
                        onKeyDown={e => e.key === "Enter" && handleSubmit()}
                        className="w-full pl-11 pr-4 rounded-2xl outline-none transition-all duration-200 text-sm font-medium"
                        style={{
                          height: "52px",
                          background: "rgba(7,11,26,0.7)",
                          border: focusedField ? "1px solid rgba(99,102,241,0.6)" : "1px solid rgba(99,102,241,0.12)",
                          boxShadow: focusedField ? "0 0 0 3px rgba(99,102,241,0.1)" : "none",
                          color: "#e2e8f0", caretColor: "#818cf8",
                        }}
                      />
                    </motion.div>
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

                  {/* Submit button */}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleSubmit}
                    disabled={!canSubmit}
                    className="relative w-full rounded-2xl font-bold text-sm text-white overflow-hidden transition-all"
                    style={{
                      height: "52px",
                      background: canSubmit ? "linear-gradient(135deg, #4f46e5, #6366f1, #7c3aed)" : "rgba(30,27,75,0.4)",
                      boxShadow: canSubmit ? "0 8px 28px rgba(99,102,241,0.45)" : "none",
                      opacity: canSubmit ? 1 : 0.5,
                      cursor: canSubmit ? "pointer" : "not-allowed",
                    }}
                  >
                    {canSubmit && (
                      <motion.div animate={{ x: ["-100%", "200%"] }}
                        transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
                        className="absolute inset-y-0 w-1/3 pointer-events-none"
                        style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)", transform: "skewX(-12deg)" }} />
                    )}
                    <span className="relative flex items-center justify-center gap-2">
                      {submitting ? (
                        <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{ta("Sending...", "அனுப்புகிறது...")}</>
                      ) : (
                        <><Send className="w-4 h-4" />{ta("Send Reset Link", "Reset Link அனுப்பு")}</>
                      )}
                    </span>
                  </motion.button>

                  {/* Back link */}
                  <div className="flex items-center justify-center pt-1">
                    <button onClick={onBack}
                      className="text-[11px] font-semibold flex items-center gap-1"
                      style={{ color: "rgba(148,163,184,0.4)" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "rgba(148,163,184,0.7)")}
                      onMouseLeave={e => (e.currentTarget.style.color = "rgba(148,163,184,0.4)")}>
                      <ArrowLeft className="w-3 h-3" />
                      {ta("Back to Sign In", "Login-க்கு திரும்பு")}
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* ── Success State ── */
                <motion.div key="success"
                  initial={{ opacity: 0, scale: 0.92, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 280, damping: 24 }}
                  className="space-y-6 text-center"
                >
                  {/* Animated check icon */}
                  <div className="flex justify-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
                      className="relative"
                    >
                      <motion.div
                        animate={{ scale: [1, 1.15, 1] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute inset-0 rounded-full"
                        style={{ background: "rgba(34,197,94,0.15)", filter: "blur(12px)" }}
                      />
                      <div className="relative w-20 h-20 rounded-full flex items-center justify-center"
                        style={{ background: "linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.08))", border: "2px solid rgba(34,197,94,0.3)" }}>
                        <CheckCircle className="w-9 h-9 text-green-400" />
                      </div>
                    </motion.div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xl font-black text-white tracking-tight">
                      {ta("Check Your Email!", "உங்கள் மின்னஞ்சல் சரிபாருங்க!")}
                    </h2>
                    <p className="text-xs leading-relaxed" style={{ color: "rgba(148,163,184,0.55)" }}>
                      {ta("We've sent a password reset link to", "Reset link அனுப்பப்பட்டது")}
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                      style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      <Mail className="w-3.5 h-3.5" style={{ color: "#818cf8" }} />
                      <span className="text-xs font-bold" style={{ color: "#a5b4fc" }}>{email}</span>
                    </div>
                  </div>

                  {/* Steps */}
                  <div className="rounded-2xl p-4 space-y-3 text-left"
                    style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" }}>
                    {[
                      { step: "1", text: ta("Open your email inbox", "உங்கள் inbox திறங்க") },
                      { step: "2", text: ta("Click the reset link in the email", "Email-ல் reset link click பண்ணுங்க") },
                      { step: "3", text: ta("Set your new password", "புதிய password set பண்ணுங்க") },
                    ].map((item, i) => (
                      <motion.div key={i}
                        initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + i * 0.1 }}
                        className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black"
                          style={{ background: "rgba(99,102,241,0.2)", color: "#818cf8" }}>
                          {item.step}
                        </div>
                        <span className="text-xs" style={{ color: "rgba(148,163,184,0.65)" }}>{item.text}</span>
                      </motion.div>
                    ))}
                  </div>

                  {/* Resend + Back buttons */}
                  <div className="space-y-3">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={onBack}
                      className="relative w-full rounded-2xl font-bold text-sm text-white overflow-hidden"
                      style={{
                        height: "52px",
                        background: "linear-gradient(135deg, #4f46e5, #6366f1, #7c3aed)",
                        boxShadow: "0 8px 28px rgba(99,102,241,0.45)",
                      }}
                    >
                      <motion.div animate={{ x: ["-100%", "200%"] }}
                        transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
                        className="absolute inset-y-0 w-1/3 pointer-events-none"
                        style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)", transform: "skewX(-12deg)" }} />
                      <span className="relative flex items-center justify-center gap-2">
                        <ArrowLeft className="w-4 h-4" />
                        {ta("Back to Sign In", "Login-க்கு திரும்பு")}
                      </span>
                    </motion.button>

                    <button
                      onClick={() => { setSent(false); setEmail(""); }}
                      className="w-full text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      style={{ color: "rgba(148,163,184,0.35)" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "rgba(148,163,184,0.6)")}
                      onMouseLeave={e => (e.currentTarget.style.color = "rgba(148,163,184,0.35)")}>
                      <RefreshCw className="w-3 h-3" />
                      {ta("Resend with different email", "வேற email-ல் மீண்டும் அனுப்பு")}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Bottom shimmer */}
          <div className="h-px w-full"
            style={{ background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.2), transparent)" }} />
        </div>
      </motion.div>
    </div>
  );
}
