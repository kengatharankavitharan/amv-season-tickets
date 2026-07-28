import { useState, useEffect, useRef } from "react";
import { Bell, X, Smartphone, Sparkles } from "lucide-react";

// localStorage key — ஒரு device-ல் ஒரே முறை மட்டும்
const DISMISSED_KEY = "amv_notif_dismissed";
const ALLOWED_KEY = "amv_notif_allowed";

interface Props {
  onAllow: () => void;
  onDismiss: () => void;
  lang?: "en" | "ta";
}

export function OneSignalPromptBanner({ onAllow, onDismiss, lang = "en" }: Props) {
  const [visible, setVisible] = useState(false);
  const [animState, setAnimState] = useState<"enter" | "idle" | "pulse" | "exit">("enter");
  const pulseRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // ஒரு முறை allow / dismiss பண்ணியிருந்தா திரும்பி காட்டாதே
    const dismissed = localStorage.getItem(DISMISSED_KEY);
    const allowed = localStorage.getItem(ALLOWED_KEY);
    if (dismissed || allowed) return;

    // 4 seconds delay-ல் காட்டு
    const showTimer = setTimeout(() => {
      setVisible(true);
      setAnimState("enter");

      // Enter animation முடிஞ்சதும் idle
      setTimeout(() => {
        setAnimState("idle");

        // 3 seconds-க்கு ஒரு முறை pulse animation
        pulseRef.current = setInterval(() => {
          setAnimState("pulse");
          setTimeout(() => setAnimState("idle"), 600);
        }, 3000);
      }, 600);
    }, 4000);

    return () => {
      clearTimeout(showTimer);
      if (pulseRef.current) clearInterval(pulseRef.current);
    };
  }, []);

  const handleAllow = () => {
    if (pulseRef.current) clearInterval(pulseRef.current);
    setAnimState("exit");
    localStorage.setItem(ALLOWED_KEY, "true"); // ✅ திரும்பி கேட்காதே
    setTimeout(() => {
      setVisible(false);
      onAllow();
    }, 400);
  };

  const handleDismiss = () => {
    if (pulseRef.current) clearInterval(pulseRef.current);
    setAnimState("exit");
    // Dismiss பண்ணினா save பண்ணாதே — திரும்பி வரும்
    setTimeout(() => {
      setVisible(false);
      onDismiss();
    }, 400);
  };

  if (!visible) return null;

  // Animation styles
  const bannerStyle: React.CSSProperties = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    background: "linear-gradient(135deg, #7F77DD 0%, #4F46E5 100%)",
    boxShadow: "0 4px 24px rgba(79,70,229,0.4)",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "12px 16px",
    transform:
      animState === "enter"
        ? "translateY(0)"
        : animState === "exit"
        ? "translateY(-110%)"
        : animState === "pulse"
        ? "translateY(2px)"
        : "translateY(0)",
    opacity: animState === "exit" ? 0 : 1,
    transition:
      animState === "enter"
        ? "transform 0.5s cubic-bezier(0.34,1.56,0.64,1), opacity 0.4s ease"
        : animState === "exit"
        ? "transform 0.35s ease-in, opacity 0.3s ease"
        : animState === "pulse"
        ? "transform 0.15s ease"
        : "transform 0.15s ease",
  };

  // Bell icon pulse
  const bellStyle: React.CSSProperties = {
    width: 20,
    height: 20,
    color: "white",
    transform: animState === "pulse" ? "rotate(-20deg) scale(1.2)" : "rotate(0deg) scale(1)",
    transition: "transform 0.15s ease",
  };

  // Icon container — glowing ring
  const iconContainerStyle: React.CSSProperties = {
    flexShrink: 0,
    width: 44,
    height: 44,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.2)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow:
      animState === "pulse"
        ? "0 0 0 6px rgba(255,255,255,0.15), 0 0 0 12px rgba(255,255,255,0.05)"
        : "0 0 0 0px rgba(255,255,255,0)",
    transition: "box-shadow 0.3s ease",
  };

  return (
    <div style={bannerStyle}>
      {/* Animated bell icon */}
      <div style={iconContainerStyle}>
        <Bell style={bellStyle} />
      </div>

      {/* Sparkle decoration */}
      <div
        style={{
          position: "absolute",
          top: 8,
          left: 52,
          opacity: animState === "pulse" ? 1 : 0,
          transition: "opacity 0.2s ease",
          pointerEvents: "none",
        }}
      >
        <Sparkles style={{ width: 12, height: 12, color: "rgba(255,255,255,0.8)" }} />
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            color: "white",
            fontWeight: 700,
            fontSize: 13,
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          {lang === "ta" ? "📲 Notifications பெறுங்கள்!" : "📲 Enable Notifications!"}
        </p>
        <p
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 11,
            marginTop: 2,
            lineHeight: 1.4,
            margin: "2px 0 0 0",
          }}
        >
          {lang === "ta"
            ? "கட்டண reminders & அறிவிப்புகள் உடனே mobile-ல் வரும்"
            : "Get payment reminders & announcements instantly on your phone"}
        </p>
      </div>

      {/* Buttons */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <button
          onClick={handleAllow}
          style={{
            padding: "7px 14px",
            background: "white",
            color: "#4F46E5",
            fontWeight: 700,
            fontSize: 12,
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            transform: animState === "pulse" ? "scale(1.05)" : "scale(1)",
            transition: "transform 0.15s ease",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          }}
        >
          {lang === "ta" ? "✅ அனுமதி" : "✅ Allow"}
        </button>
        <button
          onClick={handleDismiss}
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.2)",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X style={{ width: 14, height: 14, color: "white" }} />
        </button>
      </div>
    </div>
  );
}

// Settings toggle card
export function OneSignalStatusCard({
  isSubscribed,
  onToggle,
  lang = "en",
}: {
  isSubscribed: boolean;
  onToggle: () => void;
  lang?: "en" | "ta";
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: 16,
        borderRadius: 16,
        border: `1px solid ${isSubscribed ? "rgba(127,119,221,0.3)" : "rgba(0,0,0,0.1)"}`,
        background: isSubscribed
          ? "linear-gradient(135deg, rgba(127,119,221,0.1), rgba(91,84,184,0.05))"
          : "rgba(0,0,0,0.03)",
        transition: "all 0.3s ease",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: isSubscribed
            ? "linear-gradient(135deg, #7F77DD, #5B54B8)"
            : "rgba(0,0,0,0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: isSubscribed ? "0 4px 12px rgba(127,119,221,0.3)" : "none",
          transition: "all 0.3s ease",
        }}
      >
        <Bell
          style={{
            width: 20,
            height: 20,
            color: isSubscribed ? "white" : "#9ca3af",
          }}
        />
      </div>

      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>Push Notifications</p>
        <p style={{ fontSize: 12, color: "#6b7280", marginTop: 2, margin: "2px 0 0 0" }}>
          {isSubscribed
            ? lang === "ta"
              ? "✅ Mobile-ல் notifications வருகின்றன"
              : "✅ Receiving notifications on your device"
            : lang === "ta"
            ? "❌ Notifications பெறவில்லை"
            : "❌ Not receiving notifications"}
        </p>
      </div>

      <button
        onClick={onToggle}
        style={{
          position: "relative",
          width: 48,
          height: 24,
          borderRadius: 12,
          background: isSubscribed ? "#7F77DD" : "#d1d5db",
          border: "none",
          cursor: "pointer",
          transition: "background 0.3s ease",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: isSubscribed ? 26 : 2,
            width: 20,
            height: 20,
            background: "white",
            borderRadius: "50%",
            boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
            transition: "left 0.3s ease",
          }}
        />
      </button>
    </div>
  );
}
