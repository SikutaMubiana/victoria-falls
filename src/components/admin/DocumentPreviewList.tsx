"use client";

import { useState } from "react";
import { FileText, Eye, ExternalLink, X } from "lucide-react";

interface DocItem {
  id: string;
  document_type: string;
  file_name: string;
  mime_type?: string;
}

interface DocumentPreviewListProps {
  documents: DocItem[];
  supabaseReady: boolean;
}

export function DocumentPreviewList({
  documents,
  supabaseReady,
}: DocumentPreviewListProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    url: string;
    fileName: string;
    mimeType: string;
    documentType: string;
  } | null>(null);

  async function inspectDocument(docId: string) {
    if (!supabaseReady) return;
    setError(null);
    setLoadingId(docId);
    try {
      const res = await fetch(`/api/admin/documents/${docId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load signed document URL.");
        return;
      }
      setPreview({
        url: data.url,
        fileName: data.fileName,
        mimeType: data.mimeType || "",
        documentType: data.documentType || "",
      });
    } catch {
      setError("Network error while generating signed document preview.");
    } finally {
      setLoadingId(null);
    }
  }

  if (documents.length === 0) {
    return (
      <p className="text-xs text-stone-500 bg-mist-50 border border-mist-200 p-3 rounded-xl">
        No verification documents uploaded yet.
      </p>
    );
  }

  return (
    <>
      <div className="bg-mist-50 border border-mist-200 p-3.5 rounded-xl space-y-2">
        <p className="text-xs font-semibold text-stone-700">
          Uploaded Verification Documents ({documents.length}):
        </p>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
            {error}
          </p>
        )}

        <ul className="space-y-1.5">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-mist-200 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-zambezi-700 shrink-0" />
                <span className="font-medium text-stone-900 truncate">
                  {doc.file_name}
                </span>
                <span className="uppercase text-[10px] px-2 py-0.5 rounded-full bg-mist-100 text-stone-600 shrink-0">
                  {doc.document_type.replace("_", " ")}
                </span>
              </div>

              <button
                type="button"
                disabled={!supabaseReady || loadingId === doc.id}
                onClick={() => inspectDocument(doc.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zambezi-800 hover:bg-zambezi-700 text-white text-[11px] font-semibold disabled:opacity-40"
              >
                <Eye className="w-3.5 h-3.5" />
                {loadingId === doc.id ? "Signing..." : "Inspect Document"}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Secure 60-Second Signed URL Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-mist-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-zambezi-700 font-semibold">
                  Private Verification Document (60s Signed URL)
                </p>
                <h3 className="font-bold text-stone-900 truncate">
                  {preview.fileName}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={preview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zambezi-800 text-white text-xs font-semibold hover:bg-zambezi-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-mist-100"
                  aria-label="Close document preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-stone-100 p-4 flex items-center justify-center min-h-[420px]">
              {preview.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  alt={preview.fileName}
                  className="max-w-full max-h-[72vh] rounded-xl shadow-sm object-contain"
                />
              ) : (
                <iframe
                  src={preview.url}
                  title={preview.fileName}
                  className="w-full h-[72vh] rounded-xl bg-white border border-mist-200"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
