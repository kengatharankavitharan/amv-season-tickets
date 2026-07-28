import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type Student = Tables<"students">;
export type PaymentHistory = Tables<"payment_history">;
export type Announcement = Tables<"announcements">;
export type AuditEntry = Tables<"audit_log">;
export type PaymentStatus = "paid" | "pending" | "late";
export type Batch = "2026" | "2027" | "2028" | "2029";
export type Stream = "Arts" | "Commerce" | "Bio Science" | "Mathematics";
export type UserRole = "admin" | "student";
export type RealtimeStatus = "connecting" | "live" | "offline";

export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  studentId?: string;
}



function applyChange<T extends { id: string; created_at?: string }>(
  prev: T[],
  payload: { eventType: "INSERT" | "UPDATE" | "DELETE"; new: any; old: any },
  sortByCreated = true,
): T[] {
  switch (payload.eventType) {
    case "INSERT": {
      if (prev.some(r => r.id === payload.new.id)) return prev;
      const next = [payload.new as T, ...prev];
      return sortByCreated
        ? next.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
        : next;
    }
    case "UPDATE":
      return prev.map(r => (r.id === payload.new.id ? { ...r, ...payload.new } : r));
    case "DELETE":
      return prev.filter(r => r.id !== (payload.old?.id ?? payload.new?.id));
    default:
      return prev;
  }
}

export function useStore() {
  const [students, setStudents] = useState<Student[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>("connecting");
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    if (!navigator.onLine) {
      try {
        const cs = localStorage.getItem("amv_students");
        const ca = localStorage.getItem("amv_announcements");
        const cp = localStorage.getItem("amv_payments");
        if (cs) setStudents(JSON.parse(cs));
        if (ca) setAnnouncements(JSON.parse(ca));
        if (cp) setPaymentHistory(JSON.parse(cp));
      } catch {}
      setLoading(false);
      return;
    }

    const [studentsRes, annRes, auditRes, payRes] = await Promise.all([
      supabase.from("students").select("*").order("created_at", { ascending: false }),
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
      supabase.from("audit_log").select("*").order("created_at", { ascending: false }),
      supabase.from("payment_history").select("*").order("created_at", { ascending: false }),
    ]);

    if (studentsRes.error) console.error("[store] students fetch error:", studentsRes.error);
    if (studentsRes.data && studentsRes.data.length > 0) {
      setStudents(studentsRes.data);
      localStorage.setItem("amv_students", JSON.stringify(studentsRes.data));
    } else if (studentsRes.data && studentsRes.data.length === 0) {
      // RLS may be returning empty for non-admin — try fetching own record explicitly
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: ownData } = await supabase
          .from("students")
          .select("*")
          .or(`user_id.eq.${user.id},email.eq.${user.email}`)
          .limit(1);
        if (ownData && ownData.length > 0) {
          setStudents(ownData);
          localStorage.setItem("amv_students", JSON.stringify(ownData));
        }
      }
    }
    if (annRes.data) {
      setAnnouncements(annRes.data);
      localStorage.setItem("amv_announcements", JSON.stringify(annRes.data));
    }
    if (auditRes.data) setAudit(auditRes.data);
    if (payRes.data) {
      setPaymentHistory(payRes.data);
      localStorage.setItem("amv_payments", JSON.stringify(payRes.data));
    }
    setLoading(false);
  }, []);

  // ── Auto Payment Date Logic (runs on app load) ───────────
  const runAutoPaymentCheck = useCallback(async () => {
    if (!navigator.onLine) return;

    const now   = new Date();
    const day   = now.getDate();
    const month = now.getMonth() + 1;
    const year  = now.getFullYear();

    // Month 1st → reset ALL students to pending
    if (day === 1) {
      const key = `auto_reset_all_${month}_${year}`;
      if (!localStorage.getItem(key)) {
        try {
          await (supabase.rpc as any)("auto_reset_payments_pending");
          localStorage.setItem(key, "1");
          await fetchAll(); // refresh UI
        } catch (e) { console.warn("[auto] reset failed", e); }
      }
    }

    // 26th to month end → mark ALL pending students as late
    if (day >= 26) {
      const key = `auto_late_all_${month}_${year}`;
      if (!localStorage.getItem(key)) {
        try {
          await (supabase.rpc as any)("auto_mark_late_payments");
          localStorage.setItem(key, "1");
          await fetchAll(); // refresh UI
        } catch (e) { console.warn("[auto] late failed", e); }
      }
    }
  }, [fetchAll]);

  useEffect(() => {
    fetchAll().then(() => runAutoPaymentCheck());

    const channel = supabase
      .channel("realtime-pro")
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, (payload) => {
        setStudents(prev => applyChange(prev, payload as any));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, (payload) => {
        setAnnouncements(prev => applyChange(prev, payload as any));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "payment_history" }, (payload) => {
        setPaymentHistory(prev => applyChange(prev, payload as any));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "audit_log" }, (payload) => {
        setAudit(prev => applyChange(prev, payload as any));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) setRealtimeStatus("offline");
        else setRealtimeStatus("connecting");
      });

    channelRef.current = channel;

    const onVisibility = () => {
      if (document.visibilityState === "visible") fetchAll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // ✅ syncPending — useEffect உள்ளே define பண்ணு
    const syncPending = async () => {
      const q = JSON.parse(localStorage.getItem("amv_pending") || "[]");
      if (q.length === 0) { fetchAll(); return; }
      for (const action of q) {
        if (action.type === "payment") {
          await supabase.from("students")
            .update({ payment_status: action.status })
            .eq("id", action.id);
        }
      }
      localStorage.removeItem("amv_pending");
      fetchAll();
    };
    window.addEventListener("online", syncPending);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", syncPending); // ✅ syncPending — fetchAll இல்லை
    };
  }, [fetchAll]);

  const addAudit = useCallback(async (action: string, details: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("audit_log").insert({ action, details, performed_by: user?.id });
  }, []);

  // ✅ Offline block இங்கே — useCallback உள்ளே
  const updatePaymentStatus = useCallback(async (id: string, status: PaymentStatus) => {
    // ✅ Offline — queue-ல் save பண்ணு
    if (!navigator.onLine) {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, payment_status: status } : s));
      const q = JSON.parse(localStorage.getItem("amv_pending") || "[]");
      q.push({ type: "payment", id, status, ts: Date.now() });
      localStorage.setItem("amv_pending", JSON.stringify(q));
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const adminEmail = user?.email ?? null;
    const currentMonth = new Date().toISOString().slice(0, 7);
    const prev_status = students.find(s => s.id === id)?.payment_status;
    const studentName = students.find(s => s.id === id)?.full_name ?? id;

    // Optimistic update
    setStudents(prev => prev.map(s =>
      s.id === id ? { ...s, payment_status: status, payment_marked_by: adminEmail } : s
    ));

    const { error } = await supabase.from("students")
      .update({ payment_status: status, payment_marked_by: adminEmail } as any)
      .eq("id", id);

    if (!error) {
      const paidDate = status === "paid" ? new Date().toISOString() : null;
      await supabase.from("payment_history").upsert({
        student_id: id,
        month: currentMonth,
        status,
        amount: 540,
        paid_date: paidDate,
        marked_by_admin: status === "paid" ? adminEmail : null,
      } as any, { onConflict: "student_id,month" });
      await addAudit("Payment Update", `Student ${studentName} → ${status}`);
    } else {
      // Rollback
      setStudents(prev => prev.map(s =>
        s.id === id ? { ...s, payment_status: prev_status ?? "pending" } : s
      ));
    }
  }, [addAudit, students]);

  const addStudent = useCallback(async (student: {
    full_name: string; address?: string; dob?: string; nic?: string; email?: string;
    school_id?: string; batch: Batch; stream: Stream; student_phone: string;
    parent_name?: string; parent_phone?: string; gender?: string;
  }) => {
    const { data, error } = await supabase.from("students").insert({
      ...student,
      auto_id: "",
    } as TablesInsert<"students">).select().single();
    if (data) {
      const currentMonth = new Date().toISOString().slice(0, 7);
      await supabase.from("payment_history").upsert({
        student_id: data.id,
        month: currentMonth,
        status: "pending",
        amount: 540,
      } as any, { onConflict: "student_id,month" });
      await addAudit("Student Added", `${data.full_name} (${data.auto_id})`);
    }
    return { data, error };
  }, [addAudit]);

  const deleteStudent = useCallback(async (id: string) => {
    const student = students.find(s => s.id === id);
    setStudents(prev => prev.filter(s => s.id !== id));
    await supabase.from("students").delete().eq("id", id);
    if (student) await addAudit("Student Deleted", `${student.full_name} (${student.auto_id})`);
  }, [students, addAudit]);

  const toggleBlock = useCallback(async (id: string) => {
    const student = students.find(s => s.id === id);
    if (!student) return;
    const newStatus = student.account_status === "active" ? "blocked" : "active";
    setStudents(prev => prev.map(s => s.id === id ? { ...s, account_status: newStatus } : s));
    await supabase.from("students").update({ account_status: newStatus }).eq("id", id);
    await addAudit("Account Status", `${student.full_name} → ${newStatus}`);
  }, [students, addAudit]);

  const addAnnouncement = useCallback(async (title: string, message: string, urgent: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("announcements").insert({ title, message, urgent, created_by: user?.id });
    await addAudit("Announcement", `Created: ${title}`);
  }, [addAudit]);

  const deleteAnnouncement = useCallback(async (id: string) => {
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    await supabase.from("announcements").delete().eq("id", id);
    await addAudit("Announcement", `Deleted announcement`);
  }, [addAudit]);

  const updateStudent = useCallback(async (id: string, updates: Partial<Student>) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    const { error } = await supabase.from("students").update(updates as any).eq("id", id);
    if (!error) {
      const student = students.find(s => s.id === id);
      await addAudit("Student Updated", `${student?.full_name || id} details updated`);
    }
  }, [students, addAudit]);

  // ✅ Bulk mark ALL non-pending students → pending (single query, no race condition)
  const bulkMarkAllPending = useCallback(async () => {
    const nonPending = students.filter(s => s.payment_status !== "pending");
    if (nonPending.length === 0) return { count: 0 };

    const { data: { user } } = await supabase.auth.getUser();
    const adminEmail = user?.email ?? null;
    const currentMonth = new Date().toISOString().slice(0, 7);
    const ids = nonPending.map(s => s.id);

    // Optimistic update — UI உடனே மாறும்
    setStudents(prev => prev.map(s =>
      ids.includes(s.id) ? { ...s, payment_status: "pending", payment_marked_by: adminEmail } : s
    ));

    // Single bulk Supabase query
    const { error } = await supabase
      .from("students")
      .update({ payment_status: "pending", payment_marked_by: adminEmail } as any)
      .in("id", ids);

    if (error) {
      // Rollback optimistic update
      setStudents(prev => prev.map(s => {
        const original = nonPending.find(n => n.id === s.id);
        return original ? { ...s, payment_status: original.payment_status } : s;
      }));
      throw error;
    }

    // payment_history bulk upsert
    const historyRows = ids.map(id => ({
      student_id: id,
      month: currentMonth,
      status: "pending" as PaymentStatus,
      amount: 540,
      paid_date: null,
      marked_by_admin: null,
    }));
    await supabase.from("payment_history").upsert(historyRows as any, { onConflict: "student_id,month" });
    await addAudit("Bulk Payment Reset", `${ids.length} students marked Pending by ${adminEmail}`);

    return { count: ids.length };
  }, [students, addAudit]);

  // ✅ Bulk mark SELECTED students → paid (single query, no race condition)
  const bulkMarkSelectedPaid = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return { count: 0 };

    const { data: { user } } = await supabase.auth.getUser();
    const adminEmail = user?.email ?? null;
    const currentMonth = new Date().toISOString().slice(0, 7);
    const paidDate = new Date().toISOString();

    // Optimistic update — UI உடனே மாறும்
    setStudents(prev => prev.map(s =>
      ids.includes(s.id) ? { ...s, payment_status: "paid" as PaymentStatus, payment_marked_by: adminEmail } : s
    ));

    // Single bulk Supabase query
    const { error } = await supabase
      .from("students")
      .update({ payment_status: "paid", payment_marked_by: adminEmail } as any)
      .in("id", ids);

    if (error) {
      // Rollback
      setStudents(prev => prev.map(s =>
        ids.includes(s.id) ? { ...s, payment_status: "pending" as PaymentStatus } : s
      ));
      throw error;
    }

    // payment_history bulk upsert
    const historyRows = ids.map(id => ({
      student_id: id,
      month: currentMonth,
      status: "paid" as PaymentStatus,
      amount: 540,
      paid_date: paidDate,
      marked_by_admin: adminEmail,
    }));
    await supabase.from("payment_history").upsert(historyRows as any, { onConflict: "student_id,month" });
    await addAudit("Bulk Payment Paid", `${ids.length} students marked Paid by ${adminEmail}`);

    return { count: ids.length };
  }, [addAudit]);

  return {
    students, announcements, audit, paymentHistory, loading, realtimeStatus,
    updatePaymentStatus, bulkMarkAllPending, bulkMarkSelectedPaid, addStudent, deleteStudent, toggleBlock,
    addAnnouncement, deleteAnnouncement, updateStudent, fetchAll,
  };
}