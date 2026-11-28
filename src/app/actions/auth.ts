"use server";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { signUpSchema } from "@/lib/validations";

export interface RegisterResult {
  ok: boolean;
  message?: string;
  redirectTo?: string;
}

export async function registerUserAction(input: {
  fullName: string;
  email: string;
  phone?: string;
  role: "tourist" | "provider";
  password: string;
  confirmPassword: string;
}): Promise<RegisterResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Supabase environment variables are not configured.",
    };
  }

  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.errors[0]?.message ||
        "Please check your registration details.",
    };
  }

  const safeRole = parsed.data.role === "provider" ? "provider" : "tourist";
  const targetPath =
    safeRole === "provider" ? "/provider/onboarding" : "/dashboard";

  if (isServiceRoleConfigured()) {
    try {
      const adminClient = createAdminSupabaseClient();
      const { error: createError } = await adminClient.auth.admin.createUser({
        email: parsed.data.email,
        password: parsed.data.password,
        email_confirm: true,
        user_metadata: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
          role: safeRole,
        },
      });

      if (createError) {
        if (createError.message.toLowerCase().includes("already been registered")) {
          return {
            ok: false,
            message:
              "An account with this email already exists. Please log in instead.",
          };
        }
        return { ok: false, message: createError.message };
      }

      const serverClient = await createServerSupabaseClient();
      const { error: loginError } = await serverClient.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (loginError) {
        return {
          ok: false,
          message: `Account created, but automatic sign-in failed: ${loginError.message}. Please log in.`,
        };
      }

      return { ok: true, redirectTo: targetPath };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error ? err.message : "Server registration failed.",
      };
    }
  }

  const serverClient = await createServerSupabaseClient();
  const { data, error } = await serverClient.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone || null,
        role: safeRole,
      },
    },
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  if (data.session) {
    return { ok: true, redirectTo: targetPath };
  }

  return {
    ok: false,
    message:
      "Account created! Please confirm your email address or configure SUPABASE_SERVICE_ROLE_KEY.",
  };
}

export async function changeOwnPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase is not configured." };
  }

  if (!input.currentPassword) {
    return { ok: false, message: "Please enter your current password." };
  }
  if (input.newPassword.length < 8) {
    return {
      ok: false,
      message: "New password must be at least 8 characters long.",
    };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, message: "New password and confirmation do not match." };
  }
  if (input.newPassword === input.currentPassword) {
    return {
      ok: false,
      message: "New password must be different from your current password.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { ok: false, message: "You must be logged in to change your password." };
  }

  // Verify the current password first
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.currentPassword,
  });

  if (verifyErr) {
    return { ok: false, message: "Current password is incorrect." };
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: input.newPassword,
  });

  if (updateErr) {
    return { ok: false, message: updateErr.message };
  }

  return {
    ok: true,
    message: "Your password has been changed successfully.",
  };
}
