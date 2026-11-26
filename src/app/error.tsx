"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-red-700">
        Something went wrong
      </p>
      <h1 className="text-3xl font-bold text-stone-900">
        Unexpected Application Error
      </h1>
      <p className="text-sm text-stone-600">
        {error.message || "Please try again or contact Livingstone support."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold"
      >
        Try Again
      </button>
    </div>
  );
}
