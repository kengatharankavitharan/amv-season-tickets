import { useEffect, useCallback, useState } from "react";

// ⚙️ உங்கள் OneSignal App ID இங்கே போடுங்கள்
// onesignal.com → Settings → Keys & IDs → App ID
const ONESIGNAL_APP_ID = "9e291139-d8e8-46e6-a559-8e40e52df108";

declare global {
  interface Window {
    OneSignalDeferred?: ((onesignal: any) => void)[];
    OneSignal?: any;
    __oneSignalInitialized?: boolean;
  }
}

export type OSNotifType = "payment" | "student" | "announcement" | "system" | "alert";

export interface OSNotifPayload {
  title: string;
  message: string;
  type: OSNotifType;
  url?: string;
  urgent?: boolean;
  studentId?: string;
}

// Icon map — type-க்கு emoji badge
const TYPE_EMOJI: Record<OSNotifType, string> = {
  payment: "💰",
  student: "🎓",
  announcement: "📢",
  system: "⚡",
  alert: "🚨",
};

export function useOneSignal() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // OneSignal initialize — ஒரு முறை மட்டும்
  useEffect(() => {
    if (window.__oneSignalInitialized) return;
    window.__oneSignalInitialized = true;
    window.OneSignalDeferred = window.OneSignalDeferred || [];

    window.OneSignalDeferred.push(async (OneSignal: any) => {
      try {
        await OneSignal.init({
          appId: ONESIGNAL_APP_ID,

          // WhatsApp/Telegram மாதிரி native prompt — browser default dialog மட்டும்
          notifyButton: {
            enable: false, // நாங்களே custom button வைக்கிறோம்
          },

          // Slide-down prompt — Facebook மாதிரி top banner
          promptOptions: {
            slidedown: {
              prompts: [
                {
                  type: "push",
                  autoPrompt: false, // நாங்களே control பண்றோம்
                  text: {
                    actionMessage:
                      "A.M.V Season-இன் notifications பெற அனுமதி கொடுங்கள் — கட்டண updates, announcements உடனே வரும்!",
                    acceptButton: "✅ அனுமதிக்கிறேன்",
                    cancelButton: "பிறகு பார்க்கிறேன்",
                  },
                },
              ],
            },
          },

          // Service worker — OneSignal-இன் worker + உங்கள் existing sw.js
          serviceWorkerParam: { scope: "/" },
          serviceWorkerPath: "OneSignalSDKWorker.js",

          // Allow localhost testing
          allowLocalhostAsSecureOrigin: true,
        });

        // Subscription status check
        const subscriptionState = await OneSignal.User.PushSubscription.optedIn;
        setIsSubscribed(!!subscriptionState);
        setIsPushEnabled(!!subscriptionState);

        // User ID (push token) get
        const uid = await OneSignal.User.PushSubscription.id;
        setUserId(uid || null);

        // Subscription change listener
        OneSignal.User.PushSubscription.addEventListener(
          "change",
          (event: any) => {
            const opted = event.current.optedIn;
            setIsSubscribed(!!opted);
            setIsPushEnabled(!!opted);
            if (event.current.id) setUserId(event.current.id);
          }
        );

        setIsInitialized(true);
        console.log("✅ OneSignal initialized");
      } catch (err) {
        console.error("❌ OneSignal init error:", err);
      }
    });
  }, []);

  // Permission request — WhatsApp மாதிரி native prompt காட்டும்
  const requestPermission = useCallback(async () => {
    if (!window.OneSignal) return false;
    try {
      // Slidedown prompt காட்டு
      await window.OneSignal.Slidedown.promptPush();
      const opted = await window.OneSignal.User.PushSubscription.optedIn;
      return !!opted;
    } catch {
      return false;
    }
  }, []);

  // Opt in / Opt out toggle
  const toggleSubscription = useCallback(async () => {
    if (!window.OneSignal) return;
    try {
      if (isSubscribed) {
        await window.OneSignal.User.PushSubscription.optOut();
        setIsSubscribed(false);
        setIsPushEnabled(false);
      } else {
        await window.OneSignal.User.PushSubscription.optIn();
        setIsSubscribed(true);
        setIsPushEnabled(true);
      }
    } catch (err) {
      console.error("Toggle subscription error:", err);
    }
  }, [isSubscribed]);

  // External ID set (student ID link — ஒரு student-க்கு specific notification அனுப்ப)
  const setExternalUserId = useCallback(async (studentId: string) => {
    if (!window.OneSignal) return;
    try {
      await window.OneSignal.login(studentId);
      console.log("✅ External user ID set:", studentId);
    } catch (err) {
      console.error("Set external ID error:", err);
    }
  }, []);

  // Tags set — segment பண்ண (payment_pending, grade, etc.)
  const setUserTags = useCallback(
    async (tags: Record<string, string | number | boolean>) => {
      if (!window.OneSignal) return;
      try {
        await window.OneSignal.User.addTags(tags);
      } catch (err) {
        console.error("Set tags error:", err);
      }
    },
    []
  );

  // Local notification (OneSignal Dashboard இல்லாம, app-உள்ளே trigger)
  // Note: Real push → OneSignal REST API / Dashboard வழி அனுப்பணும்
  // இது browser Notification API fallback
  const showLocalNotification = useCallback(
    async ({ title, message, type, url, urgent }: OSNotifPayload) => {
      if (Notification.permission !== "granted") return;

      const emoji = TYPE_EMOJI[type] || "🔔";
      const reg = await navigator.serviceWorker.ready;

      await reg.showNotification(`${emoji} ${title}`, {
        body: message,
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-72x72.png",
        tag: `amv-${type}-${Date.now()}`,
        // @ts-ignore — Chrome supports these
        vibrate: urgent ? [300, 100, 300, 100, 400] : [200, 100, 200],
        requireInteraction: urgent || false,
        data: { url: url || "/" },
        actions: [
          { action: "open", title: "திற" },
          { action: "close", title: "மூடு" },
        ],
      });
    },
    []
  );

  return {
    isInitialized,
    isSubscribed,
    isPushEnabled,
    userId,
    requestPermission,
    toggleSubscription,
    setExternalUserId,
    setUserTags,
    showLocalNotification,
  };
}
