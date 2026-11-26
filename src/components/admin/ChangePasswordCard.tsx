"use client";

import { useState } from "react";
import { KeyRound, CheckCircle2 } from "lucide-react";
import { changeOwnPasswordAction } from "@/app/actions/auth";

interface ChangePasswordCardProps {
  supabaseReady: boolean;
}

export function ChangePasswordCard({ supabaseReady }: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setFeedback({ type: res.ok ? "success" : "error", text: res.message });
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 shadow-xs">
      <div className="flex items-center gap-2.5 mb-1">
        <KeyRound className="w-5 h-5 text-zambezi-800" />
        <h2 className="text-xl font-bold text-stone-900">
          Admin Account Security — Change Password
        </h2>
      </div>
      <p className="text-sm text-stone-600 mb-5">
        Update your administrator login password anytime. Use at least 8 characters with letters, numbers, and symbols.
      </p>

      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-xl text-sm border flex items-start gap-2 ${
            feedback.type === "success"
              ? "bg-zambezi-50 border-zambezi-600/30 text-zambezi-950"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" && (
            <CheckCircle2 className="w-4 h-4 text-zambezi-700 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        <div>
          <label
            htmlFor="admin-current-password"
            className="block text-xs font-semibold text-stone-700 mb-1"
          >
            Current Password
          </label>
          <input
            id="admin-current-password"
            type="password"
            required
            disabled={!supabaseReady}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700 disabled:bg-mist-50"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="admin-new-password"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              New Password (8+ chars)
            </label>
            <input
              id="admin-new-password"
              type="password"
              required
              minLength={8}
              disabled={!supabaseReady}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create new password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700 disabled:bg-mist-50"
            />
          </div>
          <div>
            <label
              htmlFor="admin-confirm-password"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              Confirm New Password
            </label>
            <input
              id="admin-confirm-password"
              type="password"
              required
              minLength={8}
              disabled={!supabaseReady}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700 disabled:bg-mist-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!supabaseReady || saving}
          className="px-5 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold transition-colors disabled:opacity-40"
        >
          {saving ? "Updating Password..." : "Change Password"}
        </button>
      </form>
    </div>
  );
}
