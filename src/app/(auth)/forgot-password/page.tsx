"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SupabaseSetupBanner } from "@/components/ui/SupabaseSetupBanner";
import { Mail, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <div className="px-4 py-10">
        <SupabaseSetupBanner featureName="Password Recovery" />
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (!email.includes("@")) {
      setStatus({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setStatus({ type: "error", text: error.message });
        return;
      }

      setStatus({
        type: "success",
        text: "If an account exists for that email, a secure password reset link has been sent.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-3xl border border-mist-200 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-stone-900 mb-2">Reset Password</h1>
        <p className="text-sm text-stone-600 mb-6">
          Enter your registered email address and we will send a secure password recovery link.
        </p>

        {status && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-sm border ${
              status.type === "error"
                ? "bg-red-50 border-red-200 text-red-800"
                : "bg-zambezi-50 border-zambezi-600/30 text-zambezi-950"
            }`}
          >
            {status.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-sm font-medium text-stone-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Sending link..." : "Send Reset Link"}
          </button>
        </form>

        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-zambezi-800 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Log In
        </Link>
      </div>
    </div>
  );
}
