import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-zambezi-700">
        404 · Page Not Found
      </p>
      <h1 className="text-4xl font-bold text-stone-900">
        We couldn&apos;t find that page
      </h1>
      <p className="text-sm text-stone-600">
        The experience or page you requested may have been moved or unpublished.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold"
        >
          Back to Homepage
        </Link>
        <Link
          href="/explore"
          className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-800 text-sm font-semibold"
        >
          Explore Services
        </Link>
      </div>
    </div>
  );
}
