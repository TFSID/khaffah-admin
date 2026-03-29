import type { UmrahPackage } from "@/typing/umrah-package-list";

/** Normalisasi body list paket dari response axios/React Query (data array atau nested). */
export function packagesFromUmrahListQuery(umrahData: unknown): UmrahPackage[] {
  const body = (umrahData as { data?: { data?: unknown } } | undefined)?.data;
  const raw = body?.data;
  if (Array.isArray(raw)) return raw as UmrahPackage[];
  if (
    raw &&
    typeof raw === "object" &&
    Array.isArray((raw as { data?: UmrahPackage[] }).data)
  ) {
    return (raw as { data: UmrahPackage[] }).data;
  }
  return [];
}
