"use client";

import { useState } from "react";
import Image from "next/image";
import { Images } from "lucide-react";
import type { ListingMedia } from "@/types/marketplace";

interface ListingGalleryProps {
  title: string;
  media: ListingMedia[];
}

export function ListingGallery({ title, media }: ListingGalleryProps) {
  const ordered = [...media].sort((a, b) => {
    if (a.is_cover && !b.is_cover) return -1;
    if (!a.is_cover && b.is_cover) return 1;
    return a.sort_order - b.sort_order;
  });

  const photos =
    ordered.length > 0
      ? ordered
      : [
          {
            id: "fallback",
            listing_id: "",
            url: "/images/hero-victoria-falls.jpg",
            storage_path: null,
            alt_text: title,
            is_cover: true,
            sort_order: 0,
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const current = photos[activeIndex] || photos[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/9] w-full rounded-3xl overflow-hidden border border-mist-200 bg-mist-100 shadow-xs">
        <Image
          src={current.url}
          alt={current.alt_text || title}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
        {photos.length > 1 && (
          <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-xs font-medium inline-flex items-center gap-1.5">
            <Images className="w-3.5 h-3.5" />
            {activeIndex + 1} / {photos.length}
          </span>
        )}
      </div>

      {photos.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                idx === activeIndex
                  ? "border-zambezi-800 ring-2 ring-zambezi-700/30"
                  : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              <Image
                src={photo.url}
                alt={photo.alt_text || `${title} photo ${idx + 1}`}
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
