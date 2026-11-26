"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Upload, Star, Trash2, CheckCircle2, ImagePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  setListingCoverPhotoAction,
  deleteListingPhotoAction,
} from "@/app/actions/provider";
import type { ListingMedia } from "@/types/marketplace";

interface ListingPhotoManagerProps {
  listingId: string;
  userId: string;
  initialMedia: ListingMedia[];
  supabaseReady: boolean;
}

export function ListingPhotoManager({
  listingId,
  userId,
  initialMedia,
  supabaseReady,
}: ListingPhotoManagerProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0 || !supabaseReady) return;
    setFeedback(null);

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    for (const file of files) {
      if (!allowed.includes(file.type)) {
        setFeedback({
          type: "error",
          text: `${file.name}: Only JPG, PNG, and WEBP images are supported.`,
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFeedback({
          type: "error",
          text: `${file.name}: Image must be smaller than 5 MB.`,
        });
        return;
      }
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const hasCoverAlready = initialMedia.some((m) => m.is_cover);
      let uploadedCount = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${userId}/${listingId}/${Date.now()}-${i}-${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from("listing-media")
          .upload(storagePath, file, { upsert: false });

        if (uploadErr) {
          setFeedback({ type: "error", text: uploadErr.message });
          return;
        }

        const { data: pub } = supabase.storage
          .from("listing-media")
          .getPublicUrl(storagePath);

        const { error: insertErr } = await supabase
          .from("listing_media")
          .insert({
            listing_id: listingId,
            url: pub.publicUrl,
            storage_path: storagePath,
            alt_text: file.name.replace(/\.[^.]+$/, ""),
            is_cover: !hasCoverAlready && i === 0,
            sort_order: initialMedia.length + i + 1,
          });

        if (insertErr) {
          setFeedback({ type: "error", text: insertErr.message });
          return;
        }
        uploadedCount++;
      }

      setFeedback({
        type: "success",
        text: `Uploaded ${uploadedCount} photo${uploadedCount === 1 ? "" : "s"} to gallery.`,
      });
      e.target.value = "";
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function handleSetCover(mediaId: string) {
    setBusyId(mediaId);
    setFeedback(null);
    try {
      const res = await setListingCoverPhotoAction(listingId, mediaId);
      setFeedback({ type: res.ok ? "success" : "error", text: res.message });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(mediaId: string) {
    setBusyId(mediaId);
    setFeedback(null);
    try {
      const res = await deleteListingPhotoAction(listingId, mediaId);
      setFeedback({ type: res.ok ? "success" : "error", text: res.message });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 space-y-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-zambezi-700" />
            Photo Gallery ({initialMedia.length})
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Upload multiple JPG, PNG, or WEBP photos (up to 5 MB each). Choose your best shot as the Cover Photo.
          </p>
        </div>

        <label
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-xs font-semibold cursor-pointer transition-colors ${
            !supabaseReady || uploading ? "opacity-50 pointer-events-none" : ""
          }`}
        >
          <Upload className="w-4 h-4" />
          {uploading ? "Uploading Photos..." : "Upload Photos"}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={!supabaseReady || uploading}
            onChange={handleFiles}
            className="hidden"
          />
        </label>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-zambezi-50 border-zambezi-600/30 text-zambezi-950"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" && (
            <CheckCircle2 className="w-4 h-4 text-zambezi-700 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {initialMedia.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-mist-200 bg-mist-50 text-center text-xs text-stone-500">
          No photos uploaded yet. Upload high-resolution photos of your lodge, boat, tour, or experience to attract international bookings.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {initialMedia.map((photo) => (
            <div
              key={photo.id}
              className="rounded-2xl border border-mist-200 overflow-hidden bg-mist-50 flex flex-col"
            >
              <div className="relative aspect-[16/10] w-full bg-stone-200">
                <Image
                  src={photo.url}
                  alt={photo.alt_text || "Listing photo"}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
                {photo.is_cover && (
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-sunset-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs">
                    <Star className="w-3 h-3 fill-white" />
                    Cover Photo
                  </span>
                )}
              </div>

              <div className="p-2.5 flex items-center justify-between gap-2 bg-white">
                {!photo.is_cover ? (
                  <button
                    type="button"
                    disabled={busyId === photo.id}
                    onClick={() => handleSetCover(photo.id)}
                    className="text-xs font-semibold text-zambezi-800 hover:underline disabled:opacity-40"
                  >
                    Set as Cover
                  </button>
                ) : (
                  <span className="text-[11px] text-stone-500">Primary card photo</span>
                )}

                <button
                  type="button"
                  disabled={busyId === photo.id}
                  onClick={() => handleDelete(photo.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
