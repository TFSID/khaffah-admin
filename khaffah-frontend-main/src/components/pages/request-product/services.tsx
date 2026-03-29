"use client";

import { Header } from "@/components/shared";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { differenceInCalendarDays } from "date-fns";
import { apiInstance } from "@/lib/axios";
import { RequestProduct } from "@/typing/request-product";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Info, Loader2, ShieldCheck, Sparkles } from "lucide-react";

interface LayananItem {
  id: number;
  nama: string;
  harga: number;
  satuan?: string;
  deskripsi?: string | null;
}

interface LayananData {
  section_wajib: { judul?: string; deskripsi?: string } | null;
  section_tambahan: { judul?: string; deskripsi?: string } | null;
  layanan_wajib: LayananItem[];
  layanan_tambahan: LayananItem[];
}

interface RequestProductServicesProps {
  onNext: () => void;
  onBack?: () => void;
}

function formatRupiah(val: number | null | undefined) {
  if (val == null || !Number.isFinite(val)) return "—";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
}

/** Label singkat untuk badge satuan */
function satuanRingkas(satuan?: string | null): string {
  const raw = (satuan ?? "").trim();
  const s = raw.toLowerCase();
  if (/pax|orang|jemaah/.test(s)) return "Per jemaah";
  if (/hari/.test(s)) return "Per hari";
  if (/malam/.test(s)) return "Per malam";
  if (/kamar/.test(s)) return "Per kamar";
  if (/unit|item|paket/.test(s)) return "Per unit";
  if (raw) return raw.replace(/^\//, "").trim() || "—";
  return "Per jemaah";
}

function toPositiveNumber(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(String(v).replace(/[^\d.-]/g, "")) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function layananLineMath(item: LayananItem, jumlahJemaah: number, durasiHari: number) {
  const base = toPositiveNumber(item.harga);
  const satuan = (item.satuan ?? "").toLowerCase();
  const perPax = /pax|orang|jemaah/.test(satuan);
  const perHari = /hari/.test(satuan);
  const mult = perPax ? Math.max(jumlahJemaah, 1) : perHari ? Math.max(durasiHari, 1) : 1;
  const subtotal = base * mult;
  const multLabel = perPax
    ? `${Math.max(jumlahJemaah, 1)} jemaah`
    : perHari
      ? `${Math.max(durasiHari, 1)} hari`
      : "1×";
  return { base, mult, subtotal, multLabel };
}

function LayananSectionShell({
  icon: Icon,
  iconClass,
  bandClass,
  title,
  description,
  children,
  footer,
}: {
  icon: typeof ShieldCheck;
  iconClass: string;
  bandClass: string;
  title: string;
  description?: string | null;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white shadow-sm overflow-hidden">
      <div className={cn("px-4 py-3 md:px-5 md:py-3.5 flex items-start gap-3 border-b border-gray-100", bandClass)}>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/90 shadow-sm border border-black/5", iconClass)}>
          <Icon className={cn("h-4 w-4", iconClass)} />
        </div>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-base md:text-lg font-bold text-gray-900 leading-tight">{title}</h2>
          {description ? (
            <p className="text-xs md:text-sm text-gray-600 mt-1 leading-relaxed">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="p-3 md:p-4">{children}</div>
      {footer}
    </div>
  );
}

/** Header kolom — hanya desktop */
function TableColHeader() {
  return (
    <div
      className="hidden md:grid md:grid-cols-12 gap-2 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 bg-gray-50/90 rounded-lg border border-gray-100 mb-2"
      aria-hidden
    >
      <div className="col-span-5">Layanan</div>
      <div className="col-span-2 text-center">Satuan</div>
      <div className="col-span-2 text-right">Harga satuan</div>
      <div className="col-span-3 text-right">Perkiraan subtotal</div>
    </div>
  );
}

const RequestProductServices = ({ onNext, onBack }: RequestProductServicesProps) => {
  const form = useFormContext<RequestProduct>();
  const tipePaket = useWatch({ control: form.control, name: "tipePaket" });
  const kategoriPaket = useWatch({ control: form.control, name: "kategoriPaket" });
  const clients = useWatch({ control: form.control, name: "clients" });
  const departureDate = useWatch({ control: form.control, name: "departureDate" });
  const returnDate = useWatch({ control: form.control, name: "returnDate" });
  const layananTambahanIds = useWatch({ control: form.control, name: "layananTambahanIds" });

  const isLaCustom = tipePaket === "la_custom";
  const [layananData, setLayananData] = useState<LayananData | null>(null);
  const [layananLoading, setLayananLoading] = useState(true);
  const [layananError, setLayananError] = useState(false);

  useEffect(() => {
    setLayananLoading(true);
    setLayananError(false);
    apiInstance
      .get("/api/layanan-paket-request/list")
      .then((res) => {
        const d = res?.data?.data;
        if (d) {
          setLayananData({
            section_wajib: d.section_wajib ?? null,
            section_tambahan: d.section_tambahan ?? null,
            layanan_wajib: Array.isArray(d.layanan_wajib) ? d.layanan_wajib : [],
            layanan_tambahan: Array.isArray(d.layanan_tambahan) ? d.layanan_tambahan : [],
          });
        } else {
          setLayananData(null);
        }
      })
      .catch(() => {
        setLayananData(null);
        setLayananError(true);
      })
      .finally(() => setLayananLoading(false));
  }, []);

  const jumlahJemaah = Array.isArray(clients) ? clients.length : 0;
  const totalHari =
    departureDate && returnDate
      ? differenceInCalendarDays(returnDate as Date, departureDate as Date) + 1
      : null;
  const durasiHari = Math.max(totalHari ?? 1, 1);

  const { totalWajib, totalTambahanTerpilih } = useMemo(() => {
    if (!layananData) return { totalWajib: 0, totalTambahanTerpilih: 0 };
    const ids = new Set(layananTambahanIds ?? []);
    let w = 0;
    for (const item of layananData.layanan_wajib) {
      w += layananLineMath(item, jumlahJemaah, durasiHari).subtotal;
    }
    let t = 0;
    for (const item of layananData.layanan_tambahan) {
      if (ids.has(item.id)) {
        t += layananLineMath(item, jumlahJemaah, durasiHari).subtotal;
      }
    }
    return { totalWajib: w, totalTambahanTerpilih: t };
  }, [layananData, layananTambahanIds, jumlahJemaah, durasiHari]);

  const renderWajibRow = (item: LayananItem) => {
    const { base, subtotal, multLabel } = layananLineMath(item, jumlahJemaah, durasiHari);
    const badge = satuanRingkas(item.satuan);
    return (
      <div
        key={item.id}
        className="rounded-xl border border-gray-100 bg-gray-50/40 md:bg-transparent md:border-0 md:border-b md:border-gray-100 md:rounded-none md:last:border-0 py-3 md:py-2.5 px-3 md:px-2"
      >
        <div className="md:grid md:grid-cols-12 md:gap-2 md:items-center">
          <div className="md:col-span-5 min-w-0">
            <p className="text-sm font-semibold text-gray-900 leading-snug">{item.nama}</p>
            {item.deskripsi ? (
              <p className="text-[11px] md:text-xs text-gray-500 mt-1 leading-relaxed">{item.deskripsi}</p>
            ) : null}
            <div className="flex flex-wrap gap-2 mt-2 md:hidden">
              <span className="inline-flex items-center rounded-full bg-teal-50 text-teal-800 text-[10px] font-semibold px-2.5 py-0.5 border border-teal-100">
                {badge}
              </span>
            </div>
          </div>
          <div className="hidden md:flex md:col-span-2 justify-center">
            <span className="inline-flex items-center rounded-full bg-teal-50 text-teal-800 text-[10px] font-semibold px-2.5 py-0.5 border border-teal-100">
              {badge}
            </span>
          </div>
          <div className="mt-2 md:mt-0 md:col-span-2 text-right">
            <p className="text-[10px] uppercase text-gray-500 md:hidden">Harga satuan</p>
            <p className="text-sm font-medium text-gray-800 tabular-nums">{formatRupiah(base)}</p>
          </div>
          <div className="mt-1 md:mt-0 md:col-span-3 text-right">
            <p className="text-[10px] uppercase text-gray-500 md:hidden">Perkiraan subtotal</p>
            <p className="text-sm font-bold text-khaffah-primary tabular-nums">{formatRupiah(subtotal)}</p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {formatRupiah(base)} × {multLabel}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-100/80 min-h-[60vh] rounded-2xl p-4 md:p-6 space-y-6">
      <Header
        title="Layanan"
        description="Pilih layanan yang Anda butuhkan. Visa, transportasi, dan perlengkapan wajib ikut; layanan tambahan bisa Anda centang sesuai kebutuhan."
      />

      <div className="rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-2.5 flex gap-2 text-xs text-teal-950">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-teal-700" />
        <p className="leading-relaxed">
          <span className="font-semibold">Perkiraan subtotal</span> dihitung dari{" "}
          <span className="font-medium">{Math.max(jumlahJemaah, 1)} jemaah</span>
          {totalHari != null ? (
            <>
              {" "}
              dan durasi <span className="font-medium">{durasiHari} hari</span>
            </>
          ) : (
            <> (durasi default 1 hari sampai tanggal pulang diisi lengkap)</>
          )}
          . Detail final dapat dikonfirmasi oleh tim setelah pengajuan.
        </p>
      </div>

      <div className="rounded-xl bg-white/90 border border-gray-200/80 p-4 shadow-sm">
        <p className="text-[11px] uppercase tracking-wide text-gray-500">Kategori permintaan</p>
        <p className="text-sm font-semibold text-gray-900 mt-0.5">
          {kategoriPaket || "Request Umroh (Group)"}
        </p>
        <p className="text-[11px] text-gray-500 mt-1">Mengikuti pilihan di halaman awal (mis. Group, Plus Liburan, Private).</p>
      </div>

      {isLaCustom && (
        <div className="rounded-xl bg-gray-50 p-4 space-y-3 border border-gray-200/80">
          <p className="text-sm font-medium text-gray-700">Komponen (LA Custom)</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[
              { name: "komponen.visa", label: "Visa (wajib jika belum ada)" },
              { name: "komponen.handlingSaudi", label: "Handling Saudi" },
              { name: "komponen.handlingIndonesia", label: "Handling Indonesia" },
              { name: "komponen.aksesoris", label: "Aksesoris" },
              { name: "komponen.keretaCepat", label: "Kereta Cepat" },
              { name: "komponen.transportasi", label: "Transportasi" },
              { name: "komponen.alUla", label: "Al-Ula" },
              { name: "komponen.mutawwif", label: "Mutawwif" },
            ].map(({ name, label }) => (
              <FormField
                key={name}
                control={form.control}
                name={name as "komponen.visa"}
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={!!field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="font-normal cursor-pointer text-sm">{label}</FormLabel>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>
      )}

      {layananLoading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-dashed border-gray-200 bg-white/60">
          <Loader2 className="h-8 w-8 animate-spin text-khaffah-primary" />
          <p className="text-sm text-gray-600">Memuat daftar layanan & harga…</p>
        </div>
      )}

      {!layananLoading && layananError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Gagal memuat daftar layanan. Periksa koneksi lalu{" "}
          <button
            type="button"
            className="font-semibold underline text-amber-900"
            onClick={() => window.location.reload()}
          >
            muat ulang halaman
          </button>
          .
        </div>
      )}

      {!layananLoading &&
        layananData &&
        (layananData.layanan_wajib.length > 0 || layananData.section_wajib) && (
          <LayananSectionShell
            icon={ShieldCheck}
            iconClass="text-teal-700"
            bandClass="bg-teal-50/90"
            title={layananData.section_wajib?.judul ?? "Pelayanan wajib"}
            description={layananData.section_wajib?.deskripsi ?? undefined}
            footer={
              totalWajib > 0 ? (
                <div className="px-4 py-3 md:px-5 bg-teal-50/80 border-t border-teal-100 flex items-center justify-between gap-3">
                  <span className="text-xs md:text-sm font-semibold text-teal-900">Subtotal layanan wajib (perkiraan)</span>
                  <span className="text-sm md:text-base font-bold text-teal-800 tabular-nums">{formatRupiah(totalWajib)}</span>
                </div>
              ) : null
            }
          >
            <TableColHeader />
            <div className="space-y-1 md:space-y-0">{layananData.layanan_wajib.map(renderWajibRow)}</div>
          </LayananSectionShell>
        )}

      {!layananLoading &&
        layananData &&
        (layananData.layanan_tambahan.length > 0 || layananData.section_tambahan) && (
          <LayananSectionShell
            icon={Sparkles}
            iconClass="text-amber-700"
            bandClass="bg-amber-50/90"
            title={layananData.section_tambahan?.judul ?? "Layanan tambahan"}
            description={layananData.section_tambahan?.deskripsi ?? undefined}
            footer={
              <div className="px-4 py-3 md:px-5 bg-amber-50/70 border-t border-amber-100 flex items-center justify-between gap-3">
                <span className="text-xs md:text-sm font-semibold text-amber-950">Subtotal yang dipilih (perkiraan)</span>
                <span className="text-sm md:text-base font-bold text-amber-900 tabular-nums">
                  {formatRupiah(totalTambahanTerpilih)}
                </span>
              </div>
            }
          >
            <FormField
              control={form.control}
              name="layananTambahanIds"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <TableColHeader />
                  <div className="space-y-2">
                    {layananData.layanan_tambahan.map((item) => {
                      const checked = (field.value ?? []).includes(item.id);
                      const { base, subtotal, multLabel } = layananLineMath(item, jumlahJemaah, durasiHari);
                      const badge = satuanRingkas(item.satuan);
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "rounded-xl border py-3 px-3 transition-colors",
                            checked
                              ? "border-khaffah-primary/40 bg-khaffah-primary/5 shadow-sm"
                              : "border-gray-100 bg-gray-50/40 hover:border-gray-200"
                          )}
                        >
                          <div className="md:grid md:grid-cols-12 md:gap-2 md:items-center">
                            <div className="md:col-span-5 flex gap-3 min-w-0">
                              <FormControl className="mt-0.5">
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(v) => {
                                    const prev = field.value ?? [];
                                    if (v) field.onChange([...prev, item.id]);
                                    else field.onChange(prev.filter((id) => id !== item.id));
                                  }}
                                />
                              </FormControl>
                              <div className="min-w-0 flex-1">
                                <FormLabel className="font-semibold cursor-pointer text-sm text-gray-900 leading-snug">
                                  {item.nama}
                                </FormLabel>
                                {item.deskripsi ? (
                                  <p className="text-[11px] md:text-xs text-gray-500 mt-1 leading-relaxed">{item.deskripsi}</p>
                                ) : null}
                                <div className="flex flex-wrap gap-2 mt-2 md:hidden">
                                  <span className="inline-flex rounded-full bg-amber-50 text-amber-900 text-[10px] font-semibold px-2.5 py-0.5 border border-amber-100">
                                    {badge}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="hidden md:flex md:col-span-2 justify-center">
                              <span className="inline-flex rounded-full bg-amber-50 text-amber-900 text-[10px] font-semibold px-2.5 py-0.5 border border-amber-100">
                                {badge}
                              </span>
                            </div>
                            <div className="mt-2 pl-8 md:pl-0 md:mt-0 md:col-span-2 text-right">
                              <p className="text-[10px] uppercase text-gray-500 md:hidden">Harga satuan</p>
                              <p className="text-sm font-medium text-gray-800 tabular-nums">{formatRupiah(base)}</p>
                            </div>
                            <div className="mt-1 pl-8 md:pl-0 md:mt-0 md:col-span-3 text-right">
                              <p className="text-[10px] uppercase text-gray-500 md:hidden">Perkiraan subtotal</p>
                              <p
                                className={cn(
                                  "text-sm font-bold tabular-nums",
                                  checked ? "text-khaffah-primary" : "text-gray-400"
                                )}
                              >
                                {checked ? formatRupiah(subtotal) : "—"}
                              </p>
                              {checked ? (
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  {formatRupiah(base)} × {multLabel}
                                </p>
                              ) : (
                                <p className="text-[11px] text-gray-400 mt-0.5">Centang untuk menghitung</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </LayananSectionShell>
        )}

      {!layananLoading && layananData && totalWajib + totalTambahanTerpilih > 0 && (
        <div className="rounded-2xl border-2 border-khaffah-primary/20 bg-white px-4 py-3 md:px-5 md:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-sm">
          <span className="text-sm font-semibold text-gray-800">Perkiraan gabungan (wajib + tambahan terpilih)</span>
          <span className="text-lg md:text-xl font-bold text-khaffah-primary tabular-nums">
            {formatRupiah(totalWajib + totalTambahanTerpilih)}
          </span>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full sm:w-[11rem] shrink-0 py-3.5 rounded-xl border-2 border-gray-300 bg-white text-gray-800 font-bold text-sm md:text-base hover:bg-gray-50 transition-colors"
          >
            Kembali
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          className="flex-1 py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm md:text-base transition-colors"
        >
          Selesai & Lanjutkan
        </button>
      </div>
    </div>
  );
};

export default RequestProductServices;
