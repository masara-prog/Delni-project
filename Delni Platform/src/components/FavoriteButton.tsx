import React, { useEffect, useState } from "react";
import { FavoriteType, useFavorites } from "@/lib/favorites";
import { getStoredSession } from "@/lib/api";
import { platformNotify } from "@/components/PlatformAlert";

interface FavoriteButtonProps {
  itemType: FavoriteType;
  itemId: string;
  itemTitle?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export const FavoriteButton: React.FC<FavoriteButtonProps> = ({
  itemType,
  itemId,
  itemTitle,
  className = "",
  size = "md",
  showLabel = false,
}) => {
  const { isFavorite, toggle } = useFavorites();
  const [animating, setAnimating] = useState(false);
  // Favourites belong to tourists: the guide, transport company, driver and admin see no heart at all
  // (a visitor still sees it, and is asked to sign in as a tourist)
  const [role, setRole] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setRole(getStoredSession().role);
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  const active = isFavorite(itemType, itemId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimating(true);
    setTimeout(() => setAnimating(false), 400);

    const res = await toggle(itemType, itemId, itemTitle);
    // The platform's shared toast (same look as every other confirmation)
    if (res?.message) platformNotify(res.message, /^\s*تم/.test(res.message) ? "success" : "info");
  };

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-9 h-9 sm:w-10 sm:h-10 text-sm",
    lg: "w-11 h-11 text-base",
  };

  const heartSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  if (role && role !== "tourist") return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={active ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
      title={active ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
      className={`rounded-full flex items-center justify-center transition duration-200 cursor-pointer select-none ${
        active
          ? "bg-rose-600 text-white border-2 border-rose-500 hover:bg-rose-700 shadow-md"
          : "bg-white/95 text-rose-600 hover:text-rose-700 hover:bg-white border-2 border-rose-200/90 hover:border-rose-400 shadow-md backdrop-blur-md"
      } ${showLabel ? "px-3.5 h-9 w-auto gap-1.5" : sizeClasses[size]} ${animating ? "scale-125" : "hover:scale-105 active:scale-95"} ${className}`}
    >
      <svg
        className={`${heartSizes[size]} transition duration-200 drop-shadow-xs ${
          active
            ? "fill-white stroke-white stroke-[1.8]"
            : "fill-transparent stroke-rose-600 hover:fill-rose-50/80 stroke-[2.4]"
        }`}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
        />
      </svg>
      {showLabel && (
        <span className="text-[11px] font-black mr-1 text-inherit">
          {active ? "بالمفضلة" : "إضافة للمفضلة"}
        </span>
      )}
    </button>
  );
};
