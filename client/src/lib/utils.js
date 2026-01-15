import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Resolve relative image paths to absolute URLs using API base
export const resolveImageUrl = (p) => {
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
  const normalized = p.startsWith('/') ? p : `/${p}`;
  return `${base}${normalized}`;
};

// Add cache-busting param so browser reloads the latest image
export const withCacheBust = (url, token) => {
  if (!url) return '';
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${token ?? Date.now()}`;
};
