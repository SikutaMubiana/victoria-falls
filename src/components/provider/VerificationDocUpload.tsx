"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface VerificationDocUploadProps {
  businessId: string;
  userId: string;
}

export function VerificationDocUpload({
  businessId,
  userId,
}: VerificationDocUploadProps) {
  const router = useRouter();
  const [docType, setDocType] = useState("zta_license");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: "error", text: "Document must be smaller than 10 MB." });
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${userId}/${Date.now()}-${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from("verification-docs")
        .upload(storagePath, file, { upsert: false });

      if (uploadErr) {
        setFeedback({ type: "error", text: uploadErr.message });
        return;
      }

      const { error: dbErr } = await supabase.from("business_documents").insert({
        business_id: businessId,
        document_type: docType,
        file_name: file.name,
        storage_path: storagePath,
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
      });

      if (dbErr) {
        setFeedback({ type: "error", text: dbErr.message });
        return;
      }

      setFeedback({
        type: "success",
        text: `${file.name} uploaded securely to private verification storage.`,
      });
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="p-4 rounded-2xl bg-mist-50 border border-mist-200 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <select
          value={docType}
          onChange={(e) => setDocType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium"
        >
          <option value="zta_license">Zambia Tourism Agency (ZTA) License</option>
          <option value="pacra_cert">PACRA Business Registration</option>
          <option value="insurance">Public Liability Insurance</option>
          <option value="id_document">Director / Guide National ID</option>
        </select>

        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-xs font-semibold cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload PDF / Image"}
          <input
            type="file"
            accept=".pdf,image/jpeg,image/png"
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {feedback && (
        <p
          className={`text-xs flex items-center gap-1.5 ${
            feedback.type === "success" ? "text-zambezi-800" : "text-red-700"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 className="w-4 h-4" />}
          {feedback.text}
        </p>
      )}
    </div>
  );
}
