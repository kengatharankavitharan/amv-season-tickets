/**
 * ChatWindow.tsx v3 — WhatsApp-style: Photo, Delete, Edit
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, X, MessageCircle, CheckCheck, Check,
  Edit3, HelpCircle, Phone, User2, ChevronDown, Loader2,
  Image as ImageIcon, Trash2, Pencil, MoreVertical, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type MsgType = "text" | "edit_request" | "doubt" | "contact_request";
type Role    = "admin" | "student";

export interface Message {
  id: string;
  senderId: string;
  senderRole: Role;
  studentId: string;
  text: string;
  type: MsgType;
  isRead: boolean;
  isDeleted: boolean;
  editedAt: number | null;
  imageUrl: string | null;
  ts: number;
}

export interface Props {
  studentId: string;
  studentName: string;
  role: Role;
  userId: string;
  lang?: "en" | "ta";
  onClose?: () => void;
  floating?: boolean;
  onUnreadChange?: (studentId: string, count: number) => void;
}

const L = (lang: "en"|"ta", en: string, ta: string) => lang === "en" ? en : ta;
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now();

const UNREAD_KEY = (sid: string) => `amv_unread_${sid}`;
export function getUnreadCount(sid: string) {
  try { return parseInt(localStorage.getItem(UNREAD_KEY(sid)) ?? "0", 10); } catch { return 0; }
}
function setUnreadLS(sid: string, n: number) { try { localStorage.setItem(UNREAD_KEY(sid), String(n)); } catch {} }
function clearUnreadLS(sid: string) { try { localStorage.removeItem(UNREAD_KEY(sid)); } catch {} }

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(ts: number) {
  const d = new Date(ts), today = new Date(), yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString())  return "Yesterday";
  return d.toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" });
}
function groupByDate(msgs: Message[]) {
  const groups: { date: string; msgs: Message[] }[] = [];
  let cur = "";
  for (const m of msgs) {
    const label = fmtDate(m.ts);
    if (label !== cur) { cur = label; groups.push({ date: label, msgs: [m] }); }
    else groups[groups.length - 1].msgs.push(m);
  }
  return groups;
}

const MSG_META: Record<MsgType, { en: string; ta: string; Icon: React.ElementType; color: string }> = {
  text:            { en: "Message",       ta: "செய்தி",         Icon: MessageCircle, color: "" },
  edit_request:    { en: "Edit Request",  ta: "Edit கோரிக்கை", Icon: Edit3,         color: "bg-amber-100 text-amber-700" },
  doubt:           { en: "Doubt",         ta: "சந்தேகம்",       Icon: HelpCircle,    color: "bg-violet-100 text-violet-700" },
  contact_request: { en: "Contact Admin", ta: "Admin தொடர்பு",  Icon: Phone,         color: "bg-rose-100 text-rose-700" },
};

// ── Bubble ─────────────────────────────────────────────────────────────────────
function Bubble({
  msg, isMine, lang, onDelete, onEdit,
}: {
  msg: Message; isMine: boolean; lang: "en"|"ta";
  onDelete: (id: string) => void;
  onEdit: (msg: Message) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { Icon, color, en, ta } = MSG_META[msg.type];

  if (msg.isDeleted) {
    return (
      <div className={`flex ${isMine ? "justify-end" : "justify-start"} mb-1`}>
        {!isMine && <div className="w-7 mr-2 shrink-0" />}
        <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-secondary/50 border border-border/40 text-muted-foreground text-sm italic">
          <XCircle className="w-3.5 h-3.5" />
          {L(lang, "This message was deleted", "இந்த செய்தி நீக்கப்பட்டது")}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`flex ${isMine ? "justify-end" : "justify-start"} mb-1 group`}
    >
      {!isMine && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mr-2 mt-auto mb-0.5 shrink-0">
          <User2 className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      <div className={`max-w-[78%] flex flex-col gap-0.5 ${isMine ? "items-end" : "items-start"}`}>
        {msg.type !== "text" && (
          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${color}`}>
            <Icon className="w-2.5 h-2.5" />{L(lang, en, ta)}
          </span>
        )}

        {/* Bubble + context menu */}
        <div className={`flex items-end gap-1 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
          <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed shadow-sm break-words max-w-full ${
            isMine
              ? "bg-primary text-primary-foreground rounded-br-sm"
              : "bg-secondary text-secondary-foreground rounded-bl-sm"
          }`}>
            {msg.imageUrl && (
              <div className="mb-1.5">
                <img
                  src={msg.imageUrl}
                  alt="attachment"
                  className="rounded-xl max-w-[220px] max-h-[200px] object-cover cursor-pointer"
                  onClick={() => window.open(msg.imageUrl!, "_blank")}
                />
              </div>
            )}
            {msg.text && <span>{msg.text}</span>}
            {msg.editedAt && (
              <span className={`text-[10px] ml-1.5 opacity-60 ${isMine ? "text-primary-foreground" : "text-muted-foreground"}`}>
                {L(lang, "(edited)", "(திருத்தப்பட்டது)")}
              </span>
            )}
          </div>

          {/* 3-dot menu — only for own messages */}
          {isMine && (
            <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setMenuOpen(p => !p)}
                className="w-6 h-6 rounded-full hover:bg-secondary flex items-center justify-center text-muted-foreground"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    className="absolute bottom-7 right-0 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-20 w-32"
                    onMouseLeave={() => setMenuOpen(false)}
                  >
                    {!msg.imageUrl && (
                      <button
                        onClick={() => { onEdit(msg); setMenuOpen(false); }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 text-primary" />
                        {L(lang, "Edit", "திருத்து")}
                      </button>
                    )}
                    <button
                      onClick={() => { onDelete(msg.id); setMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {L(lang, "Delete", "நீக்கு")}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <span>{fmtTime(msg.ts)}</span>
          {isMine && (msg.isRead
            ? <CheckCheck className="w-3 h-3 text-primary" />
            : <Check className="w-3 h-3 text-muted-foreground/60" />
          )}
        </div>
      </div>
    </motion.div>
  );
}

function TypingDots() {
  return (
    <div className="flex justify-start mb-1">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mr-2 shrink-0">
        <User2 className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="bg-secondary px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-1">
        {[0, 0.18, 0.36].map((d, i) => (
          <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60"
            animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.9, delay: d }} />
        ))}
      </div>
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function ChatWindow({
  studentId, studentName, role, userId, lang = "en", onClose, floating = false, onUnreadChange,
}: Props) {
  const [messages, setMessages]     = useState<Message[]>([]);
  const [input, setInput]           = useState("");
  const [msgType, setMsgType]       = useState<MsgType>("text");
  const [sending, setSending]       = useState(false);
  const [open, setOpen]             = useState(!floating);
  const [unread, setUnread]         = useState(() => getUnreadCount(studentId));
  const [peerTyping, setPeerTyping] = useState(false);
  const [showDown, setShowDown]     = useState(false);
  const [loading, setLoading]       = useState(true);
  const [imageFile, setImageFile]   = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);

  const bottomRef   = useRef<HTMLDivElement>(null);
  const scrollRef   = useRef<HTMLDivElement>(null);
  const channelRef  = useRef<any>(null);
  const fileRef     = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const typingSent  = useRef(false);

  // Stable refs
  const studentIdRef      = useRef(studentId);
  const roleRef           = useRef(role);
  const studentNameRef    = useRef(studentName);
  const onUnreadChangeRef = useRef(onUnreadChange);
  const openRef           = useRef(open);
  const setMsgsRef        = useRef(setMessages);
  const setUnreadRef      = useRef(setUnread);
  studentIdRef.current      = studentId;
  roleRef.current           = role;
  studentNameRef.current    = studentName;
  onUnreadChangeRef.current = onUnreadChange;
  openRef.current           = open;
  setMsgsRef.current        = setMessages;
  setUnreadRef.current      = setUnread;

  const otherRole: Role = role === "admin" ? "student" : "admin";
  const otherRoleRef = useRef(otherRole);
  otherRoleRef.current = otherRole;

  // ── DB row → Message ────────────────────────────────────────────────────────
  const rowToMsg = (r: any): Message => ({
    id: r.id,
    senderId: r.sender_id ?? "",
    senderRole: r.sender_role as Role,
    studentId: r.student_id,
    text: r.message ?? "",
    type: r.message_type as MsgType,
    isRead: r.is_read,
    isDeleted: r.is_deleted ?? false,
    editedAt: r.edited_at ? new Date(r.edited_at).getTime() : null,
    imageUrl: r.image_url ?? null,
    ts: new Date(r.created_at).getTime(),
  });

  // ── Fetch ────────────────────────────────────────────────────────────────────
  const fetchMessages = useCallback(async (sid: string) => {
    setLoading(true);
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("student_id", sid)
      .order("created_at", { ascending: true });

    const msgs = (data ?? []).map(rowToMsg);
    setMessages(msgs);
    setLoading(false);

    const unreadCount = msgs.filter(m => m.senderRole === otherRoleRef.current && !m.isRead).length;
    if (!openRef.current && unreadCount > 0) {
      setUnread(unreadCount);
      setUnreadLS(sid, unreadCount);
      onUnreadChangeRef.current?.(sid, unreadCount);
    }
  }, []);

  // ── Mark read ────────────────────────────────────────────────────────────────
  const markRead = useCallback(async () => {
    const sid = studentIdRef.current;
    await supabase
      .from("chat_messages")
      .update({ is_read: true })
      .eq("student_id", sid)
      .eq("sender_role", otherRoleRef.current)
      .eq("is_read", false);
    setMessages(prev => prev.map(m => m.senderRole === otherRoleRef.current ? { ...m, isRead: true } : m));
    setUnread(0); clearUnreadLS(sid);
    onUnreadChangeRef.current?.(sid, 0);
  }, []);

  // ── Subscribe ────────────────────────────────────────────────────────────────
  const setupChannel = useCallback((sid: string) => {
    if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }

    const ch = supabase
      .channel(`amv_chat_${sid}_${roleRef.current}`)
      .on("postgres_changes" as any, { event: "INSERT", schema: "public", table: "chat_messages" },
        async (payload: any) => {
          const row = payload.new;
          if (row.student_id !== sid) return;
          const newMsg = rowToMsg(row);
          setMsgsRef.current(prev => {
            if (prev.some(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg].sort((a, b) => a.ts - b.ts);
          });
          if (row.sender_role === otherRoleRef.current) {
            if (openRef.current) {
              await supabase.from("chat_messages").update({ is_read: true }).eq("id", row.id);
              setMsgsRef.current(prev => prev.map(m => m.id === row.id ? { ...m, isRead: true } : m));
            } else {
              setUnreadRef.current(prev => {
                const n = prev + 1; setUnreadLS(sid, n); onUnreadChangeRef.current?.(sid, n); return n;
              });
              const label = roleRef.current === "admin" ? studentNameRef.current : "Admin";
              toast(`💬 ${label}`, { description: (row.message ?? "").slice(0, 70), duration: 5000 });
            }
          }
        }
      )
      .on("postgres_changes" as any, { event: "UPDATE", schema: "public", table: "chat_messages" },
        (payload: any) => {
          const row = payload.new;
          if (row.student_id !== sid) return;
          setMsgsRef.current(prev => prev.map(m =>
            m.id === row.id ? rowToMsg(row) : m
          ));
        }
      )
      .on("broadcast", { event: "typing" }, (p: any) => {
        if (p.payload?.studentId !== sid || p.payload?.role === roleRef.current) return;
        setPeerTyping(true);
        if (typingTimer.current) clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setPeerTyping(false), 2500);
      })
      .subscribe();
    channelRef.current = ch;
  }, []);

  useEffect(() => {
    setMessages([]); setUnread(getUnreadCount(studentId)); setPeerTyping(false);
    setLoading(true); setEditingMsg(null); setImageFile(null); setImagePreview(null);
    fetchMessages(studentId);
    setupChannel(studentId);
    return () => {
      if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [studentId]);

  useEffect(() => { if (open) markRead(); }, [open]);
  useEffect(() => {
    if (open) setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
  }, [messages, open, peerTyping]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    setShowDown(scrollHeight - scrollTop - clientHeight > 80);
  };

  // ── Image pick ───────────────────────────────────────────────────────────────
  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error(L(lang, "Max 5MB allowed", "5MB வரை மட்டும்")); return; }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeImage = () => {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  // ── Upload image to Supabase Storage ─────────────────────────────────────────
  const uploadImage = async (file: File): Promise<string | null> => {
    setUploadProgress(true);
    const path = `chat/${studentId}/${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const { error } = await supabase.storage.from("chat-images").upload(path, file, { upsert: true });
    setUploadProgress(false);
    if (error) { toast.error("Image upload failed"); return null; }
    const { data } = supabase.storage.from("chat-images").getPublicUrl(path);
    return data.publicUrl;
  };

  // ── Send ─────────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    const text = input.trim();
    if (!text && !imageFile) return;
    if (sending) return;
    setSending(true);

    // If editing
    if (editingMsg) {
      if (!text) { setSending(false); return; }
      const { error } = await supabase.from("chat_messages")
        .update({ message: text, edited_at: new Date().toISOString() })
        .eq("id", editingMsg.id);
      if (error) toast.error(L(lang, "Edit failed", "திருத்தல் தோல்வி"));
      setEditingMsg(null);
      setInput("");
      setSending(false);
      return;
    }

    let imageUrl: string | null = null;
    if (imageFile) {
      imageUrl = await uploadImage(imageFile);
      if (!imageUrl) { setSending(false); return; }
      removeImage();
    }

    const id = uid();
    const optimistic: Message = {
      id, senderId: userId, senderRole: role,
      studentId, text: text || "", type: msgType,
      isRead: false, isDeleted: false, editedAt: null,
      imageUrl, ts: Date.now(),
    };
    setMessages(prev => [...prev, optimistic]);
    setInput(""); setMsgType("text");

    const { error } = await supabase.from("chat_messages").insert({
      id,
      student_id: studentId,
      sender_role: role,
      sender_id: userId,
      message: text || "",
      message_type: msgType,
      is_read: false,
      image_url: imageUrl,
    });

    if (error) {
      setMessages(prev => prev.filter(m => m.id !== id));
      setInput(text);
      toast.error(L(lang, "Failed to send", "அனுப்பல் தோல்வி"));
    }
    typingSent.current = false;
    setSending(false);
  };

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("chat_messages")
      .update({ is_deleted: true, message: "" })
      .eq("id", id);
    if (error) toast.error(L(lang, "Delete failed", "நீக்கல் தோல்வி"));
  };

  // ── Edit start ───────────────────────────────────────────────────────────────
  const handleEditStart = (msg: Message) => {
    setEditingMsg(msg);
    setInput(msg.text);
  };

  const cancelEdit = () => { setEditingMsg(null); setInput(""); };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
    if (e.key === "Escape" && editingMsg) cancelEdit();
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (!typingSent.current && channelRef.current) {
      typingSent.current = true;
      channelRef.current.send({ type: "broadcast", event: "typing", payload: { role, studentId } });
      setTimeout(() => { typingSent.current = false; }, 2000);
    }
  };

  // ── UI ───────────────────────────────────────────────────────────────────────
  const ChatUI = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40 bg-card/80 shrink-0">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shrink-0">
          <User2 className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground truncate">
            {role === "admin" ? studentName : "Admin"}
          </p>
          <p className="text-[10px] text-emerald-500 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            {L(lang, "Live • Real-time", "Live • நேரடி")}
          </p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef} onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-3 relative"
        style={{ overscrollBehavior: "contain" }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-primary/40" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
            <MessageCircle className="w-10 h-10 opacity-20" />
            <p className="text-sm">{L(lang, "No messages yet", "இன்னும் செய்திகள் இல்லை")}</p>
            <p className="text-xs opacity-60">{L(lang, "Say hi! 👋", "வணக்கம் சொல்லுங்கள்! 👋")}</p>
          </div>
        ) : (
          groupByDate(messages).map(group => (
            <div key={group.date}>
              <div className="flex items-center gap-2 my-3">
                <div className="flex-1 h-px bg-border/40" />
                <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{group.date}</span>
                <div className="flex-1 h-px bg-border/40" />
              </div>
              {group.msgs.map(m => (
                <Bubble key={m.id} msg={m} isMine={m.senderRole === role} lang={lang}
                  onDelete={handleDelete} onEdit={handleEditStart} />
              ))}
            </div>
          ))
        )}
        {peerTyping && <TypingDots />}
        <div ref={bottomRef} />
      </div>

      <AnimatePresence>
        {showDown && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="absolute bottom-24 right-5 w-8 h-8 rounded-full bg-card border border-border shadow-md flex items-center justify-center z-10"
          >
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Edit banner */}
      <AnimatePresence>
        {editingMsg && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="flex items-center gap-2 px-3 py-2 bg-primary/10 border-t border-primary/20 shrink-0"
          >
            <Pencil className="w-3.5 h-3.5 text-primary shrink-0" />
            <p className="text-xs text-primary flex-1 truncate">{L(lang, "Editing:", "திருத்துகிறது:")} {editingMsg.text}</p>
            <button onClick={cancelEdit} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image preview */}
      <AnimatePresence>
        {imagePreview && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="px-3 pt-2 shrink-0"
          >
            <div className="relative inline-block">
              <img src={imagePreview} alt="preview" className="h-24 rounded-xl object-cover border border-border" />
              <button onClick={removeImage}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow">
                <X className="w-3 h-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message type (student only) */}
      {role === "student" && !editingMsg && (
        <div className="flex gap-1.5 px-3 pt-2 pb-0.5 shrink-0 overflow-x-auto">
          {(["text", "edit_request", "doubt", "contact_request"] as MsgType[]).map(t => {
            const { Icon, en, ta } = MSG_META[t];
            return (
              <button key={t} onClick={() => setMsgType(t)}
                className={`flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full border shrink-0 transition-all ${
                  msgType === t
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary text-muted-foreground border-border hover:border-primary/40"
                }`}
              >
                <Icon className="w-3 h-3" />{L(lang, en, ta)}
              </button>
            );
          })}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2 px-3 py-3 border-t border-border/40 bg-card/50 shrink-0">
        {/* Image attach button */}
        {!editingMsg && (
          <>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
            <button
              onClick={() => fileRef.current?.click()}
              className="w-10 h-10 rounded-xl border border-border/60 bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors shrink-0"
            >
              {uploadProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
            </button>
          </>
        )}
        <Textarea
          value={input}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={editingMsg
            ? L(lang, "Edit message...", "செய்தியை திருத்துங்கள்...")
            : L(lang, "Type a message...", "செய்தி டைப் பண்ணுங்க...")
          }
          className="flex-1 resize-none min-h-[40px] max-h-[100px] text-sm rounded-xl border-border/60 bg-secondary/50"
          rows={1}
        />
        <Button
          onClick={handleSend}
          disabled={(!input.trim() && !imageFile) || sending}
          size="icon"
          className="w-10 h-10 rounded-xl shrink-0 gradient-primary shadow-sm"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );

  if (floating) {
    return (
      <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-3">
        <AnimatePresence>
          {open && (
            <motion.div key="fp"
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="w-[320px] sm:w-[360px] h-[520px] rounded-3xl shadow-2xl border border-border/60 flex flex-col overflow-hidden glass-card relative"
              style={{ backdropFilter: "blur(24px)" }}
            >
              {ChatUI}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.button
          whileTap={{ scale: 0.85 }} whileHover={{ scale: 1.08 }}
          onClick={() => setOpen(p => { if (!p) markRead(); return !p; })}
          className="w-14 h-14 rounded-full gradient-primary shadow-2xl flex items-center justify-center relative"
        >
          <AnimatePresence mode="wait">
            {open
              ? <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}><X className="w-5 h-5 text-white" /></motion.div>
              : <motion.div key="c" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}><MessageCircle className="w-6 h-6 text-white" /></motion.div>
            }
          </AnimatePresence>
          {!open && unread > 0 && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center px-1 shadow"
            >
              {unread > 99 ? "99+" : unread}
            </motion.span>
          )}
        </motion.button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-[420px] overflow-hidden">
      {ChatUI}
    </div>
  );
}
