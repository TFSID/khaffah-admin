/**
 * Base URL backend untuk dipakai di server (SSR, Server Actions, API routes).
 *
 * Prioritas pembacaan URL:
 * 1. NEXT_INTERNAL_API  → URL internal Docker network (service name), contoh: http://backend-green:8000
 *                         Diset via environment di docker-compose, BUKAN di .env root yang di-build.
 * 2. NEXT_PUBLIC_API   → Fallback: URL publik yang dikonfigurasi di .env root.
 * 3. http://127.0.0.1:8000 → Last-resort fallback untuk development lokal tanpa Docker.
 *
 * Catatan: 127.0.0.1 di dalam Docker Container = container itu sendiri, bukan host!
 * Gunakan NEXT_INTERNAL_API agar proxy server-side bisa menjangkau backend container.
 */
export function getServerApiBaseUrl(): string {
  // Prioritas 1: Internal Docker network URL (runtime env, tidak perlu build ulang)
  const internal = process.env.NEXT_INTERNAL_API;
  if (internal && internal.trim()) {
    return internal.trim().replace(/\/+$/, "");
  }

  // Prioritas 2: Public API URL dari .env
  const pub = process.env.NEXT_PUBLIC_API;
  if (pub && pub.trim()) {
    return pub.trim().replace(/\/+$/, "");
  }

  // Prioritas 3: Last-resort untuk dev lokal
  return "http://127.0.0.1:8000";
}
