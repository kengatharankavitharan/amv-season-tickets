import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, PartyPopper, Cake } from "lucide-react";

interface BirthdayWishProps {
  open: boolean;
  onClose: () => void;
  name: string;
  lang: "en" | "ta";
}

const CONFETTI_COLORS = [
  "#FF3D77", "#FFC93C", "#4DD4E8", "#8B5CF6",
  "#22C55E", "#FF7A45", "#3B82F6", "#F472B6",
];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export default function BirthdayWish({ open, onClose, name, lang }: BirthdayWishProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  // Generate confetti pieces once
  const confetti = useMemo(
    () =>
      Array.from({ length: 55 }).map((_, i) => ({
        id: i,
        left: rand(0, 100),
        delay: rand(0, 4),
        duration: rand(3.5, 7),
        size: rand(6, 13),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotate: rand(0, 360),
        drift: rand(-60, 60),
        shape: Math.random() > 0.5 ? "50%" : "3px",
      })),
    [open]
  );

  // Generate balloons once
  const balloons = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => ({
        id: i,
        left: rand(3, 92),
        delay: rand(0, 3),
        duration: rand(7, 12),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        scale: rand(0.7, 1.15),
      })),
    [open]
  );

  // Generate sparkle bursts
  const sparkles = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, i) => ({
        id: i,
        left: rand(5, 95),
        top: rand(5, 90),
        delay: rand(0, 3),
        duration: rand(1.4, 2.6),
      })),
    [open]
  );

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[999] overflow-hidden"
          style={{ isolation: "isolate" }}
        >
          {/* Animated gradient background — full colour, whole day vibe */}
          <div className="absolute inset-0 birthday-gradient-bg" />

          {/* Radial glow layers */}
          <div className="absolute inset-0 birthday-glow-1" />
          <div className="absolute inset-0 birthday-glow-2" />

          {/* Sparkles */}
          {sparkles.map((s) => (
            <span
              key={s.id}
              className="birthday-sparkle"
              style={{
                left: `${s.left}%`,
                top: `${s.top}%`,
                animationDelay: `${s.delay}s`,
                animationDuration: `${s.duration}s`,
              }}
            >
              ✦
            </span>
          ))}

          {/* Falling confetti */}
          {confetti.map((c) => (
            <span
              key={c.id}
              className="birthday-confetti"
              style={
                {
                  left: `${c.left}%`,
                  width: c.size,
                  height: c.size * 0.4,
                  background: c.color,
                  borderRadius: c.shape,
                  animationDelay: `${c.delay}s`,
                  animationDuration: `${c.duration}s`,
                  "--rot": `${c.rotate}deg`,
                  "--drift": `${c.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Floating balloons */}
          {balloons.map((b) => (
            <div
              key={b.id}
              className="birthday-balloon"
              style={{
                left: `${b.left}%`,
                animationDelay: `${b.delay}s`,
                animationDuration: `${b.duration}s`,
                transform: `scale(${b.scale})`,
              }}
            >
              <svg width="42" height="54" viewBox="0 0 42 54" fill="none">
                <ellipse cx="21" cy="21" rx="19" ry="21" fill={b.color} opacity="0.92" />
                <ellipse cx="14" cy="13" rx="5" ry="7" fill="white" opacity="0.35" />
                <path d="M21 42 L21 52" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" />
                <path d="M19 42 L23 44 L19 46 L23 48" stroke="rgba(255,255,255,0.6)" strokeWidth="1" fill="none" />
              </svg>
            </div>
          ))}

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white/25 active:scale-90 transition-all"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Center content */}
          <div className="relative z-[5] h-full w-full flex flex-col items-center justify-center px-6 text-center">
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 11, delay: 0.15 }}
              className="mb-3"
            >
              <div className="w-24 h-24 rounded-full bg-white/15 backdrop-blur-xl border border-white/30 flex items-center justify-center shadow-2xl birthday-cake-bob">
                <Cake className="w-12 h-12 text-white drop-shadow-lg" />
              </div>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-white/85 font-semibold text-xs tracking-[0.3em] uppercase mb-1.5"
            >
              {lang === "en" ? "A.M.V Season Tickets Wishes You" : "A.M.V Season Tickets வாழ்த்துகிறது"}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 18, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.55, type: "spring", stiffness: 120 }}
              className="birthday-title text-4xl sm:text-5xl font-black text-white leading-tight mb-2"
            >
              🎉 {lang === "en" ? "Happy Birthday!" : "பிறந்தநாள் வாழ்த்துக்கள்!"} 🎉
            </motion.h1>

            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75 }}
              className="text-2xl sm:text-3xl font-extrabold birthday-name-gradient mb-4"
            >
              {name} ✨
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="text-white/90 text-sm sm:text-base max-w-sm leading-relaxed font-medium"
            >
              {lang === "en"
                ? "Wishing you a year full of success, happiness and bright new milestones. Have a fantastic day! 🎂🎈"
                : "இந்த வருடம் வெற்றியும், மகிழ்ச்சியும், புதிய சாதனைகளும் நிறைந்ததாக இருக்கட்டும். இனிய பிறந்தநாள்! 🎂🎈"}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.1 }}
              className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold uppercase tracking-widest"
            >
              <PartyPopper className="w-4 h-4" />
              {lang === "en" ? "Enjoy your special day" : "உங்கள் சிறப்பு நாளை அனுபவியுங்கள்"}
            </motion.div>
          </div>

          <style>{`
            .birthday-gradient-bg {
              background: linear-gradient(-45deg, #FF3D77, #8B5CF6, #3B82F6, #22C55E, #FFC93C, #FF7A45);
              background-size: 400% 400%;
              animation: bdayGradientShift 10s ease infinite;
            }
            @keyframes bdayGradientShift {
              0% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
              100% { background-position: 0% 50%; }
            }
            .birthday-glow-1 {
              background: radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25), transparent 45%);
              mix-blend-mode: overlay;
              animation: bdayPulse 5s ease-in-out infinite alternate;
            }
            .birthday-glow-2 {
              background: radial-gradient(circle at 80% 85%, rgba(255,255,255,0.2), transparent 45%);
              mix-blend-mode: overlay;
              animation: bdayPulse 6s ease-in-out infinite alternate-reverse;
            }
            @keyframes bdayPulse {
              0% { opacity: 0.5; }
              100% { opacity: 1; }
            }
            .birthday-title {
              text-shadow: 0 2px 25px rgba(0,0,0,0.25), 0 0 40px rgba(255,255,255,0.35);
            }
            .birthday-name-gradient {
              background: linear-gradient(90deg, #FFE066, #FFFFFF, #FFE066);
              background-size: 200% auto;
              -webkit-background-clip: text;
              background-clip: text;
              color: transparent;
              animation: bdayShine 2.5s linear infinite;
              text-shadow: 0 2px 20px rgba(0,0,0,0.15);
            }
            @keyframes bdayShine {
              to { background-position: 200% center; }
            }
            .birthday-cake-bob {
              animation: bdayBob 2.2s ease-in-out infinite;
            }
            @keyframes bdayBob {
              0%, 100% { transform: translateY(0) rotate(-2deg); }
              50% { transform: translateY(-10px) rotate(2deg); }
            }
            .birthday-confetti {
              position: absolute;
              top: -5%;
              animation-name: bdayFall;
              animation-timing-function: linear;
              animation-iteration-count: infinite;
              opacity: 0.95;
              will-change: transform;
            }
            @keyframes bdayFall {
              0% { transform: translate(0, -10vh) rotate(0deg); opacity: 0; }
              8% { opacity: 1; }
              100% { transform: translate(var(--drift), 110vh) rotate(var(--rot)); opacity: 0.9; }
            }
            .birthday-balloon {
              position: absolute;
              bottom: -15%;
              animation-name: bdayFloat;
              animation-timing-function: ease-in;
              animation-iteration-count: infinite;
              filter: drop-shadow(0 6px 10px rgba(0,0,0,0.2));
            }
            @keyframes bdayFloat {
              0% { transform: translateY(0) translateX(0) rotate(-3deg); opacity: 0; }
              10% { opacity: 1; }
              50% { transform: translateY(-55vh) translateX(15px) rotate(3deg); }
              100% { transform: translateY(-120vh) translateX(-10px) rotate(-3deg); opacity: 0.85; }
            }
            .birthday-sparkle {
              position: absolute;
              color: #fff;
              font-size: 16px;
              animation-name: bdaySparkle;
              animation-timing-function: ease-in-out;
              animation-iteration-count: infinite;
              text-shadow: 0 0 8px rgba(255,255,255,0.9);
            }
            @keyframes bdaySparkle {
              0%, 100% { opacity: 0; transform: scale(0.4) rotate(0deg); }
              50% { opacity: 1; transform: scale(1.1) rotate(90deg); }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Returns true if today's month/day matches the given dob (YYYY-MM-DD). */
export function isBirthdayToday(dob?: string | null): boolean {
  if (!dob) return false;
  const d = new Date(dob + "T00:00:00");
  if (isNaN(d.getTime())) return false;
  const today = new Date();
  return d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
}
