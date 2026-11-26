"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { signUpSchema } from "@/lib/validations";
import { registerUserAction } from "@/app/actions/auth";
import { SupabaseSetupBanner } from "@/components/ui/SupabaseSetupBanner";
import { Briefcase, Compass } from "lucide-react";

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole =
    searchParams.get("role") === "provider" ? "provider" : "tourist";

  const [role, setRole] = useState<"tourist" | "provider">(initialRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <div className="px-4 py-10">
        <SupabaseSetupBanner featureName="Account Registration" />
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = signUpSchema.safeParse({
      fullName,
      email,
      phone,
      role,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || "Please check your details.");
      return;
    }

    setLoading(true);
    try {
      const result = await registerUserAction({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        role: parsed.data.role,
        password: parsed.data.password,
        confirmPassword: parsed.data.confirmPassword,
      });

      if (!result.ok) {
        setError(result.message || "Registration failed.");
        return;
      }

      router.push(result.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Registration failed. Please verify your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl shadow-sm border border-mist-200 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="relative hidden md:block min-h-[600px]">
          <Image
            src="/images/cat-tours.jpg"
            alt="Sunset cruise on the Upper Zambezi River"
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zambezi-950/90 via-zambezi-950/35 to-transparent p-8 flex flex-col justify-end text-white">
            <p className="text-xs uppercase tracking-widest text-sunset-500 font-semibold mb-2">
              Join the Marketplace
            </p>
            <h2 className="text-3xl font-bold leading-tight mb-2">
              Plan unforgettable Victoria Falls journeys — or grow your local business
            </h2>
            <p className="text-sm text-stone-200 leading-relaxed">
              Verified bookings, transparent pricing, and direct connection between international visitors and Livingstone providers.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <h1 className="text-3xl font-bold text-stone-900 mb-1.5">Create Account</h1>
          <p className="text-sm text-stone-600 mb-6">
            Choose whether you are visiting Victoria Falls or registering a tourism business.
          </p>

          {/* Role Toggle */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setRole("tourist")}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                role === "tourist"
                  ? "border-zambezi-800 bg-zambezi-50 text-zambezi-950 ring-1 ring-zambezi-800"
                  : "border-stone-200 hover:border-stone-300 text-stone-700"
              }`}
            >
              <Compass className="w-5 h-5 mb-1.5 text-zambezi-800" />
              <p className="text-sm font-semibold">Traveller / Tourist</p>
              <p className="text-xs text-stone-500">Book tours, stays & plans</p>
            </button>
            <button
              type="button"
              onClick={() => setRole("provider")}
              className={`p-3.5 rounded-xl border text-left transition-all ${
                role === "provider"
                  ? "border-zambezi-800 bg-zambezi-50 text-zambezi-950 ring-1 ring-zambezi-800"
                  : "border-stone-200 hover:border-stone-300 text-stone-700"
              }`}
            >
              <Briefcase className="w-5 h-5 mb-1.5 text-sunset-600" />
              <p className="text-sm font-semibold">Service Provider</p>
              <p className="text-xs text-stone-500">List & manage services</p>
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-stone-700 mb-1">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Chanda Mulenga"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-stone-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+260 97 123 4567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1">
                  Password (8+ chars)
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-stone-700 mb-1">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {loading
                ? "Creating account & signing in..."
                : role === "provider"
                  ? "Create Provider Account"
                  : "Create Traveller Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-zambezi-800 hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto p-12 text-center text-stone-500">Loading...</div>}>
      <SignUpContent />
    </Suspense>
  );
}
