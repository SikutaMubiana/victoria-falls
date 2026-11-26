import { Database } from "lucide-react";

interface DashboardPreviewNoticeProps {
  portalName: string;
}

export function DashboardPreviewNotice({
  portalName,
}: DashboardPreviewNoticeProps) {
  return (
    <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3.5 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
      <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
      <div>
        <span className="font-semibold">{portalName} — Demo Preview Mode:</span>{" "}
        Displaying clearly labelled demonstration data so you can inspect the full layout and workflow. Connect Supabase in{" "}
        <code className="bg-amber-100 px-1.5 py-0.5 rounded">.env.local</code> to activate live PostgreSQL writes, real user sessions, and storage uploads.
      </div>
    </div>
  );
}
