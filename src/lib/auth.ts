import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { UserRole } from "./store";

const ACCESS_CODE = "AKK2026";

export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  studentId?: string;
}

export function useAuth() {
  const [accessGranted, setAccessGranted] = useState(() => {
    return sessionStorage.getItem("amv_access") === "true";
  });
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const generation = useRef(0);
  const resolveRole = useCallback(async (user: User) => {
    const request = ++generation.current;
    setLoading(true);
    setAuthError("");
    try {
      const { data: roles, error: rolesError } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      if (rolesError) throw rolesError;
      const role: UserRole = roles?.some(r => r.role === "admin") ? "admin" : "student";
      let studentId: string | undefined;
      if (role === "student") {
        if (!user.email_confirmed_at) throw new Error("Please verify your email before continuing.");
        const { data: profile, error: profileError } = await supabase.from("students")
          .select("id").eq("user_id", user.id).maybeSingle();
        if (profileError) throw profileError;
        studentId = profile?.id;
        // Legacy records are only linked when a verified email matches an unclaimed record.
        if (!studentId && user.email) {
          const { data: unlinked, error: linkError } = await supabase.from("students")
            .select("id").eq("email", user.email.toLowerCase()).is("user_id", null).maybeSingle();
          if (linkError) throw linkError;
          if (unlinked) {
            const { data: linked, error: updateError } = await supabase.from("students")
              .update({ user_id: user.id }).eq("id", unlinked.id).is("user_id", null).select("id").maybeSingle();
            if (updateError) throw updateError;
            studentId = linked?.id;
          }
        }
      }
      if (request !== generation.current) return false;
      setAppUser({ id: user.id, email: user.email ?? "", role, studentId });
      return true;
    } catch (err: any) {
      if (request === generation.current) {
        setAppUser(null);
        setAuthError(err?.message || "Could not load your account. Try again.");
      }
      return false;
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return false;
    setSupabaseUser(user);
    return await resolveRole(user);
  }, [resolveRole]);

  useEffect(() => {
    let mounted = true;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        setSupabaseUser(user);
        return;
      }
      if (pending) clearTimeout(pending);
      ++generation.current;
      setSupabaseUser(user);
      if (!user) {
        setAppUser(null);
        setAuthError("");
        setLoading(false);
        return;
      }
      setLoading(true);
      pending = setTimeout(() => { if (mounted) void resolveRole(user); }, 0);
    });
    return () => {
      mounted = false;
      ++generation.current;
      subscription.unsubscribe();
      if (pending) clearTimeout(pending);
    };
  }, [resolveRole]);

  const verifyAccessCode = useCallback((code: string): boolean => {
    if (code.trim().toUpperCase() === ACCESS_CODE) {
      setAccessGranted(true);
      sessionStorage.setItem("amv_access", "true");
      return true;
    }
    return false;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) return { success: false, error: error.message };
    return { success: true };
  }, []);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    ++generation.current;
    setAppUser(null);
    setSupabaseUser(null);
  }, []);

  return { accessGranted, user: appUser, supabaseUser, loading, authError, refreshProfile, verifyAccessCode, login, logout };
}
