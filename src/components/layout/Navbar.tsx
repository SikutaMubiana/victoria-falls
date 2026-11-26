"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Menu,
  X,
  User,
  Briefcase,
  ShieldCheck,
  LogOut,
  Heart,
  LayoutDashboard,
} from "lucide-react";
import type { Profile } from "@/types/marketplace";
import { createClient } from "@/lib/supabase/client";
import { CurrencySwitcher } from "@/components/providers/CurrencyProvider";

interface NavbarProps {
  profile: Profile | null;
  supabaseReady: boolean;
}

export function Navbar({ profile, supabaseReady }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [logoutToast, setLogoutToast] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const showUserDashboardLink = !supabaseReady || Boolean(profile);
  const showProviderLink = true;
  const showAdminLink = !supabaseReady || profile?.role === "admin";

  async function handleLogout() {
    if (!supabaseReady) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setLogoutModalOpen(false);
      setMobileOpen(false);
      setLogoutToast(true);
      router.push("/");
      router.refresh();
      setTimeout(() => setLogoutToast(false), 3200);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-mist-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="w-9 h-9 rounded-xl bg-zambezi-800 text-white flex items-center justify-center shadow-sm group-hover:bg-zambezi-700 transition-colors">
              <Compass className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <span className="font-serif font-bold text-lg text-zambezi-950 block">
                Victoria Falls
              </span>
              <span className="text-[11px] uppercase tracking-widest text-stone-500 font-medium block">
                Livingstone Marketplace
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
            <Link
              href="/explore"
              className={`px-3 py-2 rounded-lg transition-colors ${isActive("/explore")
                  ? "bg-zambezi-50 text-zambezi-800 font-semibold"
                  : "text-stone-700 hover:bg-mist-100 hover:text-zambezi-900"
                }`}
            >
              Explore
            </Link>
            <Link
              href="/categories/tours"
              className={`px-3 py-2 rounded-lg transition-colors ${pathname.startsWith("/categories")
                  ? "bg-zambezi-50 text-zambezi-800 font-semibold"
                  : "text-stone-700 hover:bg-mist-100 hover:text-zambezi-900"
                }`}
            >
              Categories
            </Link>

            {showUserDashboardLink && (
              <Link
                href="/dashboard"
                className={`px-3 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 ${isActive("/dashboard")
                    ? "bg-zambezi-50 text-zambezi-800 font-semibold"
                    : "text-stone-700 hover:bg-mist-100 hover:text-zambezi-900"
                  }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                User Dashboard
              </Link>
            )}

            {showProviderLink && (
              <Link
                href="/provider"
                className={`px-3 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 ${isActive("/provider")
                    ? "bg-zambezi-50 text-zambezi-800 font-semibold"
                    : "text-stone-700 hover:bg-mist-100 hover:text-zambezi-900"
                  }`}
              >
                <Briefcase className="w-4 h-4" />
                Provider Portal
              </Link>
            )}

            {showAdminLink && (
              <Link
                href="/admin"
                className={`px-3 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 ${isActive("/admin")
                    ? "bg-amber-50 text-amber-900 font-semibold"
                    : "text-amber-800 hover:bg-amber-50"
                  }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin
              </Link>
            )}
          </nav>

          {/* Desktop Auth Controls */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <CurrencySwitcher />
            {profile ? (
              <>
                <Link
                  href="/dashboard/wishlists"
                  className="p-2 text-stone-600 hover:text-zambezi-800 hover:bg-mist-100 rounded-lg transition-colors"
                  title="Saved Wishlists"
                >
                  <Heart className="w-4 h-4" />
                </Link>
                <Link
                  href={
                    profile.role === "admin"
                      ? "/admin"
                      : profile.role === "provider"
                        ? "/provider"
                        : "/dashboard"
                  }
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-mist-100 hover:bg-mist-200 text-stone-800 text-sm font-medium transition-colors"
                >
                  <User className="w-4 h-4 text-zambezi-800" />
                  <span className="max-w-[120px] truncate">
                    {profile.full_name || profile.email}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-stone-700 hover:bg-mist-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-zambezi-800 text-white hover:bg-zambezi-700 shadow-sm transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-stone-700 hover:bg-mist-100"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-mist-200 px-4 py-4 space-y-2 shadow-lg">
            <div className="pb-2 mb-2 border-b border-mist-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                Display Currency
              </span>
              <CurrencySwitcher compact />
            </div>
            <Link
              href="/explore"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-mist-100"
            >
              Explore Services
            </Link>
            <Link
              href="/categories/tours"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-mist-100"
            >
              Browse Categories
            </Link>
            {showUserDashboardLink && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-mist-100"
              >
                User Dashboard
              </Link>
            )}
            <Link
              href="/provider"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-mist-100"
            >
              Service Provider Portal
            </Link>
            {showAdminLink && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-amber-900 font-medium hover:bg-amber-50"
              >
                Admin Dashboard
              </Link>
            )}
            <div className="pt-3 mt-2 border-t border-mist-200 space-y-2">
              {profile ? (
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(true)}
                  className="w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-lg text-red-700 font-medium hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4" />
                  Logout ({profile.full_name || profile.email})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="text-center py-2.5 rounded-lg border border-stone-300 font-semibold text-stone-800"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="text-center py-2.5 rounded-lg bg-zambezi-800 text-white font-semibold"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-mist-200">
            <h3 className="text-xl font-bold text-stone-900 mb-2">Confirm Logout</h3>
            <p className="text-sm text-stone-600 mb-6">
              Are you sure you want to log out of your Victoria Falls Marketplace account?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 hover:bg-mist-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {signingOut ? "Signing out..." : "Yes, Log Out"}
              </button>
            </div>
          </div>
        </div>
      )}

      {logoutToast && (
        <div
          role="alert"
          className="fixed top-5 right-5 z-50 bg-zambezi-800 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium"
        >
          You have successfully logged out.
        </div>
      )}
    </>
  );
}
