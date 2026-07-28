import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, Phone, MapPin, GraduationCap, Calendar, CreditCard,
  Megaphone, ShieldX, Send, ChevronDown, ChevronUp, Bell,
  CheckCircle2, Clock, AlertTriangle, Smartphone, X,
  Zap, Shield, ArrowRight, Sparkles, TrendingUp,
  Landmark, Upload, MessageCircle, Copy, Check,
} from "lucide-react";
import PaymentStatusCard from "./PaymentStatusCard";

// Gender icons as inline SVG
const MaleIcon = ({ className }: { className?: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="10" cy="14" r="5"/><path d="M21 3l-6.5 6.5"/><path d="M15 3h6v6"/>
  </svg>
);
const FemaleIcon = ({ className }: { className?: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="8" r="5"/><path d="M12 13v8"/><path d="M9 18h6"/>
  </svg>
);

import StatusBadge from "./StatusBadge";
import LiveClock from "./LiveClock";
import StudentAvatar from "./StudentAvatar";
import ChatWindow from "./ChatWindow";
import BirthdayWish, { isBirthdayToday } from "./BirthdayWish";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Student, Announcement, PaymentHistory } from "@/lib/store";

// ── Inline SignatureRow for Personal Details ──
function SignatureRow({ student, lang }: { student: Student; lang: "en" | "ta" }) {
  const [sigUrl, setSigUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => {
    const raw = (student as any).signature_url as string | null | undefined;
    if (!raw || tried) return;
    setTried(true);
    setLoading(true);
    supabase.storage.from("student-documents")
      .createSignedUrl(raw, 300)
      .then(({ data }) => {
        if (data?.signedUrl) setSigUrl(data.signedUrl);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [student, tried]);

  const hasSignature = !!(student as any).signature_url;

  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="text-muted-foreground flex-shrink-0 mt-0.5" style={{ fontSize: 14 }}>✍</span>
      <span className="text-muted-foreground flex-shrink-0 w-20 text-xs font-medium">
        {t(lang, "Signature", "கையொப்பம்")}
      </span>
      <div className="flex-1 min-w-0">
        {loading ? (
          <span className="text-xs text-muted-foreground">Loading...</span>
        ) : sigUrl ? (
          <div className="rounded-xl overflow-hidden inline-block"
            style={{ background: "#fff", border: "1.5px solid rgba(59,130,246,0.35)", padding: "4px 10px", maxWidth: 160 }}>
            <img src={sigUrl} alt="Signature"
              style={{ height: 38, maxWidth: 140, objectFit: "contain", display: "block" }} />
          </div>
        ) : hasSignature ? (
          <span className="text-xs text-muted-foreground">— (loading failed)</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </div>
    </div>
  );
}

interface Props {
  student: Student;
  announcements: Announcement[];
  paymentHistory: PaymentHistory[];
  lang?: "en" | "ta";
}

const ADMIN_EMAIL = "hiphoptamizhakavi@gmail.com";
const t = (lang: "en" | "ta", en: string, ta: string) => lang === "en" ? en : ta;

function OnlinePayModal({ open, onClose, lang }: { open: boolean; onClose: () => void; lang: "en" | "ta" }) {
  const features = [
    {
      icon: Zap,
      label: t(lang, "Instant Confirmation", "உடனடி உறுதிப்படுத்தல்"),
      sub: t(lang, "Real-time payment status update", "Real-time கட்டண நிலை புதுப்பிப்பு"),
    },
    {
      icon: Shield,
      label: t(lang, "100% Secure", "100% பாதுகாப்பானது"),
      sub: t(lang, "End-to-end encrypted transactions", "முழுமையான குறியாக்கம்"),
    },
    {
      icon: Smartphone,
      label: t(lang, "Sri Lanka Payment Methods", "இலங்கை கட்டண முறைகள்"),
      sub: t(lang, "Visa · Mastercard · Bank Transfer · Lanka QR", "Visa · Mastercard · வங்கி பரிமாற்றம் · Lanka QR"),
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 80, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="w-full sm:max-w-sm glass-card rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div className="relative gradient-primary px-6 pt-6 pb-6 overflow-hidden">
              <div
                className="absolute inset-0 opacity-20"
                style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 0%, transparent 60%)" }}
              />
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest">Feature Preview</p>
                  <h2 className="text-white font-bold text-lg leading-tight">
                    {t(lang, "Online Payment", "ஆன்லைன் கட்டணம்")}
                  </h2>
                </div>
              </div>
              <p className="text-white/80 text-xs leading-relaxed">
                {t(
                  lang,
                  "Pay your Rs. 540 monthly fee instantly from anywhere — no cash, no queues.",
                  "Rs. 540 மாத கட்டணம் எங்கிருந்தும் உடனடியாக செலுத்துங்கள் — பணம் இல்லாமல், வரிசை இல்லாமல்."
                )}
              </p>
            </div>

            <div className="flex justify-center pt-3 pb-3">
              <span className="bg-amber-500 text-white text-[11px] font-black uppercase tracking-widest px-5 py-1.5 rounded-full shadow-lg">
                ✦ {t(lang, "Coming Soon", "விரைவில் வருகிறது")} ✦
              </span>
            </div>

            <div className="mx-5 mb-3 p-3 rounded-2xl bg-secondary/60 flex items-center justify-center gap-3">
              <div className="flex items-center justify-center bg-white rounded-lg px-2.5 py-1.5 shadow-sm">
                <span className="text-[#1A1F71] font-black text-sm tracking-tight italic">VISA</span>
              </div>
              <div className="flex items-center justify-center bg-white rounded-lg px-2 py-1.5 shadow-sm gap-0.5">
                <div className="w-5 h-5 rounded-full bg-red-500 opacity-90" />
                <div className="w-5 h-5 rounded-full bg-yellow-400 opacity-90 -ml-2.5" />
              </div>
              <div className="flex items-center justify-center bg-white rounded-lg px-2.5 py-1.5 shadow-sm">
                <span className="text-[#0066CC] font-black text-[10px] tracking-tight">Lanka QR</span>
              </div>
              <div className="flex items-center justify-center bg-white rounded-lg px-2.5 py-1.5 shadow-sm">
                <span className="text-gray-700 font-bold text-[10px]">Bank</span>
              </div>
            </div>

            <div className="px-5 pb-2 space-y-2.5">
              {features.map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/60">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground leading-tight">{label}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{sub}</p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                </div>
              ))}
            </div>

            <div className="px-5 pt-3 pb-6">
              <div className="w-full h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center gap-2 cursor-not-allowed select-none">
                <CreditCard className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-primary">
                  {t(lang, "Pay Now", "இப்போது செலுத்து")}
                </span>
                <ArrowRight className="w-4 h-4 text-primary/50" />
              </div>
              <p className="text-center text-[11px] text-muted-foreground mt-2.5 leading-relaxed">
                {t(
                  lang,
                  "We're working hard to bring you a seamless payment experience. Stay tuned!",
                  "சிறந்த கட்டண அனுபவம் வழங்க கடுமையாக உழைக்கிறோம். காத்திருங்கள்!"
                )}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Bank Transfer Card ────────────────────────────────────
const BANK_ACCOUNT = {
  number: "70503702",
  name: "R.kathirselvan",
  bank: "BOC",
  branch: "Kilinochchi",
};
const WHATSAPP_NUMBER = "94772734400"; // Sri Lanka country code

function BankTransferCard({ student, lang }: { student: Student; lang: "en" | "ta" }) {
  const [expanded, setExpanded] = useState(false);
  const [slip, setSlip] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSlip(file);
    setSent(false);
    const reader = new FileReader();
    reader.onload = ev => setSlipPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    });
  };

  const handleSendWhatsApp = async () => {
    if (!slip) { toast.error(t(lang, "Please upload your payment slip first", "முதலில் slip upload பண்ணுங்க")); return; }
    setSending(true);

    const now = new Date();
    const date = now.toLocaleDateString("en-GB");
    const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

    try {
      // ── Upload slip to imgBB (free, no bucket needed) ──
      const IMGBB_API_KEY = "92f2a200db460c043708acdcf2d27c8d";
      const formData = new FormData();
      formData.append("image", slip);
      formData.append("name", `${student.auto_id}_${Date.now()}`);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!json.success) throw new Error("imgBB upload failed");

      const slipUrl = json.data.url as string;

      // ── Build WhatsApp message with slip URL ──
      const msgText = [
        `*[ A.M.V Season Ticket System ]*`,
        `*PAYMENT SLIP*`,
        ``,
        `*Name      :* ${student.full_name}`,
        `*Student ID:* ${student.auto_id}`,
        `*Date      :* ${date}`,
        `*Time      :* ${time}`,
        ``,
        `*Slip      :*`,
        `${slipUrl}`,
        ``,
        `_Please confirm receipt._`,
      ].join("\n");

      const msg = encodeURIComponent(msgText);
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
      setSent(true);
      toast.success(t(lang, "Slip sent via WhatsApp!", "Slip WhatsApp-ல் அனுப்பப்பட்டது!"));
    } catch (err: any) {
      console.error(err);
      // ── Fallback: send WhatsApp with details only (no slip URL) ──
      const msgText = [
        `*[ A.M.V Season Ticket System ]*`,
        `*PAYMENT SLIP*`,
        ``,
        `*Name      :* ${student.full_name}`,
        `*Student ID:* ${student.auto_id}`,
        `*Date      :* ${date}`,
        `*Time      :* ${time}`,
        ``,
        `_Slip upload failed — student will resend._`,
      ].join("\n");
      const msg = encodeURIComponent(msgText);
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
      toast.warning(t(lang, "Slip upload failed — details sent only.", "Slip upload தோல்வி — details மட்டும் அனுப்பப்பட்டது."));
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  const details = [
    { label: t(lang, "Account No.", "கணக்கு எண்"), value: BANK_ACCOUNT.number, copyKey: "acc" },
    { label: t(lang, "Account Name", "கணக்கு பெயர்"), value: BANK_ACCOUNT.name, copyKey: "name" },
    { label: t(lang, "Bank", "வங்கி"), value: BANK_ACCOUNT.bank, copyKey: "bank" },
    { label: t(lang, "Branch", "கிளை"), value: BANK_ACCOUNT.branch, copyKey: "branch" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.17 }}
      className="glass-card rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Header row */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center gap-4 p-4 hover:bg-secondary/30 active:scale-[0.98] transition-all text-left group"
      >
        <div className="relative flex-shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-md group-hover:shadow-blue-500/25 transition-shadow">
            <Landmark className="w-6 h-6 text-white" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground">{t(lang, "Bank Transfer", "வங்கி பரிமாற்றம்")}</p>
          <p className="text-xs text-muted-foreground mt-0.5">BOC · Kilinochchi · {BANK_ACCOUNT.number}</p>
        </div>
        {expanded
          ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3">
              {/* Account details */}
              <div className="rounded-2xl bg-blue-500/8 border border-blue-500/20 divide-y divide-blue-500/10">
                {details.map(({ label, value, copyKey }) => (
                  <div key={copyKey} className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">{label}</p>
                      <p className="text-sm font-bold text-foreground mt-0.5">{value}</p>
                    </div>
                    <button
                      onClick={() => handleCopy(value, copyKey)}
                      className="flex-shrink-0 w-8 h-8 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 flex items-center justify-center transition-colors"
                    >
                      {copied === copyKey
                        ? <Check className="w-3.5 h-3.5 text-emerald-500" />
                        : <Copy className="w-3.5 h-3.5 text-blue-500" />}
                    </button>
                  </div>
                ))}
              </div>

              {/* Steps */}
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground text-[11px] uppercase tracking-wider">{t(lang, "Steps", "படிகள்")}</p>
                {[
                  t(lang, "Transfer Rs. 540 to the above account", "மேலே உள்ள கணக்கிற்கு Rs. 540 transfer பண்ணுங்க"),
                  t(lang, "Take a screenshot / photo of the slip", "Slip-ன் screenshot எடுங்க"),
                  t(lang, "Upload slip below and send via WhatsApp", "கீழே slip upload பண்ணி WhatsApp-ல் அனுப்புங்க"),
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-600 text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>

              {/* Slip upload */}
              <div
                onClick={() => fileRef.current?.click()}
                className={`relative rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-2 py-5
                  ${slipPreview ? "border-emerald-500/40 bg-emerald-500/5" : "border-border hover:border-blue-400 hover:bg-blue-500/5"}`}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                {slipPreview ? (
                  <>
                    <img src={slipPreview} alt="slip" className="max-h-40 rounded-xl object-contain shadow-md" />
                    <p className="text-[11px] text-emerald-600 font-semibold">{slip?.name}</p>
                    <p className="text-[10px] text-muted-foreground">{t(lang, "Tap to change", "மாற்ற tap பண்ணுங்க")}</p>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                      <Upload className="w-5 h-5 text-blue-500" />
                    </div>
                    <p className="text-xs font-semibold text-foreground">{t(lang, "Upload Payment Slip", "Payment Slip Upload பண்ணுங்க")}</p>
                    <p className="text-[10px] text-muted-foreground">{t(lang, "JPG, PNG, PDF supported", "JPG, PNG, PDF ஆதரிக்கப்படுகிறது")}</p>
                  </>
                )}
              </div>

              {/* Send via WhatsApp */}
              {sent ? (
                <div className="flex items-start gap-2 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-semibold">
                  <Check className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{t(lang, "Sent! If WhatsApp opened, attach the slip image and press send.", "அனுப்பப்பட்டது! WhatsApp திறந்திருந்தால் slip image attach பண்ணி send பண்ணுங்க.")}</span>
                </div>
              ) : (
                <button
                  onClick={handleSendWhatsApp}
                  disabled={sending || !slip}
                  className={`w-full h-12 rounded-2xl flex items-center justify-center gap-2.5 font-bold text-sm transition-all
                    ${slip
                      ? "bg-[#25D366] hover:bg-[#20bd5a] active:scale-[0.98] text-white shadow-md shadow-[#25D366]/25"
                      : "bg-secondary text-muted-foreground cursor-not-allowed"}`}
                >
                  <MessageCircle className="w-5 h-5" />
                  {sending
                    ? t(lang, "Opening...", "திறக்கிறது...")
                    : t(lang, "Send Slip via WhatsApp", "WhatsApp-ல் Slip அனுப்பு")}
                </button>
              )}

               
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function StudentDashboard({ student, announcements, paymentHistory, lang = "en" }: Props) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("");
  const [showBirthday, setShowBirthday] = useState(false);
  const isBday = isBirthdayToday((student as any).dob);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.id) setCurrentUserId(data.user.id);
    });
  }, []);

  // 🎂 Auto-show the birthday celebration once per day, on today's birthday
  useEffect(() => {
    if (!isBday) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const dismissKey = `amv_bday_seen_${student.id}_${todayKey}`;
    if (!localStorage.getItem(dismissKey)) {
      setShowBirthday(true);
      localStorage.setItem(dismissKey, "1");
    }
  }, [isBday, student.id]);

  const handleContactRequest = async () => {
    if (!message.trim()) { toast.error(t(lang, "Please type a message", "Message தட்டச்சு பண்ணுங்க")); return; }
    setSending(true);
    try {
      const subject = encodeURIComponent(`Account Unblock Request - ${student.full_name} (${student.auto_id})`);
      const body = encodeURIComponent(
        `Student Name: ${student.full_name}\nStudent ID: ${student.auto_id}\nEmail: ${student.email}\nPhone: ${student.student_phone}\n\nMessage:\n${message}`
      );
      window.location.href = `mailto:${ADMIN_EMAIL}?subject=${subject}&body=${body}`;
      setSent(true);
      toast.success(t(lang, "Request sent!", "Request அனுப்பப்பட்டது!"));
    } catch {
      toast.error(t(lang, "Error. Try again.", "Error. மீண்டும் try பண்ணுங்க."));
    }
    setSending(false);
  };




  // Payment status styling
  const paymentConfig = {
    paid:    { gradient: "from-emerald-500/15 to-emerald-600/8 border-emerald-500/25", icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />, accentBar: "bg-emerald-500" },
    pending: { gradient: "from-amber-500/15  to-amber-600/8  border-amber-500/25",  icon: <Clock        className="w-5 h-5 text-amber-500"  />, accentBar: "bg-amber-500" },
    late:    { gradient: "from-red-500/15    to-red-600/8    border-red-500/25",    icon: <AlertTriangle className="w-5 h-5 text-red-500"   />, accentBar: "bg-red-500" },
  }[student.payment_status] ?? { gradient: "from-secondary to-secondary/50 border-border", icon: null, accentBar: "bg-primary" };

  const genderRaw = ((student as any).gender ?? "").toString().toLowerCase();
  const isMale   = genderRaw.startsWith("m") || genderRaw === "boy";
  const isFemale = genderRaw.startsWith("f") || genderRaw === "girl";
  const hasGender = isMale || isFemale;
  const GenderIcon  = isMale ? MaleIcon : FemaleIcon;
  const genderLabel = isMale ? t(lang, "Male", "ஆண்") : t(lang, "Female", "பெண்");

  // ── BLOCKED ──────────────────────────────────────────────
  if (student.account_status === "blocked") {
    return (
      <div className="min-h-[calc(100vh-4rem)] gradient-hero flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.93 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm">
          <div className="glass-card rounded-3xl p-6 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/15 flex items-center justify-center mx-auto ring-4 ring-destructive/10">
              <ShieldX className="w-8 h-8 text-destructive" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{t(lang, "Account Blocked", "கணக்கு தடுக்கப்பட்டது")}</h2>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                {t(lang, "Your account has been temporarily blocked. Contact admin.", "உங்கள் கணக்கு தற்காலிகமாக block ஆகியுள்ளது. Admin-ஐ தொடர்பு கொள்ளுங்க.")}
              </p>
            </div>
            <div className="text-left p-3 rounded-xl bg-secondary space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{t(lang, "Admin Contact", "Admin தொடர்பு")}</p>
              <p className="text-sm text-primary font-mono break-all">{ADMIN_EMAIL}</p>
              <p className="text-xs text-muted-foreground">{student.full_name} · {student.auto_id}</p>
            </div>
            {!sent ? (
              <div className="space-y-3 text-left">
                <Textarea
                  placeholder={t(lang, "Write your message...", "உங்கள் message இங்கே...")}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  className="bg-secondary text-sm resize-none"
                  rows={3}
                />
                <Button onClick={handleContactRequest} disabled={sending} className="w-full gradient-primary text-primary-foreground h-11 rounded-xl">
                  <Send className="w-4 h-4 mr-2" />
                  {sending ? t(lang, "Sending...", "அனுப்புகிறது...") : t(lang, "Send Request", "Request அனுப்பு")}
                </Button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500 text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {t(lang, "Request sent! Admin will reply soon.", "Request அனுப்பப்பட்டது! Admin reply பண்ணுவாங்க.")}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // ── MAIN DASHBOARD ────────────────────────────────────────
  return (
    <div className="pb-24 px-3 pt-3 max-w-lg mx-auto space-y-3">

      <OnlinePayModal open={showPayModal} onClose={() => setShowPayModal(false)} lang={lang} />

      <BirthdayWish
        open={showBirthday}
        onClose={() => setShowBirthday(false)}
        name={student.full_name}
        lang={lang}
      />

      {/* Urgent Announcements */}
      <AnimatePresence>
        {announcements.filter(a => a.urgent).map((a, i) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card rounded-2xl p-3.5 border-l-4 border-amber-500 flex items-start gap-3"
          >
            <Bell className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-500 uppercase tracking-wider">⚠ {t(lang, "Urgent", "அவசரம்")}</p>
              <p className="text-sm font-semibold text-foreground mt-0.5 leading-snug">{a.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{a.message}</p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* ── PRO PROFILE CARD ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-3xl overflow-hidden shadow-md"
      >
        {/* Header: gradient band with clock */}
        <div className="gradient-primary px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <p className="text-white font-bold text-xs uppercase tracking-widest">A.M.V Season Tickets</p>
          </div>
          <LiveClock />
        </div>

        {/* Profile body */}
        <div className="px-4 py-3.5 flex items-center gap-3.5">
          <div className="flex-shrink-0">
            <StudentAvatar
              name={student.full_name}
              photoUrl={student.profile_photo_url}
              studentId={student.id}
              canUpload={true}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className="font-bold text-foreground leading-snug"
              style={{
                fontSize: student.full_name.length > 20 ? "0.82rem" : student.full_name.length > 15 ? "0.92rem" : "1rem",
              }}
            >{student.full_name}</h2>
            <p className="text-xs font-mono text-primary mt-0.5 font-semibold">{student.auto_id}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-[11px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold">{student.batch}</span>
              <span className="text-[11px] bg-secondary px-2.5 py-0.5 rounded-full text-secondary-foreground font-medium">{student.stream}</span>
              <StatusBadge status={student.payment_status} />
            </div>
          </div>

          {isBday && (
            <button
              onClick={() => setShowBirthday(true)}
              className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-amber-400 text-white shadow-lg shadow-pink-500/30 birthday-badge-pulse"
              aria-label="Happy Birthday"
            >
              <span className="text-xl leading-none">🎂</span>
              <span className="text-[8px] font-bold uppercase tracking-wide leading-none">
                {t(lang, "Wish", "வாழ்த்து")}
              </span>
            </button>
          )}
        </div>


      </motion.div>

      {isBday && (
        <style>{`
          @keyframes bdayBadgePulse {
            0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(236,72,153,0.55); }
            50% { transform: scale(1.06); box-shadow: 0 0 0 8px rgba(236,72,153,0); }
          }
          .birthday-badge-pulse { animation: bdayBadgePulse 1.8s ease-in-out infinite; }
        `}</style>
      )}

      {/* ── PRO PAYMENT CARD (with auto date logic) ── */}
      <PaymentStatusCard
        student={student}
        paymentHistory={paymentHistory}
        lang={lang}
      />

      {/* ── PERSONAL DETAILS ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.13 }}
        className="glass-card rounded-2xl overflow-hidden"
      >
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
        >
          <span className="text-sm font-bold text-foreground flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            {t(lang, "Personal Details", "தனிப்பட்ட விவரங்கள்")}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground font-medium hidden sm:block">
              {showDetails ? t(lang, "Hide", "மறை") : t(lang, "View", "பார்")}
            </span>
            {showDetails ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </button>

        <AnimatePresence>
          {showDetails && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 divide-y divide-border/30">
                {hasGender && (
                  <div className="flex items-center gap-3 py-2.5">
                    <GenderIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isMale ? "text-blue-500" : "text-pink-500"}`} />
                    <span className="text-muted-foreground flex-shrink-0 w-20 text-xs">{t(lang, "Gender", "பாலினம்")}</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      isMale ? "bg-blue-500/10 text-blue-600" : "bg-pink-500/10 text-pink-600"
                    }`}>
                      {genderLabel}
                    </span>
                  </div>
                )}
                {([
                  { icon: User,          label: t(lang, "NIC",      "NIC"),              value: student.nic },
                  { icon: Calendar,      label: t(lang, "DOB",      "பிறந்த தேதி"),      value: student.dob },
                  { icon: MapPin,        label: t(lang, "Address",  "முகவரி"),            value: student.address },
                  { icon: Phone,         label: t(lang, "Phone",    "தொலைபேசி"),         value: student.student_phone },
                  { icon: User,          label: t(lang, "Parent",   "பெற்றோர்"),          value: student.parent_name ? `${student.parent_name}${student.parent_phone ? ` (${student.parent_phone})` : ""}` : "-" },
                  { icon: GraduationCap, label: t(lang, "School ID","பள்ளி ID"),          value: student.school_id },
                ] as const).map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3 py-2.5">
                    <Icon className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground flex-shrink-0 w-20 text-xs font-medium">{label}</span>
                    <span className="text-foreground text-xs leading-snug break-words min-w-0">{value ?? "-"}</span>
                  </div>
                ))}
                {/* Signature */}
                <SignatureRow student={student} lang={lang} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ── BANK TRANSFER CARD ── */}
      <BankTransferCard student={student} lang={lang} />

      {/* ── ONLINE PAY PRO CARD ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <button
          onClick={() => setShowPayModal(true)}
          className="w-full glass-card rounded-2xl p-4 flex items-center gap-4 hover:bg-secondary/30 active:scale-[0.98] transition-all text-left group cursor-pointer shadow-sm"
        >
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shadow-md group-hover:shadow-primary/25 transition-shadow">
              <CreditCard className="w-6 h-6 text-primary-foreground" />
            </div>
            <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center border-2 border-background shadow-sm">
              <span className="text-white text-[8px] font-black leading-none">!</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-foreground">{t(lang, "Online Payment", "ஆன்லைன் கட்டணம்")}</p>
              <span className="text-[9px] font-black uppercase tracking-widest bg-amber-500/15 text-amber-600 px-2 py-0.5 rounded-full border border-amber-500/20">
                {t(lang, "Coming Soon", "விரைவில்")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t(lang, "Visa · Mastercard · Lanka QR · Bank Transfer", "Visa · Mastercard · Lanka QR · வங்கி பரிமாற்றம்")}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
        </button>
      </motion.div>

      {/* ── ANNOUNCEMENTS ── */}
      {announcements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="glass-card rounded-2xl p-4 space-y-2.5"
        >
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" />
            {t(lang, "Announcements", "அறிவிப்புகள்")}
            <span className="ml-auto text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full font-semibold">{announcements.length}</span>
          </h3>
          <div className="space-y-2">
            {announcements.map(a => (
              <div key={a.id} className={`p-3 rounded-xl bg-secondary text-sm ${a.urgent ? "border-l-2 border-amber-500" : ""}`}>
                <p className="font-semibold text-foreground text-xs leading-snug">{a.title}</p>
                <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{a.message}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Floating real-time chat with admin */}
      {currentUserId && (
        <ChatWindow
          studentId={student.id}
          studentName={student.full_name}
          role="student"
          userId={currentUserId}
          lang={lang}
          floating={true}
        />
      )}

    </div>
  );
}
