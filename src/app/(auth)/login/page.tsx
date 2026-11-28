"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { loginSchema } from "@/lib/validations";
import { SupabaseSetupBanner } from "@/components/ui/SupabaseSetupBanner";
import { Lock, Mail, ArrowRight } from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitNext = searchParams.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <div className="px-4 py-10">
        <SupabaseSetupBanner featureName="Account Login" />
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || "Invalid credentials");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

      if (authError) {
        setError(authError.message);
        return;
      }

      // Role-based default destination
      let roleHome = "/dashboard";
      if (authData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single();

        if (profile?.role === "admin") {
          roleHome = "/admin";
        } else if (profile?.role === "provider") {
          roleHome = "/provider";
        }
      }

      const target =
        explicitNext &&
        explicitNext.startsWith("/") &&
        !explicitNext.startsWith("//")
          ? explicitNext
          : roleHome;
      router.push(target);
      router.refresh();
    } catch {
      setError("Unable to reach authentication service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl shadow-sm border border-mist-200 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="relative hidden md:block min-h-[520px]">
          <Image
            src="/images/hero-victoria-falls.jpg"
            alt="Victoria Falls at sunset"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zambezi-950/90 via-zambezi-950/30 to-transparent p-8 flex flex-col justify-end text-white">
            <p className="text-xs uppercase tracking-widest text-sunset-500 font-semibold mb-2">
              Mosi-oa-Tunya · Livingstone
            </p>
            <h2 className="text-3xl font-bold leading-tight mb-2">
              Welcome back to Victoria Falls
            </h2>
            <p className="text-sm text-stone-200 leading-relaxed">
              Manage your bookings, saved itineraries, or local tourism business from one secure account.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-stone-900 mb-2">Log In</h1>
            <p className="text-sm text-stone-600">
              Sign in with your verified email and password.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700 focus:border-zambezi-700"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-stone-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-zambezi-800 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700 focus:border-zambezi-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Log In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-stone-600">
            New to Victoria Falls Marketplace?{" "}
            <Link href="/signup" className="font-semibold text-zambezi-800 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto p-12 text-center text-stone-500">Loading...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
