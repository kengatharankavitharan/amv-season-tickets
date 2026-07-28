import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, DollarSign, AlertTriangle, CheckCircle, Search,
  Plus, Trash2, ShieldAlert, ShieldCheck, Megaphone, ClipboardList, Pencil, FileDown,
  FileText, Upload, X, Filter, Zap, Bell, MessageCircle, RotateCcw,
} from "lucide-react";
import ChatWindow, { getUnreadCount } from "./ChatWindow";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "./StatusBadge";
import EditStudentDialog from "./EditStudentDialog";
import StatsCard from "./StatsCard";
import ReportsTab from "./ReportsTab";
import StudentAvatar from "./StudentAvatar";
import LiveClock from "./LiveClock";
import { supabase } from "@/integrations/supabase/client";
import type { Student, Announcement, AuditEntry, PaymentHistory, PaymentStatus, Batch, Stream } from "@/lib/store";

interface Props {
  students: Student[];
  announcements: Announcement[];
  audit: AuditEntry[];
  loading: boolean;
  paymentHistory: PaymentHistory[];
  onUpdatePayment: (id: string, status: PaymentStatus) => Promise<void>;
  onDeleteStudent: (id: string) => Promise<void>;
  onToggleBlock: (id: string) => Promise<void>;
  onAddAnnouncement: (title: string, message: string, urgent: boolean) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onAddStudent: (student: any) => Promise<any>;
  onUpdateStudent: (id: string, updates: Partial<Student>) => Promise<void>;
  onBulkMarkAllPending: () => Promise<{ count: number }>;
  onBulkMarkSelectedPaid: (ids: string[]) => Promise<{ count: number }>;
  lang?: "en" | "ta";
}

const T = (lang: "en" | "ta", en: string, ta: string) => lang === "en" ? en : ta;

export default function AdminDashboard({
  students, announcements, audit, loading, paymentHistory,
  onUpdatePayment, onDeleteStudent, onToggleBlock,
  onAddAnnouncement, onDeleteAnnouncement, onAddStudent, onUpdateStudent,
  onBulkMarkAllPending, onBulkMarkSelectedPaid,
  lang = "en",
}: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("all");
  const [streamFilter, setStreamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [annTitle, setAnnTitle] = useState("");
  const [annMsg, setAnnMsg] = useState("");
  const [annUrgent, setAnnUrgent] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [addError, setAddError] = useState("");
  const [addLetterFile, setAddLetterFile] = useState<File | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);
  const [confirmBlock, setConfirmBlock] = useState<Student | null>(null);
  const [confirmEdit, setConfirmEdit] = useState<Student | null>(null);
  const [confirmPayment, setConfirmPayment] = useState<{ student: Student; status: PaymentStatus } | null>(null);
  const [confirmMarkAllPending, setConfirmMarkAllPending] = useState(false);
  const [markAllPendingText, setMarkAllPendingText] = useState("");
  const [flashId, setFlashId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [chatStudent, setChatStudent] = useState<Student | null>(null);
  const [adminUserId, setAdminUserId] = useState<string>("");
  const [showMyPaid, setShowMyPaid] = useState(false);
  // Pending students panel
  const [showPendingPanel, setShowPendingPanel] = useState(false);
  const [selectedPendingIds, setSelectedPendingIds] = useState<Set<string>>(new Set());
  const [confirmMarkSelectedPaid, setConfirmMarkSelectedPaid] = useState(false);
  const [markingSelectedPaid, setMarkingSelectedPaid] = useState(false);
  // Bulk delete panel
  const [showDeletePanel, setShowDeletePanel] = useState(false);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<Set<string>>(new Set());
  const [deleteBatchFilter, setDeleteBatchFilter] = useState("all");
  const [deleteStreamFilter, setDeleteStreamFilter] = useState("all");
  const [deleteStatusFilter, setDeleteStatusFilter] = useState("all");
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleteText, setBulkDeleteText] = useState("");
  const [bulkDeleting, setBulkDeleting] = useState(false);
  // Per-student unread counts for sidebar badges
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  // Per-student last message timestamp (for sorting sidebar list)
  const [lastMsgMap, setLastMsgMap] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState("students");
  const chatStudentRef = useRef<Student | null>(null);
  chatStudentRef.current = chatStudent;

  // Initialize unread counts from localStorage on mount
  useEffect(() => {
    const map: Record<string, number> = {};
    students.forEach(s => {
      const n = getUnreadCount(s.id);
      if (n > 0) map[s.id] = n;
    });
    setUnreadMap(map);
  }, [students]);

  const handleUnreadChange = useCallback((sid: string, count: number) => {
    setUnreadMap(prev => ({ ...prev, [sid]: count }));
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.id) setAdminUserId(data.user.id);
    });
  }, []);

  // ── Global Admin Realtime Listener ──────────────────────────────────────────
  // Listens to DB inserts on chat_messages for ALL students (sent by student role).
  // This ensures admin gets notified even when offline / on a different tab.
  useEffect(() => {
    if (!students.length) return;

    // 1. On mount: fetch all unread student→admin messages from DB
    const fetchAllUnread = async () => {
      try {
        const { data } = await supabase
          .from("chat_messages")
          .select("student_id, created_at")
          .eq("sender_role", "student")
          .eq("is_read", false)
          .order("created_at", { ascending: false });

        if (!data?.length) return;
        const countMap: Record<string, number> = {};
        const tsMap: Record<string, number> = {};
        data.forEach(row => {
          countMap[row.student_id] = (countMap[row.student_id] ?? 0) + 1;
          if (!tsMap[row.student_id]) tsMap[row.student_id] = new Date(row.created_at).getTime();
        });
        setUnreadMap(prev => {
          const next = { ...prev };
          Object.entries(countMap).forEach(([sid, n]) => { next[sid] = n; });
          return next;
        });
        setLastMsgMap(prev => ({ ...prev, ...tsMap }));
      } catch (e) {
        console.error("[AdminDashboard] fetchAllUnread error:", e);
      }
    };
    fetchAllUnread();

    // 2. Realtime subscription: new student messages → update badge + toast + sort
    const channel = supabase
      .channel("admin_global_chat_listener", { config: { broadcast: { self: false } } })
      .on(
        "postgres_changes" as any,
        { event: "INSERT", schema: "public", table: "chat_messages", filter: "sender_role=eq.student" },
        (payload: any) => {
          const row = payload.new;
          const sid: string = row.student_id;
          const ts: number = new Date(row.created_at).getTime();
          const student = students.find(s => s.id === sid);

          // Update last message timestamp for sorting
          setLastMsgMap(prev => ({ ...prev, [sid]: ts }));

          // If this student's chat is already open and visible, don't bump unread
          const isOpen = chatStudentRef.current?.id === sid;
          if (!isOpen) {
            setUnreadMap(prev => ({ ...prev, [sid]: (prev[sid] ?? 0) + 1 }));
            // Toast notification
            const name = student?.full_name ?? "Student";
            toast(`💬 ${name}`, {
              description: (row.message ?? "").slice(0, 70) + ((row.message?.length ?? 0) > 70 ? "…" : ""),
              duration: 5400,
              action: { label: "Open", onClick: () => { if (student) { setChatStudent(student); setActiveTab("chat"); } } },
            });
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [students]);

  // Flash highlight helper — row-ஐ briefly highlight பண்ணும்
  const flashRow = useCallback((id: string) => {
    setFlashId(id);
    setTimeout(() => setFlashId(null), 1540);
  }, []);

  // Mark ALL students as pending
  const handleMarkAllPending = useCallback(async () => {
    const nonPending = students.filter(s => s.payment_status !== "pending");
    if (nonPending.length === 0) {
      toast.info(T(lang, "All students are already pending!", "எல்லாரும் ஏற்கனவே Pending!"));
      return;
    }
    const toastId = toast.loading(T(lang, `Updating ${nonPending.length} students…`, `${nonPending.length} மாணவர்களை மாத்துகிறோம்…`));
    try {
      const { count } = await onBulkMarkAllPending();
      toast.success(
        T(lang, `✅ ${count} students marked Pending!`, `✅ ${count} மாணவர்கள் Pending ஆனார்கள்!`),
        { id: toastId, duration: 4000 }
      );
    } catch {
      toast.error(T(lang, "Failed. Try again.", "தோல்வி. மீண்டும் முயற்சி."), { id: toastId });
    }
  }, [students, onBulkMarkAllPending, lang]);

  // Mark SELECTED pending students as paid
  const handleMarkSelectedPaid = useCallback(async () => {
    setMarkingSelectedPaid(true);
    const ids = Array.from(selectedPendingIds);
    const toastId = toast.loading(T(lang, `Marking ${ids.length} students as Paid…`, `${ids.length} பேரை Paid பண்றோம்…`));
    try {
      const { count } = await onBulkMarkSelectedPaid(ids);
      toast.success(
        T(lang, `✅ ${count} students marked Paid!`, `✅ ${count} பேர் Paid ஆனார்கள்!`),
        { id: toastId, duration: 4000 }
      );
      setSelectedPendingIds(new Set());
      setShowPendingPanel(false);
    } catch {
      toast.error(T(lang, "Failed. Try again.", "தோல்வி. மீண்டும் முயற்சி."), { id: toastId });
    } finally {
      setMarkingSelectedPaid(false);
      setConfirmMarkSelectedPaid(false);
    }
  }, [selectedPendingIds, onBulkMarkSelectedPaid, lang]);

  // Bulk delete selected students
  const handleBulkDelete = useCallback(async () => {
    setBulkDeleting(true);
    const ids = Array.from(selectedDeleteIds);
    const toastId = toast.loading(T(lang, `Deleting ${ids.length} students…`, `${ids.length} மாணவர்களை நீக்குகிறோம்…`));
    try {
      for (const id of ids) {
        await onDeleteStudent(id);
      }
      toast.success(
        T(lang, `✅ ${ids.length} students deleted!`, `✅ ${ids.length} மாணவர்கள் நீக்கப்பட்டனர்!`),
        { id: toastId, duration: 4000 }
      );
      setSelectedDeleteIds(new Set());
      setShowDeletePanel(false);
      setConfirmBulkDelete(false);
      setBulkDeleteText("");
    } catch {
      toast.error(T(lang, "Delete failed. Try again.", "நீக்கல் தோல்வி. மீண்டும் முயற்சி."), { id: toastId });
    } finally {
      setBulkDeleting(false);
    }
  }, [selectedDeleteIds, onDeleteStudent, lang]);

  // Real-time payment update with toast + flash
  const handlePaymentUpdate = useCallback(async (student: Student, status: PaymentStatus) => {
    setProcessingId(student.id);
    const statusLabel = status === "paid" ? "✅ Paid" : status === "pending" ? "⏳ Pending" : "⚠️ Late";
    const toastId = toast.loading(`Updating ${student.full_name}...`);
    try {
      await onUpdatePayment(student.id, status);
      flashRow(student.id);
      toast.success(`${student.full_name} → ${statusLabel}`, {
        id: toastId,
        description: new Date().toLocaleTimeString(),
        duration: 3000,
      });
    } catch {
      toast.error("Update failed. Try again.", { id: toastId });
    } finally {
      setProcessingId(null);
    }
  }, [onUpdatePayment, flashRow]);

  // Real-time announcement add with toast
  const handleAddAnnouncement = useCallback(async () => {
    if (!annTitle.trim() || !annMsg.trim()) {
      toast.error("Title and message required!");
      return;
    }
    const toastId = toast.loading("Posting announcement...");
    try {
      await onAddAnnouncement(annTitle, annMsg, annUrgent);
      setAnnTitle(""); setAnnMsg(""); setAnnUrgent(false);
      toast.success(annUrgent ? "🚨 Urgent announcement posted!" : "📢 Announcement posted!", {
        id: toastId, duration: 3000,
      });
    } catch {
      toast.error("Failed to post. Try again.", { id: toastId });
    }
  }, [annTitle, annMsg, annUrgent, onAddAnnouncement]);

  // Real-time announcement delete with toast
  const handleDeleteAnnouncement = useCallback(async (id: string, title: string) => {
    const toastId = toast.loading("Deleting...");
    try {
      await onDeleteAnnouncement(id);
      toast.success(`"${title}" deleted`, { id: toastId, duration: 2000 });
    } catch {
      toast.error("Delete failed.", { id: toastId });
    }
  }, [onDeleteAnnouncement]);
  const [newStudent, setNewStudent] = useState({
    full_name: "", address: "", dob: "", nic: "", email: "",
    school_id: "", batch: "2026" as Batch, stream: "Mathematics" as Stream,
    student_phone: "", parent_name: "", parent_phone: "", gender: "",
  });

  useState(() => {
    supabase.auth.getUser().then(({ data }) => setAdminEmail(data.user?.email ?? null));
  });

  const isAddLetterRequired = newStudent.batch === "2028" || newStudent.batch === "2029";

  const filtered = useMemo(() => students.filter(s => {
    if (search && !s.full_name.toLowerCase().includes(search.toLowerCase()) && !s.auto_id.toLowerCase().includes(search.toLowerCase())) return false;
    if (batchFilter !== "all" && s.batch !== batchFilter) return false;
    if (streamFilter !== "all" && s.stream !== streamFilter) return false;
    if (statusFilter !== "all" && s.payment_status !== statusFilter) return false;
    return true;
  }), [students, search, batchFilter, streamFilter, statusFilter]);

  const stats = useMemo(() => {
    const paid = students.filter(s => s.payment_status === "paid").length;
    const pending = students.filter(s => s.payment_status === "pending").length;
    const late = students.filter(s => s.payment_status === "late").length;
    return { total: students.length, paid, pending, late, income: paid * 540 };
  }, [students]);

  const yourStats = useMemo(() => {
    const mine = students.filter(s => (s as any).payment_marked_by === adminEmail && s.payment_status === "paid");
    return { paid: mine.length, income: mine.length * 540 };
  }, [students, adminEmail]);

  // All admins collections grouped by payment_marked_by
  const allAdminsStats = useMemo(() => {
    const paidStudents = students.filter(s => s.payment_status === "paid" && (s as any).payment_marked_by);
    const map: Record<string, { paid: number; income: number }> = {};
    for (const s of paidStudents) {
      const email = (s as any).payment_marked_by as string;
      if (!map[email]) map[email] = { paid: 0, income: 0 };
      map[email].paid += 1;
      map[email].income += 540;
    }
    return Object.entries(map).sort((a, b) => b[1].paid - a[1].paid);
  }, [students]);

  const handleAddStudent = async () => {
    const checks: [string, string][] = [
      [newStudent.full_name.trim(), T(lang, "Full name is required", "பெயர் தேவை")],
      [newStudent.student_phone.trim(), T(lang, "Student phone is required", "தொலைபேசி தேவை")],
      [newStudent.nic.trim(), T(lang, "NIC is required", "NIC தேவை")],
      [newStudent.dob.trim(), T(lang, "Date of Birth is required", "பிறந்த தேதி தேவை")],
      [newStudent.address.trim(), T(lang, "Address is required", "முகவரி தேவை")],
      [newStudent.school_id.trim(), T(lang, "School ID is required", "பள்ளி ID தேவை")],
      [newStudent.email.trim(), T(lang, "Email is required", "மின்னஞ்சல் தேவை")],
      [newStudent.parent_name.trim(), T(lang, "Parent name is required", "பெற்றோர் பெயர் தேவை")],
      [newStudent.parent_phone.trim(), T(lang, "Parent phone is required", "பெற்றோர் தொலைபேசி தேவை")],
    ];
    for (const [val, msg] of checks) { if (!val) { setAddError(msg); return; } }
    if (isAddLetterRequired && !addLetterFile) {
      setAddError(T(lang, "Permission letter required for 2028/2029", "2028/2029 batch-க்கு கடிதம் தேவை"));
      return;
    }
    setAddError("");

    const { data: existing } = await supabase.from("students").select("id").ilike("email", newStudent.email.trim()).maybeSingle();
    if (existing) { setAddError(T(lang, "Email already registered!", "இந்த email ஏற்கனவே பதிவு ஆச்சு!")); return; }

    const result = await onAddStudent(newStudent);
    if (result?.error) {
      setAddError(result.error.message?.includes("duplicate")
        ? T(lang, "Email already registered!", "இந்த email ஏற்கனவே பதிவு ஆச்சு!")
        : result.error.message);
      return;
    }

    if (addLetterFile && result?.data?.id) {
      const ext = addLetterFile.name.split(".").pop();
      const { data: uploadData } = await supabase.storage.from("student-documents").upload(`permission-letters/admin_${result.data.id}.${ext}`, addLetterFile, { upsert: true });
      if (uploadData) await supabase.from("students").update({ permission_letter_url: uploadData.path }).eq("id", result.data.id);
    }

    setAddOpen(false);
    setAddLetterFile(null);
    setNewStudent({ full_name: "", address: "", dob: "", nic: "", email: "", school_id: "", batch: "2026", stream: "Mathematics", student_phone: "", parent_name: "", parent_phone: "", gender: "" });
  };

  const handleAddStudentAnnouncement_removed = null; // replaced by useCallback above

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="pb-20 px-3 pt-3 max-w-7xl mx-auto space-y-3">

      {/* Month + Clock */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl px-4 py-3 flex items-center justify-between border border-primary/20">
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
            {T(lang, "Current Month", "தற்போதைய மாதம்")}
          </p>
          <p className="text-sm font-bold text-foreground">
            {new Date().toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", { month: "long", year: "numeric" })}
          </p>
        </div>
        <LiveClock />
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <StatsCard title={T(lang, "Total", "மொத்தம்")} value={stats.total} icon={Users} delay={0} />
        <StatsCard title={T(lang, "Paid", "செலுத்தியது")} value={stats.paid} icon={CheckCircle} variant="success" delay={0.05} />
        <StatsCard title={T(lang, "Pending", "நிலுவை")} value={stats.pending} icon={AlertTriangle} variant="destructive" delay={0.1} />
        <StatsCard title={T(lang, "Late", "தாமதம்")} value={stats.late} icon={AlertTriangle} variant="warning" delay={0.15} />
        <div className="col-span-2 sm:col-span-1">
          <StatsCard title={T(lang, "Income", "வருமானம்")} value={`Rs. ${stats.income.toLocaleString()}`} icon={DollarSign} delay={0.2} />
        </div>
      </div>

      {/* All Admins Collections - Real-time */}
      <div className="space-y-2">
        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide px-1">
          {T(lang, "Admin Collections", "அட்மின் வசூல்")}
        </p>
        {allAdminsStats.length === 0 ? (
          <div className="glass-card rounded-2xl px-4 py-3 text-xs text-muted-foreground text-center border border-border/40">
            {T(lang, "No collections yet", "இன்னும் வசூல் இல்லை")}
          </div>
        ) : (
          allAdminsStats.map(([email, s], i) => {
            const isMe = email === adminEmail;
            return (
              <motion.div
                key={email}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.05 }}
                className={`glass-card rounded-2xl px-4 py-3 flex items-center gap-3 border transition-colors ${isMe ? "border-primary/40 cursor-pointer hover:border-primary/60 active:scale-[0.99]" : "border-border/30"}`}
                onClick={isMe ? () => setShowMyPaid(true) : undefined}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base flex-shrink-0 ${isMe ? "bg-primary/20" : "bg-muted/40"}`}>
                  {isMe ? "👤" : "🧑‍💼"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide truncate">
                    {isMe ? T(lang, "Your Collections", "உங்கள் வசூல்") : T(lang, "Admin", "அட்மின்")}
                    <span className={`ml-1 normal-case ${isMe ? "text-primary" : "text-foreground/70"}`}>— {email}</span>
                  </p>
                  <p className="text-xs font-semibold text-foreground mt-0.5">
                    {T(lang, "Paid", "செலுத்தியது")}: <span className="text-emerald-500">{s.paid}</span>
                    <span className="mx-2 text-muted-foreground">|</span>
                    {T(lang, "Income", "வருமானம்")}: <span className="text-primary">Rs. {s.income.toLocaleString()}</span>
                  </p>
                </div>
                {isMe && <span className="text-xs text-primary/60 flex-shrink-0">▶</span>}
              </motion.div>
            );
          })
        )}
      </div>

            {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
        <TabsList className="glass-card border-border/50 w-full grid grid-cols-5 h-10">
          <TabsTrigger value="students" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Users className="w-3.5 h-3.5 mr-1 hidden sm:inline" />{T(lang, "Students", "மாணவர்")}
          </TabsTrigger>
          <TabsTrigger value="announcements" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Megaphone className="w-3.5 h-3.5 mr-1 hidden sm:inline" />{T(lang, "Posts", "அறிவிப்பு")}
          </TabsTrigger>
          <TabsTrigger value="reports" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <FileDown className="w-3.5 h-3.5 mr-1 hidden sm:inline" />{T(lang, "Reports", "அறிக்கை")}
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <ClipboardList className="w-3.5 h-3.5 mr-1 hidden sm:inline" />{T(lang, "Activity", "வரலாறு")}
          </TabsTrigger>
          <TabsTrigger value="chat" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground relative">
            <MessageCircle className="w-3.5 h-3.5 mr-1 hidden sm:inline" />{T(lang, "Chat", "Chat")}
            {Object.values(unreadMap).reduce((a, b) => a + b, 0) > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center px-1">
                {Object.values(unreadMap).reduce((a, b) => a + b, 0) > 99 ? "99+" : Object.values(unreadMap).reduce((a, b) => a + b, 0)}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Mark All Pending button — below tabs, right aligned next to Log */}
        <div className="flex justify-end -mt-1 mb-1 gap-2">
          {/* Delete Students button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.04 }}
            onClick={() => { setSelectedDeleteIds(new Set()); setDeleteBatchFilter("all"); setDeleteStreamFilter("all"); setDeleteStatusFilter("all"); setShowDeletePanel(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs text-white shadow-lg"
            style={{
              background: "linear-gradient(135deg, #ef4444, #b91c1c)",
              boxShadow: "0 4px 16px rgba(239,68,68,0.4)",
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {T(lang, "Delete Students", "மாணவர் நீக்கு")}
          </motion.button>
          {/* View Pending Students button */}
          {students.filter(s => s.payment_status === "pending").length > 0 && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.04 }}
              onClick={() => { setSelectedPendingIds(new Set()); setShowPendingPanel(true); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs text-white shadow-lg"
              style={{
                background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
                boxShadow: "0 4px 16px rgba(59,130,246,0.4)",
              }}
            >
              <Users className="w-3.5 h-3.5" />
              {T(lang, "Pending Students", "Pending மாணவர்கள்")}
              <span className="ml-0.5 bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                {students.filter(s => s.payment_status === "pending").length}
              </span>
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.04 }}
            onClick={() => { setMarkAllPendingText(""); setConfirmMarkAllPending(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs text-white shadow-lg"
            style={{
              background: "linear-gradient(135deg, #f59e0b, #d97706)",
              boxShadow: "0 4px 16px rgba(245,158,11,0.4)",
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {T(lang, "Mark All Pending", "எல்லாரையும் Pending பண்ணு")}
            {students.filter(s => s.payment_status !== "pending").length > 0 && (
              <span className="ml-0.5 bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                {students.filter(s => s.payment_status !== "pending").length}
              </span>
            )}
          </motion.button>
        </div>

        {/* STUDENTS */}
        <TabsContent value="students" className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder={T(lang, "Search name or ID...", "பெயர் அல்லது ID...")} value={search}
                onChange={e => setSearch(e.target.value)} className="pl-10 h-10 bg-secondary text-sm" />
            </div>
            <Button variant="outline" size="icon" className={`h-10 w-10 flex-shrink-0 ${showFilters ? "border-primary text-primary" : ""}`}
              onClick={() => setShowFilters(!showFilters)}>
              <Filter className="w-4 h-4" />
            </Button>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-primary text-primary-foreground h-10 px-3 flex-shrink-0">
                  <Plus className="w-4 h-4" /><span className="hidden sm:inline ml-1">{T(lang, "Add", "சேர்")}</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card border-border max-h-[90vh] overflow-y-auto w-[calc(100vw-2rem)] max-w-lg">
                <DialogHeader><DialogTitle>{T(lang, "Add New Student", "புது மாணவர் சேர்")}</DialogTitle></DialogHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: "full_name", ph: T(lang, "Full Name *", "பெயர் *") },
                    { key: "school_id", ph: T(lang, "School ID *", "பள்ளி ID *") },
                    { key: "nic", ph: "NIC *" },
                    { key: "email", ph: T(lang, "Email *", "மின்னஞ்சல் *"), type: "email" },
                    { key: "dob", ph: T(lang, "DOB *", "பிறந்த தேதி *"), type: "date" },
                    { key: "address", ph: T(lang, "Address *", "முகவரி *") },
                    { key: "student_phone", ph: T(lang, "Student Phone *", "மாணவர் தொலைபேசி *") },
                    { key: "parent_name", ph: T(lang, "Parent Name *", "பெற்றோர் பெயர் *") },
                    { key: "parent_phone", ph: T(lang, "Parent Phone *", "பெற்றோர் தொலைபேசி *") },
                  ].map(({ key, ph, type }) => (
                    <Input key={key} placeholder={ph} type={type ?? "text"}
                      value={(newStudent as any)[key]}
                      onChange={e => { setNewStudent(p => ({ ...p, [key]: e.target.value })); setAddError(""); }}
                      className="bg-secondary h-10 text-sm" />
                  ))}
                  <Select value={newStudent.batch} onValueChange={v => setNewStudent(p => ({ ...p, batch: v as Batch }))}>
                    <SelectTrigger className="bg-secondary h-10 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{["2026","2027","2028","2029"].map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={newStudent.stream} onValueChange={v => setNewStudent(p => ({ ...p, stream: v as Stream }))}>
                    <SelectTrigger className="bg-secondary h-10 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{["Mathematics","Bio Science","Commerce","Arts"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={newStudent.gender} onValueChange={v => setNewStudent(p => ({ ...p, gender: v }))}>
                    <SelectTrigger className="bg-secondary h-10 text-sm"><SelectValue placeholder={T(lang, "Gender *", "பாலினம் *")} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">{T(lang, "Male", "ஆண்")}</SelectItem>
                      <SelectItem value="female">{T(lang, "Female", "பெண்")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className={`mt-2 rounded-xl border-2 border-dashed p-3 text-center space-y-2 ${isAddLetterRequired ? "border-primary/50" : "border-border"}`}>
                  <p className="text-sm font-medium text-foreground flex items-center justify-center gap-2">
                    <FileText className="w-4 h-4 text-primary" />
                    {T(lang, "Permission Letter", "அனுமதி கடிதம்")} {isAddLetterRequired ? <span className="text-destructive">*</span> : <span className="text-xs text-muted-foreground">(Optional)</span>}
                  </p>
                  {addLetterFile ? (
                    <div className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2">
                      <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                      <span className="flex-1 truncate text-xs text-left">{addLetterFile.name}</span>
                      <button onClick={() => setAddLetterFile(null)} className="text-muted-foreground hover:text-destructive"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
                        onChange={e => { const f = e.target.files?.[0]; if (f) { setAddLetterFile(f); setAddError(""); } }} />
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-sm font-medium transition-colors">
                        <Upload className="w-4 h-4" /> {T(lang, "Choose File", "கோப்பு தேர்ந்தெடு")}
                      </div>
                    </label>
                  )}
                </div>
                {addError && <p className="text-xs text-destructive">{addError}</p>}
                <Button onClick={handleAddStudent} className="w-full gradient-primary text-primary-foreground h-11 rounded-xl mt-1">
                  {T(lang, "Add Student", "மாணவரை சேர்")}
                </Button>
              </DialogContent>
            </Dialog>
          </div>

          {/* Collapsible Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="grid grid-cols-3 gap-2 pb-1">
                  <Select value={batchFilter} onValueChange={setBatchFilter}>
                    <SelectTrigger className="h-9 bg-secondary text-xs"><SelectValue placeholder="Batch" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{T(lang, "All Batches", "எல்லா Batch")}</SelectItem>
                      {["2026","2027","2028","2029"].map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={streamFilter} onValueChange={setStreamFilter}>
                    <SelectTrigger className="h-9 bg-secondary text-xs"><SelectValue placeholder="Stream" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{T(lang, "All Streams", "எல்லா Stream")}</SelectItem>
                      {["Mathematics","Bio Science","Commerce","Arts"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 bg-secondary text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{T(lang, "All Status", "எல்லா நிலை")}</SelectItem>
                      <SelectItem value="paid">{T(lang, "Paid", "செலுத்தியது")}</SelectItem>
                      <SelectItem value="pending">{T(lang, "Pending", "நிலுவை")}</SelectItem>
                      <SelectItem value="late">{T(lang, "Late", "தாமதம்")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    {["ID", T(lang,"Name","பெயர்"), T(lang,"Batch","Batch"), T(lang,"Stream","Stream"), T(lang,"Payment","கட்டணம்"), T(lang,"Status","நிலை"), T(lang,"Actions","செயல்")].map(h => (
                      <th key={h} className="text-left p-3 font-semibold text-muted-foreground text-xs uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s, i) => (
                    <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                      className="border-b border-border/40 hover:bg-secondary/30 transition-colors"
                      style={{ background: flashId === s.id ? "rgba(34,197,94,0.12)" : undefined, transition: "background 0.5s" }}>
                      <td className="p-3 font-mono text-xs text-muted-foreground">{s.auto_id}</td>
                      <td className="p-3 cursor-pointer" onClick={() => navigate(`/student/${s.id}`)}>
                        <div className="flex items-center gap-2">
                          <StudentAvatar name={s.full_name} photoUrl={s.profile_photo_url} studentId={s.id} canUpload={false} size="sm" />
                          <span className="font-medium text-foreground hover:text-primary transition-colors">{s.full_name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{s.batch}</td>
                      <td className="p-3 text-muted-foreground text-xs">{s.stream}</td>
                      <td className="p-3"><StatusBadge status={s.payment_status} /></td>
                      <td className="p-3">
                        <span className={`text-xs font-semibold ${s.account_status === "active" ? "text-emerald-540" : "text-destructive"}`}>{s.account_status}</span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1">
                          <Select value={s.payment_status} onValueChange={v => setConfirmPayment({ student: s, status: v as PaymentStatus })}>
                            <SelectTrigger className="h-7 w-20 text-xs bg-secondary"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="late">Late</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button variant="ghost" size="icon" className="h-7 w-7 relative" onClick={() => { setChatStudent(s); setActiveTab("chat"); }}>
                            <MessageCircle className="w-3.5 h-3.5 text-primary" />
                            {(unreadMap[s.id] ?? 0) > 0 && (
                              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                                {unreadMap[s.id] > 9 ? "9+" : unreadMap[s.id]}
                              </span>
                            )}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setConfirmEdit(s)}><Pencil className="w-3.5 h-3.5 text-primary" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setConfirmBlock(s)}>
                            {s.account_status === "active" ? <ShieldAlert className="w-3.5 h-3.5 text-amber-540" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-540" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setConfirmDelete(s)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-border/40">
              {filtered.map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="p-3 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div onClick={() => navigate(`/student/${s.id}`)} className="cursor-pointer flex-shrink-0">
                      <StudentAvatar name={s.full_name} photoUrl={s.profile_photo_url} studentId={s.id} canUpload={false} size="sm" />
                    </div>
                    <div className="flex-1 min-w-0" onClick={() => navigate(`/student/${s.id}`)}>
                      <p className="font-semibold text-foreground text-sm leading-tight truncate">{s.full_name}</p>
                      <p className="text-xs font-mono text-muted-foreground">{s.auto_id}</p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded-full text-muted-foreground">{s.batch}</span>
                        <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded-full text-muted-foreground">{s.stream}</span>
                        <StatusBadge status={s.payment_status} />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 flex-shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7 relative" onClick={() => { setChatStudent(s); setActiveTab("chat"); }}>
                        <MessageCircle className="w-3.5 h-3.5 text-primary" />
                        {(unreadMap[s.id] ?? 0) > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                            {unreadMap[s.id] > 9 ? "9+" : unreadMap[s.id]}
                          </span>
                        )}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setConfirmEdit(s)}><Pencil className="w-3.5 h-3.5 text-primary" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setConfirmBlock(s)}>
                        {s.account_status === "active" ? <ShieldAlert className="w-3.5 h-3.5 text-amber-540" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-540" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setConfirmDelete(s)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                  <Select value={s.payment_status} onValueChange={v => setConfirmPayment({ student: s, status: v as PaymentStatus })}>
                    <SelectTrigger className="h-8 text-xs bg-secondary border-border w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="paid">✓ {T(lang,"Paid","செலுத்தியது")}</SelectItem>
                      <SelectItem value="pending">⏳ {T(lang,"Pending","நிலுவை")}</SelectItem>
                      <SelectItem value="late">⚠ {T(lang,"Late","தாமதம்")}</SelectItem>
                    </SelectContent>
                  </Select>
                </motion.div>
              ))}
            </div>

            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm">
                {T(lang, "No students found", "மாணவர்கள் கிடைக்கவில்லை")}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ANNOUNCEMENTS */}
        <TabsContent value="announcements" className="space-y-4">

          {/* ── COMPOSER CARD ── */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl overflow-hidden border border-border shadow-lg"
            style={{ background: "linear-gradient(145deg, var(--card) 0%, var(--secondary) 100%)" }}
          >
            {/* Composer Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border/60"
              style={{ background: annUrgent ? "linear-gradient(90deg, rgba(245,158,11,0.12), rgba(239,68,68,0.08))" : "linear-gradient(90deg, rgba(99,102,241,0.10), rgba(139,92,246,0.06))" }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                style={{ background: annUrgent ? "linear-gradient(135deg,#f59e0b,#ef4444)" : "linear-gradient(135deg,#6366f1,#8b5cf6)", boxShadow: annUrgent ? "0 4px 12px rgba(245,158,11,0.4)" : "0 4px 12px rgba(99,102,241,0.35)" }}>
                {annUrgent ? "🚨" : "📢"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-foreground leading-tight">
                  {annUrgent ? T(lang, "Urgent Broadcast", "அவசர அறிவிப்பு") : T(lang, "New Announcement", "புது அறிவிப்பு")}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {T(lang, "All students will be notified instantly", "எல்லா மாணவர்களுக்கும் உடனே தெரியும்")}
                </p>
              </div>
              {/* Urgent Toggle pill */}
              <button
                onClick={() => setAnnUrgent(!annUrgent)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all flex-shrink-0"
                style={annUrgent
                  ? { background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444" }
                  : { background: "var(--secondary)", border: "1px solid var(--border)", color: "var(--muted-foreground)" }}
              >
                {annUrgent ? "🔴" : "⚪"} {T(lang, "Urgent", "அவசரம்")}
              </button>
            </div>

            {/* Title Input */}
            <div className="px-4 pt-3">
              <Input
                placeholder={T(lang, "Announcement title…", "அறிவிப்பு தலைப்பு…")}
                value={annTitle}
                onChange={e => setAnnTitle(e.target.value)}
                className="border-0 border-b border-border/50 rounded-none bg-transparent px-0 text-base font-semibold placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:border-primary/60 h-11"
              />
            </div>

            {/* Message Textarea */}
            <div className="px-4 pt-2 pb-3 relative">
              <Textarea
                placeholder={T(lang, "Write your message here… students will see this in their dashboard.", "உங்கள் செய்தியை இங்கே எழுதுங்கள்… மாணவர்கள் தங்கள் dashboard-ல் பார்ப்பார்கள்.")}
                value={annMsg}
                onChange={e => setAnnMsg(e.target.value)}
                className="border-0 bg-transparent px-0 text-sm resize-none focus-visible:ring-0 placeholder:text-muted-foreground/50 min-h-[80px]"
                rows={3}
              />
              {/* char count */}
              {annMsg.length > 0 && (
                <span className="absolute bottom-4 right-4 text-[10px] text-muted-foreground/50 font-mono">
                  {annMsg.length}
                </span>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/40"
              style={{ background: "var(--secondary)" }}>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Zap className="w-3 h-3 text-primary" />
                {T(lang, "Real-time delivery", "நிகழ்நேர வழங்கல்")}
              </div>
              <Button
                onClick={handleAddAnnouncement}
                disabled={!annTitle.trim() || !annMsg.trim()}
                className="h-9 px-5 text-sm font-bold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                style={annUrgent
                  ? { background: "linear-gradient(135deg,#f59e0b,#ef4444)", color: "#fff", boxShadow: "0 4px 14px rgba(245,158,11,0.4)" }
                  : { background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", boxShadow: "0 4px 14px rgba(99,102,241,0.35)" }}
              >
                <Megaphone className="w-3.5 h-3.5 mr-1.5" />
                {T(lang, "Broadcast", "அனுப்பு")}
              </Button>
            </div>
          </motion.div>

          {/* ── ANNOUNCEMENTS LIST ── */}
          <div className="space-y-0">
            {/* Header row */}
            {announcements.length > 0 && (
              <div className="flex items-center justify-between px-1 pb-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {T(lang, "Posted", "அனுப்பியவை")} · {announcements.length}
                </p>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-muted-foreground">{T(lang, "Live", "நேரடி")}</span>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {announcements.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -12, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 24 }}
                  className="group relative rounded-2xl overflow-hidden border transition-all"
                  style={a.urgent
                    ? { borderColor: "rgba(239,68,68,0.35)", background: "linear-gradient(135deg, rgba(239,68,68,0.06) 0%, var(--card) 50%)" }
                    : { borderColor: "var(--border)", background: "var(--card)" }}
                >
                  {/* Urgent left bar */}
                  {a.urgent && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
                      style={{ background: "linear-gradient(180deg, #f59e0b, #ef4444)" }} />
                  )}

                  <div className="flex items-start gap-3 p-4" style={a.urgent ? { paddingLeft: "1.25rem" } : {}}>
                    {/* Icon */}
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm flex-shrink-0 mt-0.5"
                      style={a.urgent
                        ? { background: "linear-gradient(135deg,rgba(245,158,11,0.2),rgba(239,68,68,0.2))", border: "1px solid rgba(239,68,68,0.25)" }
                        : { background: "linear-gradient(135deg,rgba(99,102,241,0.12),rgba(139,92,246,0.08))", border: "1px solid rgba(99,102,241,0.2)" }}>
                      {a.urgent ? "🚨" : "📢"}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className="font-bold text-foreground text-sm leading-tight">{a.title}</h4>
                        {a.urgent && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wide"
                            style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.25)" }}>
                            🔴 {T(lang, "URGENT", "அவசரம்")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{a.message}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-[10px] text-muted-foreground/50">
                          {new Date(a.created_at).toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="text-[10px] text-muted-foreground/40">·</span>
                        <span className="text-[10px] font-medium" style={{ color: a.urgent ? "#f59e0b" : "#6366f1" }}>
                          {students.length} {T(lang, "students", "மாணவர்கள்")}
                        </span>
                      </div>
                    </div>

                    {/* Delete button — shows on hover */}
                    <button
                      onClick={() => handleDeleteAnnouncement(a.id, a.title)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))}

              {/* Empty state */}
              {announcements.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-16 gap-3"
                >
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                    style={{ background: "linear-gradient(135deg,rgba(99,102,241,0.12),rgba(139,92,246,0.08))", border: "1px solid rgba(99,102,241,0.2)" }}>
                    📭
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">{T(lang, "Nothing posted yet", "இன்னும் ஒன்றும் இல்லை")}</p>
                    <p className="text-xs text-muted-foreground mt-1">{T(lang, "Your announcements will appear here", "உங்கள் அறிவிப்புகள் இங்கே தெரியும்")}</p>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* REPORTS */}
        <TabsContent value="reports">
          <ReportsTab students={students} paymentHistory={paymentHistory} />
        </TabsContent>

        {/* ACTIVITY FEED */}
        <TabsContent value="audit">
          {(() => {
            // ── helpers ──────────────────────────────────────────────────
            const actionMeta = (action: string, details: string) => {
              const a = action.toLowerCase();
              const d = details.toLowerCase();
              if (a.includes("payment") && d.includes("paid"))
                return { emoji: "💰", label: T(lang,"Payment Received","கட்டணம் பெறப்பட்டது"), color: "#22c55e", bg: "rgba(34,197,94,0.10)", border: "rgba(34,197,94,0.25)" };
              if (a.includes("payment") && d.includes("pending"))
                return { emoji: "⏳", label: T(lang,"Marked Pending","Pending ஆனது"), color: "#f59e0b", bg: "rgba(245,158,11,0.10)", border: "rgba(245,158,11,0.25)" };
              if (a.includes("payment") && d.includes("late"))
                return { emoji: "⚠️", label: T(lang,"Marked Late","தாமதம் குறிக்கப்பட்டது"), color: "#ef4444", bg: "rgba(239,68,68,0.10)", border: "rgba(239,68,68,0.25)" };
              if (a.includes("bulk") && d.includes("paid"))
                return { emoji: "💳", label: T(lang,"Bulk Paid","பல பேர் Paid"), color: "#22c55e", bg: "rgba(34,197,94,0.10)", border: "rgba(34,197,94,0.25)" };
              if (a.includes("bulk") && d.includes("pending"))
                return { emoji: "🔄", label: T(lang,"Bulk Reset","பல பேர் Reset"), color: "#6366f1", bg: "rgba(99,102,241,0.10)", border: "rgba(99,102,241,0.25)" };
              if (a.includes("student added") || a.includes("student add"))
                return { emoji: "🎓", label: T(lang,"Student Added","புது மாணவர்"), color: "#3b82f6", bg: "rgba(59,130,246,0.10)", border: "rgba(59,130,246,0.25)" };
              if (a.includes("student deleted") || a.includes("student delete"))
                return { emoji: "🗑️", label: T(lang,"Student Removed","மாணவர் நீக்கப்பட்டார்"), color: "#ef4444", bg: "rgba(239,68,68,0.10)", border: "rgba(239,68,68,0.25)" };
              if (a.includes("student updated") || a.includes("updated"))
                return { emoji: "✏️", label: T(lang,"Profile Updated","விவரம் மாற்றப்பட்டது"), color: "#8b5cf6", bg: "rgba(139,92,246,0.10)", border: "rgba(139,92,246,0.25)" };
              if (a.includes("account status") && d.includes("blocked"))
                return { emoji: "🚫", label: T(lang,"Account Blocked","கணக்கு தடுக்கப்பட்டது"), color: "#ef4444", bg: "rgba(239,68,68,0.10)", border: "rgba(239,68,68,0.25)" };
              if (a.includes("account status") && d.includes("active"))
                return { emoji: "✅", label: T(lang,"Account Unblocked","கணக்கு திறக்கப்பட்டது"), color: "#22c55e", bg: "rgba(34,197,94,0.10)", border: "rgba(34,197,94,0.25)" };
              if (a.includes("announcement") && d.includes("created"))
                return { emoji: "📢", label: T(lang,"Announcement Posted","அறிவிப்பு அனுப்பப்பட்டது"), color: "#6366f1", bg: "rgba(99,102,241,0.10)", border: "rgba(99,102,241,0.25)" };
              if (a.includes("announcement") && d.includes("deleted"))
                return { emoji: "🗑️", label: T(lang,"Announcement Deleted","அறிவிப்பு நீக்கப்பட்டது"), color: "#94a3b8", bg: "rgba(148,163,184,0.10)", border: "rgba(148,163,184,0.25)" };
              if (a.includes("login") || a.includes("sign in"))
                return { emoji: "🔑", label: T(lang,"Admin Login","Admin உள்நுழைவு"), color: "#0ea5e9", bg: "rgba(14,165,233,0.10)", border: "rgba(14,165,233,0.25)" };
              return { emoji: "📋", label: action, color: "#64748b", bg: "rgba(100,116,139,0.10)", border: "rgba(100,116,139,0.25)" };
            };

            const fmtTime = (iso: string) => {
              const d = new Date(iso);
              const now = new Date();
              const diffMs = now.getTime() - d.getTime();
              const diffMin = Math.floor(diffMs / 60000);
              const diffHr = Math.floor(diffMin / 60);
              const diffDay = Math.floor(diffHr / 24);
              if (diffMin < 1) return T(lang, "Just now", "இப்போது");
              if (diffMin < 60) return T(lang, `${diffMin}m ago`, `${diffMin} நிமிடம் முன்`);
              if (diffHr < 24) return T(lang, `${diffHr}h ago`, `${diffHr} மணி முன்`);
              if (diffDay < 7) return T(lang, `${diffDay}d ago`, `${diffDay} நாள் முன்`);
              return d.toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short" });
            };

            // Group by date
            const grouped: Record<string, typeof audit> = {};
            audit.forEach(a => {
              const dateKey = new Date(a.created_at).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
              if (!grouped[dateKey]) grouped[dateKey] = [];
              grouped[dateKey].push(a);
            });

            const todayKey = new Date().toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });

            return (
              <div className="space-y-3">
                {/* Header Stats Bar */}
                <div className="rounded-2xl overflow-hidden border border-border"
                  style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.05) 100%)" }}>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                        style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", boxShadow: "0 4px 12px rgba(99,102,241,0.35)" }}>
                        ⚡
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">{T(lang, "Activity Feed", "செயல் வரலாறு")}</p>
                        <p className="text-[10px] text-muted-foreground">{T(lang, "Every action tracked in real-time", "எல்லா செயல்களும் நேரடியாக பதிவு")}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {[
                        { label: T(lang,"Total","மொத்தம்"), val: audit.length, color: "#6366f1" },
                        { label: T(lang,"Today","இன்று"), val: audit.filter(a => new Date(a.created_at).toDateString() === new Date().toDateString()).length, color: "#22c55e" },
                      ].map(s => (
                        <div key={s.label} className="text-center">
                          <p className="text-base font-black" style={{ color: s.color }}>{s.val}</p>
                          <p className="text-[9px] text-muted-foreground uppercase tracking-wide">{s.label}</p>
                        </div>
                      ))}
                      <div className="flex items-center gap-1 px-2 py-1 rounded-full"
                        style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[9px] font-bold text-emerald-600">LIVE</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick filter pills */}
                  <div className="flex gap-1.5 px-4 pb-3 flex-wrap">
                    {[
                      { key: "all", emoji: "🌐", label: T(lang,"All","எல்லாம்") },
                      { key: "payment", emoji: "💰", label: T(lang,"Payments","கட்டணம்") },
                      { key: "student", emoji: "🎓", label: T(lang,"Students","மாணவர்") },
                      { key: "announcement", emoji: "📢", label: T(lang,"Posts","அறிவிப்பு") },
                      { key: "account", emoji: "🔐", label: T(lang,"Accounts","கணக்கு") },
                    ].map(f => {
                      const isActive = (typeof window !== "undefined" && (window as any).__auditFilter__ === f.key) || f.key === "all";
                      return (
                        <button
                          key={f.key}
                          onClick={() => {
                            (window as any).__auditFilter__ = f.key;
                            // force re-render via harmless state trick — noop
                          }}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all"
                          style={{ background: "var(--secondary)", border: "1px solid var(--border)", color: "var(--muted-foreground)" }}
                        >
                          {f.emoji} {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Timeline */}
                <div className="rounded-2xl border border-border overflow-hidden" style={{ background: "var(--card)" }}>
                  <div className="max-h-[calc(100vh-380px)] min-h-[320px] overflow-y-auto">
                    {audit.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 gap-3">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                          style={{ background: "rgba(99,102,241,0.10)", border: "1px solid rgba(99,102,241,0.2)" }}>📭</div>
                        <p className="text-sm font-semibold text-foreground">{T(lang, "No activity yet", "இன்னும் செயல்கள் இல்லை")}</p>
                        <p className="text-xs text-muted-foreground">{T(lang, "Actions will appear here", "செயல்கள் இங்கே தெரியும்")}</p>
                      </div>
                    ) : (
                      Object.entries(grouped).map(([dateKey, entries], gi) => (
                        <div key={dateKey}>
                          {/* Date separator */}
                          <div className="flex items-center gap-3 px-4 py-2 sticky top-0 z-10"
                            style={{ background: "var(--secondary)", borderBottom: "1px solid var(--border)" }}>
                            <span className="text-[10px] font-black uppercase tracking-widest"
                              style={{ color: dateKey === todayKey ? "#6366f1" : "var(--muted-foreground)" }}>
                              {dateKey === todayKey ? `✨ ${T(lang,"Today","இன்று")}` : dateKey}
                            </span>
                            <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                            <span className="text-[9px] text-muted-foreground/60 font-mono">{entries.length}</span>
                          </div>

                          {/* Entries */}
                          {entries.map((a, i) => {
                            const meta = actionMeta(a.action, a.details);
                            return (
                              <motion.div
                                key={a.id}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                                className="flex items-start gap-3 px-4 py-3 border-b border-border/30 hover:bg-secondary/40 transition-colors group"
                              >
                                {/* Timeline line + icon */}
                                <div className="flex flex-col items-center flex-shrink-0" style={{ marginTop: 2 }}>
                                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-sm flex-shrink-0"
                                    style={{ background: meta.bg, border: `1px solid ${meta.border}` }}>
                                    {meta.emoji}
                                  </div>
                                  {i < entries.length - 1 && (
                                    <div className="w-px flex-1 mt-1" style={{ background: "var(--border)", minHeight: 12 }} />
                                  )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0 pt-0.5">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-md"
                                      style={{ background: meta.bg, color: meta.color }}>
                                      {meta.label}
                                    </span>
                                  </div>
                                  <p className="text-xs text-foreground font-medium mt-1 leading-relaxed">{a.details}</p>
                                </div>

                                {/* Time */}
                                <div className="flex-shrink-0 text-right pt-0.5">
                                  <p className="text-[10px] text-muted-foreground/60 font-mono whitespace-nowrap">
                                    {fmtTime(a.created_at)}
                                  </p>
                                  <p className="text-[9px] text-muted-foreground/40 mt-0.5">
                                    {new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                  </p>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </TabsContent>

        {/* ── CHAT TAB ─────────────────────────────────────────────────────── */}
        <TabsContent value="chat">
          <div className="glass-card rounded-2xl overflow-hidden" style={{ height: "calc(100vh - 280px)", minHeight: 480 }}>
            <div className="flex h-full">

              {/* Left: Students list */}
              <div className={`flex flex-col border-r border-border/50 ${chatStudent ? "hidden md:flex md:w-[280px]" : "w-full md:w-[280px]"}`}>
                <div className="p-3 border-b border-border/40 bg-card/50">
                  <p className="font-semibold text-sm text-foreground flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-primary" />
                    {T(lang, "Messages", "செய்திகள்")}
                  </p>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-border/30">
                  {[...students]
                    .sort((a, b) => (lastMsgMap[b.id] ?? 0) - (lastMsgMap[a.id] ?? 0))
                    .map(s => {
                      const unread = unreadMap[s.id] ?? 0;
                      const isActive = chatStudent?.id === s.id;
                      return (
                        <motion.button
                          key={s.id}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setChatStudent(s)}
                          className={`w-full flex items-center gap-3 px-3 py-3 text-left transition-colors ${
                            isActive ? "bg-primary/10 border-l-2 border-primary" : "hover:bg-secondary/60"
                          }`}
                        >
                          {/* Avatar */}
                          <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-white font-bold text-sm">
                              {s.full_name.charAt(0).toUpperCase()}
                            </div>
                            {unread > 0 && (
                              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center px-1">
                                {unread > 9 ? "9+" : unread}
                              </span>
                            )}
                          </div>
                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm truncate ${unread > 0 ? "font-bold text-foreground" : "font-medium text-foreground"}`}>
                              {s.full_name}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate font-mono">{s.auto_id}</p>
                          </div>
                          {/* Stream badge */}
                          <span className="text-[9px] bg-secondary px-1.5 py-0.5 rounded-full text-muted-foreground shrink-0 hidden sm:block">
                            {s.stream.slice(0, 4)}
                          </span>
                        </motion.button>
                      );
                    })}
                  {students.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full py-16 text-muted-foreground gap-2">
                      <Users className="w-8 h-8 opacity-30" />
                      <p className="text-sm">{T(lang, "No students yet", "மாணவர்கள் இல்லை")}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Chat window */}
              <div className={`flex-1 flex flex-col ${chatStudent ? "flex" : "hidden md:flex"}`}>
                {chatStudent && adminUserId ? (
                  <ChatWindow
                    key={chatStudent.id}
                    studentId={chatStudent.id}
                    studentName={chatStudent.full_name}
                    role="admin"
                    userId={adminUserId}
                    lang={lang}
                    floating={false}
                    onClose={() => setChatStudent(null)}
                    onUnreadChange={(sid, count) =>
                      setUnreadMap(prev => ({ ...prev, [sid]: count }))
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground select-none">
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                      <MessageCircle className="w-10 h-10 text-primary/40" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-foreground text-sm">
                        {T(lang, "Select a student to chat", "ஒரு மாணவரை தேர்ந்தெடுங்கள்")}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {T(lang, "Real-time messaging with students", "மாணவர்களுடன் நேரடி chat")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </TabsContent>

      </Tabs>

      {/* My Paid Students Dialog */}
      <Dialog open={showMyPaid} onOpenChange={setShowMyPaid}>
        <DialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <span>👤</span> {T(lang, "Your Paid Students", "நீங்கள் Paid பண்ணியவர்கள்")}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto flex-1 divide-y divide-border/40 mt-2">
            {students.filter(s => (s as any).payment_marked_by === adminEmail && s.payment_status === "paid").length === 0 ? (
              <p className="text-center text-muted-foreground py-8 text-sm">{T(lang, "No paid students yet", "இன்னும் யாரும் paid பண்ணல")}</p>
            ) : (
              students.filter(s => (s as any).payment_marked_by === adminEmail && s.payment_status === "paid").map((s, i) => (
                <div key={s.id} className="flex items-center gap-3 py-2.5 px-1">
                  <span className="text-xs text-muted-foreground w-5 text-right">{i + 1}.</span>
                  <div className="w-7 h-7 rounded-full bg-emerald-540/15 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-emerald-600">{s.full_name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{s.full_name}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">{s.auto_id}</p>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-540 bg-emerald-540/10 px-2 py-0.5 rounded-full">✓ Paid</span>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialogs */}
      <AlertDialog open={!!confirmPayment} onOpenChange={o => { if (!o) setConfirmPayment(null); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">{T(lang,"Change Payment Status?","கட்டண நிலை மாத்தவா?")}</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              <span className="font-semibold text-foreground">{confirmPayment?.student.full_name}</span> →{" "}
              <span className={`font-semibold ${confirmPayment?.status === "paid" ? "text-emerald-540" : confirmPayment?.status === "late" ? "text-amber-540" : "text-destructive"}`}>
                {confirmPayment?.status?.toUpperCase()}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel className="flex-1">{T(lang,"Cancel","ரத்து")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { handlePaymentUpdate(confirmPayment!.student, confirmPayment!.status); setConfirmPayment(null); }}
              className="flex-1 gradient-primary text-primary-foreground">{T(lang,"Confirm","உறுதிப்படுத்து")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmEdit} onOpenChange={o => { if (!o) setConfirmEdit(null); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">{T(lang,"Edit Student?","மாணவரை திருத்தவா?")}</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">{confirmEdit?.full_name}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel className="flex-1">{T(lang,"Cancel","ரத்து")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setEditStudent(confirmEdit); setConfirmEdit(null); }} className="flex-1 gradient-primary text-primary-foreground">{T(lang,"Edit","திருத்து")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmBlock} onOpenChange={o => { if (!o) setConfirmBlock(null); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">
              {confirmBlock?.account_status === "active" ? T(lang,"Block Student?","மாணவரை தடுக்கவா?") : T(lang,"Unblock Student?","தடையை நீக்கவா?")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">{confirmBlock?.full_name}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel className="flex-1">{T(lang,"Cancel","ரத்து")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { onToggleBlock(confirmBlock!.id); setConfirmBlock(null); }}
              className={`flex-1 ${confirmBlock?.account_status === "active" ? "bg-amber-540 text-white" : "bg-emerald-540 text-white"}`}>
              {confirmBlock?.account_status === "active" ? T(lang,"Block","தடு") : T(lang,"Unblock","தடை நீக்கு")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={o => { if (!o) setConfirmDelete(null); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base">{T(lang,"Delete Student?","மாணவரை நீக்கவா?")}</AlertDialogTitle>
            <AlertDialogDescription className="text-sm">{confirmDelete?.full_name} — {T(lang,"Cannot be undone!","மீட்டெடுக்க முடியாது!")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel className="flex-1">{T(lang,"Cancel","ரத்து")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { onDeleteStudent(confirmDelete!.id); setConfirmDelete(null); }} className="flex-1 bg-destructive text-destructive-foreground">
              {T(lang,"Delete","நீக்கு")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EditStudentDialog student={editStudent} open={!!editStudent} onOpenChange={open => { if (!open) setEditStudent(null); }} onSave={onUpdateStudent} />

      {/* ── Confirm Mark All Pending Dialog ──────────────────────────────── */}
      <AlertDialog open={confirmMarkAllPending} onOpenChange={(open) => { setConfirmMarkAllPending(open); if (!open) setMarkAllPendingText(""); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.35)" }}>
                <RotateCcw className="w-5 h-5 text-amber-400" />
              </div>
              <AlertDialogTitle className="text-base leading-tight">
                {T(lang, "Mark All Students Pending?", "எல்லா மாணவர்களையும் Pending பண்ணவா?")}
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm leading-relaxed">
              {(() => {
                const count = students.filter(s => s.payment_status !== "pending").length;
                return T(
                  lang,
                  `${count} student${count !== 1 ? "s" : ""} will be changed to Pending. This is usually done at the start of a new month.`,
                  `${count} மாணவர்களின் payment status Pending ஆகும். பொதுவாக புது மாதத்தின் தொடக்கத்தில் செய்யலாம்.`
                );
              })()}
            </AlertDialogDescription>
            {/* Type confirmation */}
            <div className="mt-3 space-y-1.5">
              <p className="text-xs text-muted-foreground">
                {T(lang, 'Type "PENDING" to confirm:', '"PENDING" என தட்டச்சு செய்யவும்:')}
              </p>
              <input
                type="text"
                value={markAllPendingText}
                onChange={e => setMarkAllPendingText(e.target.value.toUpperCase())}
                placeholder="PENDING"
                className="w-full px-3 py-2 rounded-lg border border-border bg-secondary text-sm font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
                autoComplete="off"
              />
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 mt-1">
            <AlertDialogCancel className="flex-1" onClick={() => setMarkAllPendingText("")}>
              {T(lang, "Cancel", "ரத்து")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { handleMarkAllPending(); setConfirmMarkAllPending(false); setMarkAllPendingText(""); }}
              disabled={markAllPendingText !== "PENDING"}
              className="flex-1 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: markAllPendingText === "PENDING" ? "linear-gradient(135deg, #f59e0b, #d97706)" : undefined, color: "#fff" }}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              {T(lang, "Yes, Mark All Pending", "ஆம், Pending பண்ணு")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── PENDING STUDENTS SIDE PANEL ── */}
      <AnimatePresence>
        {showPendingPanel && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowPendingPanel(false)}
            />
            {/* Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-sm bg-background border-l border-border shadow-2xl z-50 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-blue-600">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-white" />
                  <span className="font-bold text-white text-sm">
                    {T(lang, "Pending Students", "Pending மாணவர்கள்")}
                  </span>
                  <span className="bg-white/25 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                    {students.filter(s => s.payment_status === "pending").length}
                  </span>
                </div>
                <button onClick={() => setShowPendingPanel(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Select All */}
              <div className="flex items-center justify-between px-4 py-2 bg-muted/40 border-b border-border">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600"
                    checked={
                      students.filter(s => s.payment_status === "pending").length > 0 &&
                      selectedPendingIds.size === students.filter(s => s.payment_status === "pending").length
                    }
                    onChange={e => {
                      if (e.target.checked) {
                        setSelectedPendingIds(new Set(students.filter(s => s.payment_status === "pending").map(s => s.id)));
                      } else {
                        setSelectedPendingIds(new Set());
                      }
                    }}
                  />
                  {T(lang, "Select All", "எல்லாரையும் தேர்வு")}
                </label>
                {selectedPendingIds.size > 0 && (
                  <span className="text-xs text-blue-600 font-bold">{selectedPendingIds.size} {T(lang, "selected", "தேர்வு")}</span>
                )}
              </div>

              {/* Students List */}
              <div className="flex-1 overflow-y-auto divide-y divide-border">
                {students
                  .filter(s => s.payment_status === "pending")
                  .map(s => (
                    <label
                      key={s.id}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                        selectedPendingIds.has(s.id) ? "bg-blue-50 dark:bg-blue-950/30" : "hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-blue-600 shrink-0"
                        checked={selectedPendingIds.has(s.id)}
                        onChange={e => {
                          const next = new Set(selectedPendingIds);
                          e.target.checked ? next.add(s.id) : next.delete(s.id);
                          setSelectedPendingIds(next);
                        }}
                      />
                      <StudentAvatar name={s.full_name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{s.full_name}</p>
                        <p className="text-xs text-muted-foreground">{s.auto_id} · {s.batch} {s.stream}</p>
                      </div>
                    </label>
                  ))}
              </div>

              {/* Footer */}
              <div className="px-4 py-3 border-t border-border bg-background">
                <button
                  disabled={selectedPendingIds.size === 0}
                  onClick={() => setConfirmMarkSelectedPaid(true)}
                  className="w-full py-2.5 rounded-xl font-bold text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 4px 14px rgba(34,197,94,0.35)" }}
                >
                  <CheckCircle className="w-4 h-4 inline mr-1.5" />
                  {T(lang, `Mark Selected Paid`, `தேர்வு செய்தவர்களை Paid பண்ணு`)}
                  {selectedPendingIds.size > 0 && (
                    <span className="ml-1.5 bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {selectedPendingIds.size}
                    </span>
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── CONFIRM MARK SELECTED PAID ── */}
      <AlertDialog open={confirmMarkSelectedPaid} onOpenChange={setConfirmMarkSelectedPaid}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {T(lang, "Mark Selected as Paid?", "தேர்வு செய்தவர்களை Paid பண்ணவா?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-bold text-green-600">{selectedPendingIds.size}</span>
              {T(lang, " students will be marked as Paid. This action will update real-time.", " மாணவர்கள் Paid ஆவார்கள். இது real-time-ல் update ஆகும்.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 mt-1">
            <AlertDialogCancel className="flex-1" disabled={markingSelectedPaid}>
              {T(lang, "Cancel", "ரத்து")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkSelectedPaid}
              disabled={markingSelectedPaid}
              className="flex-1 font-bold"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff" }}
            >
              <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
              {markingSelectedPaid
                ? T(lang, "Updating…", "மாத்துகிறோம்…")
                : T(lang, "Yes, Mark Paid", "ஆம், Paid பண்ணு")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── BULK DELETE STUDENTS SIDE PANEL ── */}
      <AnimatePresence>
        {showDeletePanel && (() => {
          const deleteFiltered = students.filter(s => {
            if (deleteBatchFilter !== "all" && s.batch !== deleteBatchFilter) return false;
            if (deleteStreamFilter !== "all" && s.stream !== deleteStreamFilter) return false;
            if (deleteStatusFilter !== "all" && s.payment_status !== deleteStatusFilter) return false;
            return true;
          });
          return (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 z-40"
                onClick={() => setShowDeletePanel(false)}
              />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed top-0 right-0 h-full w-full max-w-sm bg-background border-l border-border shadow-2xl z-50 flex flex-col"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-border" style={{ background: "linear-gradient(135deg, #ef4444, #b91c1c)" }}>
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-white" />
                    <span className="font-bold text-white text-sm">
                      {T(lang, "Delete Students", "மாணவர் நீக்கு")}
                    </span>
                    <span className="bg-white/25 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                      {students.length}
                    </span>
                  </div>
                  <button onClick={() => setShowDeletePanel(false)} className="text-white/80 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="px-3 py-2.5 border-b border-border bg-muted/30 space-y-2">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{T(lang, "Filter Students", "வடிகட்டு")}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <Select value={deleteBatchFilter} onValueChange={v => { setDeleteBatchFilter(v); setSelectedDeleteIds(new Set()); }}>
                      <SelectTrigger className="h-8 bg-secondary text-xs"><SelectValue placeholder="Batch" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{T(lang, "All Batches", "எல்லா Batch")}</SelectItem>
                        {["2026","2027","2028","2029"].map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={deleteStreamFilter} onValueChange={v => { setDeleteStreamFilter(v); setSelectedDeleteIds(new Set()); }}>
                      <SelectTrigger className="h-8 bg-secondary text-xs"><SelectValue placeholder="Stream" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{T(lang, "All Streams", "எல்லா Stream")}</SelectItem>
                        {["Mathematics","Bio Science","Commerce","Arts"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={deleteStatusFilter} onValueChange={v => { setDeleteStatusFilter(v); setSelectedDeleteIds(new Set()); }}>
                      <SelectTrigger className="h-8 bg-secondary text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{T(lang, "All Status", "எல்லா நிலை")}</SelectItem>
                        <SelectItem value="paid">{T(lang, "Paid", "செலுத்தியது")}</SelectItem>
                        <SelectItem value="pending">{T(lang, "Pending", "நிலுவை")}</SelectItem>
                        <SelectItem value="late">{T(lang, "Late", "தாமதம்")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-2 bg-red-50 dark:bg-red-950/20 border-b border-border">
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-red-600"
                      checked={deleteFiltered.length > 0 && deleteFiltered.every(s => selectedDeleteIds.has(s.id))}
                      onChange={e => {
                        if (e.target.checked) {
                          setSelectedDeleteIds(new Set(deleteFiltered.map(s => s.id)));
                        } else {
                          setSelectedDeleteIds(new Set());
                        }
                      }}
                    />
                    {T(lang, "Select All", "எல்லாரையும் தேர்வு")}
                    <span className="text-xs text-muted-foreground">({deleteFiltered.length})</span>
                  </label>
                  {selectedDeleteIds.size > 0 && (
                    <span className="text-xs text-red-600 font-bold">{selectedDeleteIds.size} {T(lang, "selected", "தேர்வு")}</span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-border">
                  {deleteFiltered.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      {T(lang, "No students match filter", "வடிகட்டலுக்கு மாணவர்கள் இல்லை")}
                    </div>
                  ) : deleteFiltered.map(s => (
                    <label
                      key={s.id}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                        selectedDeleteIds.has(s.id) ? "bg-red-50 dark:bg-red-950/30" : "hover:bg-muted/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-red-600 shrink-0"
                        checked={selectedDeleteIds.has(s.id)}
                        onChange={e => {
                          const next = new Set(selectedDeleteIds);
                          e.target.checked ? next.add(s.id) : next.delete(s.id);
                          setSelectedDeleteIds(next);
                        }}
                      />
                      <StudentAvatar name={s.full_name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{s.full_name}</p>
                        <p className="text-xs text-muted-foreground">{s.auto_id} · {s.batch} · {s.stream}</p>
                        <span className={`text-[10px] font-bold ${s.payment_status === "paid" ? "text-emerald-600" : s.payment_status === "late" ? "text-amber-500" : "text-orange-500"}`}>
                          {s.payment_status.toUpperCase()}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="px-4 py-3 border-t border-border bg-background">
                  <button
                    disabled={selectedDeleteIds.size === 0}
                    onClick={() => { setBulkDeleteText(""); setConfirmBulkDelete(true); }}
                    className="w-full py-2.5 rounded-xl font-bold text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(135deg, #ef4444, #b91c1c)", boxShadow: "0 4px 14px rgba(239,68,68,0.35)" }}
                  >
                    <Trash2 className="w-4 h-4" />
                    {T(lang, "Delete Selected", "தேர்வு செய்தவர்களை நீக்கு")}
                    {selectedDeleteIds.size > 0 && (
                      <span className="ml-1 bg-white/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                        {selectedDeleteIds.size}
                      </span>
                    )}
                  </button>
                </div>
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* ── CONFIRM BULK DELETE DIALOG ── */}
      <AlertDialog open={confirmBulkDelete} onOpenChange={(open) => { setConfirmBulkDelete(open); if (!open) setBulkDeleteText(""); }}>
        <AlertDialogContent className="glass-card border-border w-[calc(100vw-2rem)] max-w-sm">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.35)" }}>
                <Trash2 className="w-5 h-5 text-red-500" />
              </div>
              <AlertDialogTitle className="text-base leading-tight" style={{ color: "#ef4444" }}>
                {T(lang, "Permanently Delete Students?", "மாணவர்களை நிரந்தரமாக நீக்கவா?")}
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm leading-relaxed">
              {T(
                lang,
                `⚠️ ${selectedDeleteIds.size} student${selectedDeleteIds.size !== 1 ? "s" : ""} and ALL their data (payments, history, documents) will be permanently deleted. This cannot be undone.`,
                `⚠️ ${selectedDeleteIds.size} மாணவர்கள் மற்றும் அவர்களின் அனைத்து தரவுகளும் (payment, history, documents) நிரந்தரமாக நீக்கப்படும். திரும்பப் பெற முடியாது.`
              )}
            </AlertDialogDescription>
            <div className="mt-3 space-y-1.5">
              <p className="text-xs text-muted-foreground font-medium">
                {T(lang, 'Type "DELETE" to confirm:', '"DELETE" என தட்டச்சு செய்யவும்:')}
              </p>
              <input
                type="text"
                value={bulkDeleteText}
                onChange={e => setBulkDeleteText(e.target.value.toUpperCase())}
                placeholder="DELETE"
                className="w-full px-3 py-2 rounded-lg border border-red-300 bg-secondary text-sm font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-red-500"
                autoComplete="off"
                autoFocus
              />
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 mt-1">
            <AlertDialogCancel className="flex-1" disabled={bulkDeleting} onClick={() => setBulkDeleteText("")}>
              {T(lang, "Cancel", "ரத்து")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkDeleteText !== "DELETE" || bulkDeleting}
              className="flex-1 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: bulkDeleteText === "DELETE" ? "linear-gradient(135deg, #ef4444, #b91c1c)" : undefined, color: "#fff" }}
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              {bulkDeleting
                ? T(lang, "Deleting…", "நீக்குகிறோம்…")
                : T(lang, "Yes, Delete Forever", "ஆம், நிரந்தரமாக நீக்கு")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}