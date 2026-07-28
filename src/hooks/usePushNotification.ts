import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { PaymentStatus } from "@/lib/store";

export function usePushNotification() {
  const sendPush = useCallback(async (payload: {
    title: string;
    message: string;
    studentIds?: string[];
    toAll?: boolean;
  }) => {
    try {
      const { error } = await supabase.functions.invoke("send-notification", {
        body: {
          title: payload.title,
          message: payload.message,
          url: "https://amvseason.vercel.app/",
          externalIds: payload.studentIds || [],
          segment: payload.toAll ? "All" : undefined,
        },
      });
      if (error) console.error("Push error:", error);
    } catch (err) {
      console.error("Push failed:", err);
    }
  }, []);

  // Payment paid/pending/late
  const notifyPaymentUpdate = useCallback(
    async (studentName: string, studentId: string, status: PaymentStatus) => {
      const emoji = status === "paid" ? "✅" : status === "late" ? "⚠️" : "⏳";
      const text =
        status === "paid" ? "கட்டணம் செலுத்தப்பட்டது!" :
        status === "late" ? "கட்டணம் தாமதம்! உடனே செலுத்துங்கள்." :
        "கட்டணம் நிலுவையில் உள்ளது.";
      await sendPush({
        title: `${emoji} AMV Season — Payment Update`,
        message: `${studentName}: ${text}`,
        studentIds: [studentId],
      });
    },
    [sendPush]
  );

  // Student message
  const notifyStudentMessage = useCallback(
    async (studentName: string, studentId: string, messageText: string) => {
      await sendPush({
        title: `💬 AMV Season — உங்களுக்கு message`,
        message: `${studentName}: ${messageText.slice(0, 100)}`,
        studentIds: [studentId],
      });
    },
    [sendPush]
  );

  // Announcement — எல்லாருக்கும்
  const notifyAnnouncement = useCallback(
    async (title: string, message: string, urgent: boolean) => {
      await sendPush({
        title: urgent
          ? `🚨 AMV Season — அவசர அறிவிப்பு: ${title}`
          : `📢 AMV Season — ${title}`,
        message: message.slice(0, 150),
        toAll: true,
      });
    },
    [sendPush]
  );

  // Block/Unblock — toggleBlock is (id) => void, no boolean param
  const notifyBlockStatus = useCallback(
    async (studentName: string, studentId: string, currentlyActive: boolean) => {
      // currentlyActive=true means being blocked now
      await sendPush({
        title: currentlyActive
          ? `🚫 AMV Season — கணக்கு தடுக்கப்பட்டது`
          : `✅ AMV Season — கணக்கு திறக்கப்பட்டது`,
        message: currentlyActive
          ? `${studentName}, உங்கள் கணக்கு தற்காலிகமாக block செய்யப்பட்டது.`
          : `${studentName}, உங்கள் கணக்கு மீண்டும் active ஆனது!`,
        studentIds: [studentId],
      });
    },
    [sendPush]
  );

  // Welcome notification
  const notifyNewStudent = useCallback(
    async (studentName: string, studentId: string, autoId: string) => {
      await sendPush({
        title: `🎓 AMV Season-க்கு வரவேற்கிறோம்!`,
        message: `வணக்கம் ${studentName}! உங்கள் ID: ${autoId}.`,
        studentIds: [studentId],
      });
    },
    [sendPush]
  );

  return {
    sendPush,
    notifyPaymentUpdate,
    notifyStudentMessage,
    notifyAnnouncement,
    notifyBlockStatus,
    notifyNewStudent,
  };
}
