import { Database, Terminal } from "lucide-react";

interface SupabaseSetupBannerProps {
  featureName: string;
}

export function SupabaseSetupBanner({ featureName }: SupabaseSetupBannerProps) {
  return (
    <div className="max-w-2xl mx-auto my-12 bg-white border border-amber-300 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
          <Database className="w-5 h-5" />
        </div>
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-stone-900">
            Connect Supabase to Enable {featureName}
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            This marketplace never uses browser <code className="bg-mist-100 px-1.5 py-0.5 rounded">localStorage</code> for user accounts, bookings, or business records. To activate live authentication, PostgreSQL persistence, and role-based security:
          </p>
          <ol className="list-decimal list-inside text-sm text-stone-700 space-y-1.5">
            <li>Create a free project at Supabase and copy your Project URL and Anon Key.</li>
            <li>
              Copy <code className="bg-mist-100 px-1.5 py-0.5 rounded">.env.example</code> to{" "}
              <code className="bg-mist-100 px-1.5 py-0.5 rounded">.env.local</code> and add your credentials.
            </li>
            <li>
              Run the SQL files in{" "}
              <code className="bg-mist-100 px-1.5 py-0.5 rounded">supabase/migrations/</code> (0001 → 0005) and{" "}
              <code className="bg-mist-100 px-1.5 py-0.5 rounded">supabase/seed.sql</code> in the Supabase SQL Editor.
            </li>
            <li>Restart the Next.js server (<code className="bg-mist-100 px-1.5 py-0.5 rounded">npm run dev</code>).</li>
          </ol>
          <div className="pt-2 flex items-center gap-2 text-xs text-stone-500">
            <Terminal className="w-4 h-4" />
            <span>Public browsing of the Victoria Falls demo catalog works immediately without credentials.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
