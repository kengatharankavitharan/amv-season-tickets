import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useNotifications } from "@/hooks/useNotifications";
import { usePushNotification } from "@/hooks/usePushNotification";
import AccessCodePage from "@/components/AccessCodePage";
import LoginPage from "@/components/LoginPage";
import SignUpPage from "@/components/SignUpPage";
import DashboardHeader from "@/components/DashboardHeader";
import AdminDashboard from "@/components/AdminDashboard";
import StudentDashboard from "@/components/StudentDashboard";
import FooterBar from "@/components/FooterBar";
import { OneSignalPromptBanner } from "@/components/OneSignalPrompt";
import type { Student, Announcement } from "@/lib/store";

function ProfileSetupLoader({ onRetry, lang }: { onRetry: () => void; lang: "en" | "ta" }) {
  useEffect(() => {
    const timers = [2000, 4000, 8000, 15400].map((ms) => setTimeout(() => onRetry(), ms));
    return () => timers.forEach(clearTimeout);
  }, [onRetry]);

  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4 text-muted-foreground px-4 text-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm">
        {lang === "en" ? "Setting up your profile..." : "உங்கள் profile தயாராகிறது..."}
      </p>
    </div>
  );
}

export default function Index() {
  const { accessGranted, user, supabaseUser, loading: authLoading, authError, refreshProfile, verifyAccessCode, login, logout } = useAuth();
  const store = useStore();
  const {
    notifyPaymentUpdate,
    notifyStudentMessage,
    notifyAnnouncement,
    notifyBlockStatus,
    notifyNewStudent,
  } = usePushNotification();
  const [showSignUp, setShowSignUp] = useState(false);
  const [lang, setLang] = useState<"en" | "ta">("en");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showOSBanner, setShowOSBanner] = useState(false);

  const {
    notifications, unreadCount, addNotification,
    markRead, markAllRead, clearAll,
    requestPermission, permissionGranted,
    isOneSignalReady,
    setExternalUserId,
    setUserTags,
  } = useNotifications(soundEnabled);

  // Track prev students/announcements to detect real changes
  const prevStudentsRef = useRef<Student[]>([]);
  const prevAnnouncementsRef = useRef<Announcement[]>([]);
  const initialLoadDone = useRef(false);

  // ── Re-fetch store whenever user logs in ──
  const prevUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (user?.id && user.id !== prevUserIdRef.current) {
      prevUserIdRef.current = user.id;
      const t = setTimeout(() => store.fetchAll(), 800);
      return () => clearTimeout(t);
    }
    if (!user) prevUserIdRef.current = null;
  }, [user?.id]);

  // ── OneSignal: user login ஆனதும் student ID & tags set பண்ணு ──
  useEffect(() => {
    if (!user || !isOneSignalReady) return;

    // Student ID link — specific student-க்கு notification அனுப்ப
    if (user.studentId) {
      setExternalUserId(user.studentId);
    }

    // Tags set — segment பண்ண (admin vs student, payment status)
    const currentStudent = store.students.find(
      s => s.id === user.studentId || s.user_id === user.id || s.email === user.email
    );

    setUserTags({
      role: user.role || "student",
      payment_status: currentStudent?.payment_status || "pending",
      batch: currentStudent?.batch || "",
      stream: currentStudent?.stream || "",
      lang,
    });
  }, [user, isOneSignalReady, store.students]);

  // ── OneSignal banner — permission இல்லாதபோது காட்டு ──
  useEffect(() => {
    if (!user || permissionGranted) return;
    const t = setTimeout(() => setShowOSBanner(true), 5000);
    return () => clearTimeout(t);
  }, [user, permissionGranted]);

  const handleBannerDismiss = useCallback(() => {
    setShowOSBanner(false);
    setTimeout(() => setShowOSBanner(true), 30000);
  }, []);

  // ── Push notification wrappers ──
  const handlePaymentUpdate = useCallback(
    async (studentId: string, status: import("@/lib/store").PaymentStatus) => {
      await store.updatePaymentStatus(studentId, status);
      const student = store.students.find(s => s.id === studentId);
      if (student) await notifyPaymentUpdate(student.full_name, studentId, status);
    },
    [store, notifyPaymentUpdate]
  );

  const handleToggleBlock = useCallback(
    async (id: string) => {
      const student = store.students.find(s => s.id === id);
      await store.toggleBlock(id);
      if (student) {
        const nowBlocked = student.account_status === "active";
        await notifyBlockStatus(student.full_name, id, nowBlocked);
      }
    },
    [store, notifyBlockStatus]
  );

  const handleAddAnnouncement = useCallback(
    async (title: string, message: string, urgent: boolean) => {
      await store.addAnnouncement(title, message, urgent);
      await notifyAnnouncement(title, message, urgent);
    },
    [store, notifyAnnouncement]
  );

  const handleAddStudent = useCallback(
    async (studentData: any) => {
      const result = await store.addStudent(studentData);
      if (result?.data?.id) {
        await notifyNewStudent(studentData.full_name, result.data.id, result.data.auto_id || "");
      }
      return result;
    },
    [store, notifyNewStudent]
  );

  const handleSendMessage = useCallback(
    async (studentId: string, studentName: string, message: string) => {
      await notifyStudentMessage(studentName, studentId, message);
    },
    [notifyStudentMessage]
  );

  // ── Realtime notifications: watch student changes ──
  useEffect(() => {
    if (!user || store.loading) return;

    if (!initialLoadDone.current) {
      prevStudentsRef.current = store.students;
      prevAnnouncementsRef.current = store.announcements;
      initialLoadDone.current = true;
      return;
    }

    const prev = prevStudentsRef.current;
    const curr = store.students;

    // புதிய student சேர்க்கப்பட்டால்
    const added = curr.filter(s => !prev.some(p => p.id === s.id));
    added.forEach(s => {
      addNotification({
        type: "student",
        title: lang === "en" ? "New Student Added" : "புதிய மாணவர் சேர்க்கப்பட்டார்",
        message: `${s.full_name} (${s.auto_id}) — ${s.batch} ${s.stream}`,
        studentId: s.id,
        studentName: s.full_name,
      });
    });

    // Payment status மாறினால் — Paid / Pending / Late
    const payChanged = curr.filter(s => {
      const p = prev.find(p => p.id === s.id);
      return p && p.payment_status !== s.payment_status;
    });
    payChanged.forEach(s => {
      const emoji =
        s.payment_status === "paid" ? "✅" :
        s.payment_status === "late" ? "⚠️" : "⏳";

      const titleTa =
        s.payment_status === "paid" ? "கட்டணம் செலுத்தப்பட்டது" :
        s.payment_status === "late" ? "கட்டணம் தாமதம்!" : "கட்டணம் நிலுவையில் உள்ளது";

      addNotification({
        type: "payment",
        title: `${emoji} ${lang === "en" ? "Payment Updated" : titleTa}`,
        message: `${s.full_name} → ${s.payment_status.toUpperCase()}`,
        studentId: s.id,
        studentName: s.full_name,
        urgent: s.payment_status === "late",
      });
    });

    // Account block/unblock
    const blockChanged = curr.filter(s => {
      const p = prev.find(p => p.id === s.id);
      return p && p.account_status !== s.account_status;
    });
    blockChanged.forEach(s => {
      addNotification({
        type: "alert",
        title: s.account_status === "blocked"
          ? (lang === "en" ? "🚫 Account Blocked" : "🚫 கணக்கு தடுக்கப்பட்டது")
          : (lang === "en" ? "✅ Account Unblocked" : "✅ கணக்கு திறக்கப்பட்டது"),
        message: s.full_name,
        urgent: s.account_status === "blocked",
      });
    });

    prevStudentsRef.current = curr;
  }, [store.students, store.loading, user, lang, addNotification]);

  // ── Realtime notifications: Announcements ──
  useEffect(() => {
    if (!user || store.loading || !initialLoadDone.current) return;

    const prev = prevAnnouncementsRef.current;
    const curr = store.announcements;

    const newAnn = curr.filter(a => !prev.some(p => p.id === a.id));
    newAnn.forEach(a => {
      addNotification({
        type: "announcement",
        title: a.urgent
          ? `🚨 ${lang === "en" ? "Urgent Announcement" : "அவசர அறிவிப்பு"}`
          : `📢 ${lang === "en" ? "New Announcement" : "புதிய அறிவிப்பு"}`,
        message: `${a.title}: ${a.message.slice(0, 80)}${a.message.length > 80 ? "..." : ""}`,
        urgent: a.urgent ?? false,
      });
    });

    prevAnnouncementsRef.current = curr;
  }, [store.announcements, store.loading, user, lang, addNotification]);

  // ── Payment due date notifications (usePaymentDateLogic இல் இருந்து) ──
  // Student-ஆக login ஆனவர்களுக்கு மட்டும்
  useEffect(() => {
    if (!user || user.role === "admin" || !initialLoadDone.current) return;

    const currentStudent = store.students.find(
      s => s.id === user.studentId || s.user_id === user.id || s.email === user.email
    );
    if (!currentStudent || currentStudent.payment_status === "paid") return;

    const today = new Date().getDate();

    // 25th — இன்று last date!
    if (today === 25) {
      addNotification({
        type: "payment",
        title: "⏰ இன்று last date!",
        message: "கட்டணம் இன்றே செலுத்தவும் — நாளை சீட்டு கிடைக்காது.",
        urgent: true,
      });
    }

    // 24th — நாளை last date
    if (today === 24) {
      addNotification({
        type: "payment",
        title: "📅 நாளை last date!",
        message: "நாளை 25ஆம் திகதி last date. இன்றே செலுத்தவும்!",
        urgent: true,
      });
    }

    // 26th+ — late!
    if (today >= 26 && currentStudent.payment_status === "late") {
      addNotification({
        type: "alert",
        title: "⚠️ கட்டணம் தாமதம்!",
        message: "இந்த மாத சீட்டு கிடைக்காது. அடுத்த மாதம் 25-க்கு முன் செலுத்தவும்.",
        urgent: true,
      });
    }
  }, [initialLoadDone.current, user, store.students]);

  // ── Realtime connection status notifications ──
  const prevStatusRef = useRef(store.realtimeStatus);
  useEffect(() => {
    const prev = prevStatusRef.current;
    const curr = store.realtimeStatus;
    if (prev !== curr && initialLoadDone.current) {
      if (curr === "live" && prev !== "live") {
        addNotification({
          type: "system",
          title: lang === "en" ? "🟢 Connected" : "🟢 இணைக்கப்பட்டது",
          message: lang === "en" ? "Real-time sync is active." : "Real-time sync இயங்குகிறது.",
        });
      } else if (curr === "offline") {
        addNotification({
          type: "alert",
          title: lang === "en" ? "🔴 Connection Lost" : "🔴 இணைப்பு துண்டிக்கப்பட்டது",
          message: lang === "en" ? "Working offline. Changes will sync when reconnected." : "Offline முறையில் பணிபுரிகிறது.",
          urgent: true,
        });
      }
    }
    prevStatusRef.current = curr;
  }, [store.realtimeStatus, lang, addNotification]);

  if (!accessGranted) return <AccessCodePage onVerify={verifyAccessCode} lang={lang} />;

  // Keep the wizard mounted across the OTP-created auth session. Resume incomplete verified profiles on login.
  if (showSignUp || (!authLoading && user?.role === "student" && !user.studentId)) {
    return <SignUpPage
      resumeEmail={showSignUp ? undefined : user?.email}
      onBack={() => { void (async () => { try { if (supabaseUser) await logout(); setShowSignUp(false); } catch { window.alert("Sign out failed. Please try again."); } })(); }}
      onComplete={async () => {
        if (!await refreshProfile()) throw new Error("Profile saved, but dashboard could not load. Please try again.");
        await store.fetchAll();
        setShowSignUp(false);
      }}
    />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (authError) {
    return <div className="min-h-screen grid place-items-center p-6"><div className="max-w-sm space-y-4 text-center">
      <h1 className="text-xl font-semibold">Could not load your account</h1><p role="alert" className="text-sm text-destructive">{authError}</p>
      <button className="rounded-lg px-4 py-2 bg-primary text-primary-foreground" onClick={() => void refreshProfile()}>Try again</button>
      <button className="block mx-auto text-sm underline" onClick={() => void logout()}>Sign out</button>
    </div></div>;
  }

  if (!user) {
    return <LoginPage onLogin={login} onSignUp={() => setShowSignUp(true)} lang={lang} />;
  }

  const currentStudent = user.studentId
    ? store.students.find(s => s.id === user.studentId)
    : store.students.find(s => s.user_id === user.id || s.email === user.email);

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* ✅ WhatsApp மாதிரி OneSignal Permission Banner */}
      {showOSBanner && !permissionGranted && (
        <OneSignalPromptBanner
          onAllow={async () => {
            setShowOSBanner(false);
            await requestPermission();
          }}
          onDismiss={handleBannerDismiss}
          lang={lang}
        />
      )}

      <DashboardHeader
        user={user}
        onLogout={logout}
        realtimeStatus={store.realtimeStatus}
        lang={lang}
        onLangChange={setLang}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkRead={markRead}
        onMarkAllRead={markAllRead}
        onClearAll={clearAll}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(v => !v)}
        onRequestPermission={requestPermission}
        permissionGranted={permissionGranted}
      />

      <div className="flex-1">
        {user.role === "admin" ? (
          <AdminDashboard
            students={store.students}
            announcements={store.announcements}
            audit={store.audit}
            loading={store.loading}
            onUpdatePayment={handlePaymentUpdate}
            onDeleteStudent={store.deleteStudent}
            onToggleBlock={handleToggleBlock}
            onAddAnnouncement={handleAddAnnouncement}
            onDeleteAnnouncement={store.deleteAnnouncement}
            onAddStudent={handleAddStudent}
            onUpdateStudent={store.updateStudent}
            onBulkMarkAllPending={store.bulkMarkAllPending}
            onBulkMarkSelectedPaid={store.bulkMarkSelectedPaid}
            paymentHistory={store.paymentHistory}
            lang={lang}
          />
        ) : store.loading ? (
          <div className="min-h-screen gradient-hero flex items-center justify-center">
            <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : currentStudent ? (
          <StudentDashboard
            student={currentStudent}
            announcements={store.announcements}
            paymentHistory={store.paymentHistory}
            lang={lang}
          />
        ) : (
          <ProfileSetupLoader onRetry={() => store.fetchAll()} lang={lang} />
        )}
      </div>

      <FooterBar lang={lang} />
    </div>
  );
}
