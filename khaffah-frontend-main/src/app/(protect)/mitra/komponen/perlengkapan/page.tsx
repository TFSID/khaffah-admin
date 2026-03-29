"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumberId, formatRupiah } from "@/lib/utils";
import { useMe } from "@/query/auth";
import { apiInstance } from "@/lib/axios";
import { toast } from "sonner";
import { Package, Receipt, Send, Truck } from "lucide-react";

type JenisPerlengkapan = "laki" | "perempuan";
type JenisPengiriman = "ambil_cabang" | "kurir";

type MasterPerlengkapanItem = {
  id: number;
  nama_layanan: string;
  slug: string;
  jenis_perlengkapan: JenisPerlengkapan;
  deskripsi?: string | null;
  harga: number;
  urutan: number;
};

function toDatetimeLocalValue(d: Date) {
  const tzOffsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export default function PerlengkapanKomponenPage() {
  const router = useRouter();
  const { data: meData } = useMe();
  const user =
    (meData as { data?: { nama_lengkap?: string; email?: string; no_handphone?: string } })?.data ??
    meData;

  const defaultName = (user as { nama_lengkap?: string })?.nama_lengkap ?? "";
  const defaultEmail = (user as { email?: string })?.email ?? "";
  const defaultPhone = (user as { no_handphone?: string })?.no_handphone ?? "";

  const [namaPemesan, setNamaPemesan] = useState("");
  const [emailPemesan, setEmailPemesan] = useState("");
  const [noHpPemesan, setNoHpPemesan] = useState("");

  const [layananList, setLayananList] = useState<MasterPerlengkapanItem[]>([]);
  const [layananLoading, setLayananLoading] = useState(true);
  const [qtyBySlug, setQtyBySlug] = useState<Record<string, number>>({});

  const [jenisPengiriman, setJenisPengiriman] = useState<JenisPengiriman>("ambil_cabang");
  const [alamatPengiriman, setAlamatPengiriman] = useState("");
  const [catatan, setCatatan] = useState("");

  const [waktuPemesanan, setWaktuPemesanan] = useState("");
  const [ongkir, setOngkir] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setWaktuPemesanan(toDatetimeLocalValue(new Date()));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadMaster() {
      setLayananLoading(true);
      try {
        const apiBase = (process.env.NEXT_PUBLIC_API ?? "").replace(/\/+$/, "");
        const res = await fetch(`${apiBase}/api/master-perlengkapan/list`, { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const json = (await res.json()) as { data?: MasterPerlengkapanItem[] };
        const raw = Array.isArray(json?.data) ? json.data : [];
        const list = raw
          .filter((x) => x && x.slug && x.nama_layanan)
          .sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (cancelled) return;
        setLayananList(list);
        setQtyBySlug((prev) => {
          const next = { ...prev };
          for (const l of list) {
            if (next[l.slug] == null) next[l.slug] = 0;
          }
          return next;
        });
      } catch {
        if (!cancelled) setLayananList([]);
      } finally {
        if (!cancelled) setLayananLoading(false);
      }
    }
    loadMaster();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (defaultName && !namaPemesan) setNamaPemesan(defaultName);
    if (defaultEmail && !emailPemesan) setEmailPemesan(defaultEmail);
    if (defaultPhone && !noHpPemesan) setNoHpPemesan(defaultPhone);
  }, [
    defaultName,
    defaultEmail,
    defaultPhone,
    namaPemesan,
    emailPemesan,
    noHpPemesan,
  ]);

  useEffect(() => {
    if (jenisPengiriman === "ambil_cabang") {
      setAlamatPengiriman("");
      setOngkir(0);
    }
  }, [jenisPengiriman]);

  const items = useMemo(() => {
    return layananList
      .map((l) => {
        const qty = Math.max(0, Number(qtyBySlug[l.slug] ?? 0) || 0);
        const harga = Math.max(0, Number(l.harga ?? 0) || 0);
        const subtotal = qty > 0 && harga > 0 ? qty * harga : 0;
        return { ...l, qty, subtotal };
      })
      .filter((x) => x.qty > 0);
  }, [layananList, qtyBySlug]);

  const subtotal = useMemo(() => items.reduce((sum, it) => sum + it.subtotal, 0), [items]);

  const total = useMemo(() => {
    const safeOngkir = jenisPengiriman === "kurir" ? Math.max(0, ongkir) : 0;
    return subtotal + safeOngkir;
  }, [subtotal, ongkir, jenisPengiriman]);

  const canSubmit = useMemo(() => {
    if (!namaPemesan.trim()) return false;
    if (!emailPemesan.trim()) return false;
    if (!noHpPemesan.trim()) return false;
    if (items.length === 0) return false;
    if (jenisPengiriman === "kurir" && !alamatPengiriman.trim()) return false;
    return true;
  }, [
    namaPemesan,
    emailPemesan,
    noHpPemesan,
    items.length,
    jenisPengiriman,
    alamatPengiriman,
  ]);

  const handleKirim = async () => {
    if (!namaPemesan.trim()) return toast.error("Nama pemesan wajib diisi.");
    if (!emailPemesan.trim()) return toast.error("Email pemesan wajib diisi.");
    if (!noHpPemesan.trim()) return toast.error("No. HP pemesan wajib diisi.");
    if (items.length === 0) return toast.error("Isi jumlah pesanan minimal 1 untuk salah satu jenis perlengkapan.");
    if (jenisPengiriman === "kurir" && !alamatPengiriman.trim()) {
      return toast.error("Alamat pengiriman wajib diisi untuk pengiriman via kurir.");
    }
    if (!waktuPemesanan) return toast.error("Waktu pemesanan belum terisi.");
    if (total <= 0) return toast.error("Total harga harus lebih dari 0.");

    setSubmitting(true);
    try {
      const payload = {
        client: {
          fullName: namaPemesan.trim(),
          phoneNumber: noHpPemesan.trim(),
          state: "",
          stateName: "",
          city: "",
          cityName: "",
          suburb: "",
          suburbName: "",
          address: jenisPengiriman === "kurir" ? alamatPengiriman.trim() : "",
          email: emailPemesan.trim(),
          nik: "",
          // transaksi bisa gabungan laki + perempuan, default pakai male (tidak dipakai di tracking)
          gender: "male" as const,
        },
        clients: [],
        tipePaket: "la_custom",
        kategoriPaket: "Komponen Perlengkapan",
        dibuat_sebagai_mitra: true,
        totalBiayaPerlengkapan: total,
        data_perlengkapan: {
          items: items.map((it) => ({
            layanan_id: it.id,
            layanan_nama: it.nama_layanan,
            layanan_slug: it.slug,
            jenis_perlengkapan: it.jenis_perlengkapan,
            jumlah_pesanan: it.qty,
            harga_per_item: it.harga,
            subtotal: it.subtotal,
          })),
          subtotal,
          jenis_pengiriman: jenisPengiriman,
          ongkir: jenisPengiriman === "kurir" ? ongkir : 0,
          alamat_pengiriman: jenisPengiriman === "kurir" ? alamatPengiriman.trim() : null,
          catatan: catatan.trim() || null,
          waktu_pemesanan: waktuPemesanan,
          total,
        },
      };

      const res = await apiInstance.post<{
        data?: { transaksi?: { id: number }; kode_transaksi?: string };
      }>("/api/request-products", payload);
      const transaksiId = res.data?.data?.transaksi?.id;
      toast.success("Permintaan perlengkapan berhasil dikirim.");
      if (transaksiId) {
        router.push(`/mitra/pesanan/${transaksiId}/pay`);
      } else {
        router.push("/mitra/pesanan");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Gagal mengirim permintaan.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-khaffah-primary/10">
          <Package className="h-6 w-6 text-khaffah-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Komponen Perlengkapan</h1>
          <p className="text-sm text-muted-foreground">
            Isi data pemesan, pilih jenis perlengkapan, dan tentukan pengiriman.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="rounded-2xl border border-border bg-card shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold text-foreground">
                Form Pemesanan Perlengkapan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Nama Pemesan <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="text"
                    value={namaPemesan}
                    onChange={(e) => setNamaPemesan(e.target.value)}
                    placeholder="Nama lengkap"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="email"
                    value={emailPemesan}
                    onChange={(e) => setEmailPemesan(e.target.value)}
                    placeholder="nama@email.com"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Waktu Pemesanan (otomatis)
                </Label>
                <Input
                  type="datetime-local"
                  value={waktuPemesanan}
                  readOnly
                  className="h-10 rounded-lg border-border bg-muted/30"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    No. HP <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="text"
                    value={noHpPemesan}
                    onChange={(e) => setNoHpPemesan(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Jenis Perlengkapan & Jumlah <span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Isi jumlah untuk tiap jenis perlengkapan yang ingin dipesan (boleh gabung laki-laki &amp; perempuan).
                </p>
                <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-sm">
                  {layananLoading ? (
                    <div className="px-4 py-4 text-sm text-muted-foreground">Memuat master perlengkapan...</div>
                  ) : layananList.length === 0 ? (
                    <div className="px-4 py-4 text-sm text-amber-700">
                      Master perlengkapan belum ada. Tambahkan dulu dari admin:{" "}
                      <span className="font-semibold">Data Master → Master Perlengkapan</span>.
                    </div>
                  ) : (
                    <table className="min-w-full text-left text-12">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80">
                          <th className="px-4 py-3 font-semibold text-black/80 rounded-tl-xl">Jenis</th>
                          <th className="px-4 py-3 font-semibold text-black/80">Layanan</th>
                          <th className="px-4 py-3 font-semibold text-black/80 text-right tabular-nums">Harga / item</th>
                          <th className="px-4 py-3 font-semibold text-black/80 text-center">Jumlah</th>
                          <th className="px-4 py-3 font-semibold text-black/80 text-right rounded-tr-xl tabular-nums">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {layananList.map((l, idx) => {
                          const qty = qtyBySlug[l.slug] ?? 0;
                          const harga = Number(l.harga) || 0;
                          const lineSubtotal = (Number(qty) || 0) > 0 && harga > 0 ? (Number(qty) || 0) * harga : 0;
                          return (
                            <tr
                              key={String(l.id)}
                              className={`border-b border-slate-100 last:border-0 ${
                                idx % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                              } hover:bg-khaffah-primary/5 transition-colors`}
                            >
                              <td className="px-4 py-3 text-black/70 whitespace-nowrap">
                                {l.jenis_perlengkapan === "perempuan" ? "Perempuan" : "Laki-laki"}
                              </td>
                              <td className="px-4 py-3 text-black font-medium">
                                <div className="min-w-0">
                                  <p className="truncate">{l.nama_layanan}</p>
                                  {l.deskripsi ? (
                                    <p className="text-11 text-black/50 mt-0.5 line-clamp-1">{l.deskripsi}</p>
                                  ) : null}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                {harga > 0 ? (
                                  <span className="font-semibold text-khaffah-primary">{formatRupiah(harga)}</span>
                                ) : (
                                  <span className="text-black/50">—</span>
                                )}
                              </td>
                              <td className="px-4 py-2 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={999}
                                  className="w-16 rounded border border-slate-200 px-2 py-1.5 text-center text-12 tabular-nums focus:outline-none focus:ring-2 focus:ring-khaffah-primary"
                                  value={qty}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    const nextQty = v === "" ? 0 : Math.max(0, parseInt(v, 10) || 0);
                                    setQtyBySlug((p) => ({ ...p, [l.slug]: nextQty }));
                                  }}
                                />
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-black tabular-nums">
                                {lineSubtotal > 0 ? formatRupiah(lineSubtotal) : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Jenis Pengiriman <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={jenisPengiriman}
                    onValueChange={(v) => setJenisPengiriman(v as JenisPengiriman)}
                  >
                    <SelectTrigger className="w-full h-10 rounded-lg border-border bg-muted/30">
                      <SelectValue placeholder="Pilih jenis pengiriman" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ambil_cabang">Pengambilan di kantor cabang</SelectItem>
                      <SelectItem value="kurir">Kurir pengiriman</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Ongkir (IDR){" "}
                    <span className="text-muted-foreground font-normal">
                      {jenisPengiriman === "kurir" ? "(opsional)" : "(tidak berlaku)"}
                    </span>
                  </Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    disabled={jenisPengiriman !== "kurir"}
                    value={formatNumberId(jenisPengiriman === "kurir" ? ongkir : 0)}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      const num = digits === "" ? 0 : Math.max(0, parseInt(digits, 10) || 0);
                      setOngkir(num);
                    }}
                    placeholder="Contoh: 25.000"
                    className="h-10 rounded-lg border-border bg-muted/30 tabular-nums disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Alamat Pengiriman{" "}
                  {jenisPengiriman === "kurir" ? (
                    <span className="text-destructive">*</span>
                  ) : (
                    <span className="text-muted-foreground font-normal">(tidak perlu diisi)</span>
                  )}
                </Label>
                <Textarea
                  value={alamatPengiriman}
                  onChange={(e) => setAlamatPengiriman(e.target.value)}
                  placeholder={
                    jenisPengiriman === "kurir"
                      ? "Tulis alamat lengkap pengiriman"
                      : "Pilih kurir jika ingin isi alamat pengiriman"
                  }
                  disabled={jenisPengiriman !== "kurir"}
                  className="rounded-lg border-border bg-muted/30 disabled:opacity-70"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Catatan</Label>
                <Textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan tambahan (opsional)"
                  className="rounded-lg border-border bg-muted/30"
                />
              </div>

              <Button
                type="button"
                onClick={handleKirim}
                disabled={submitting || !canSubmit}
                className="w-full rounded-xl bg-khaffah-primary hover:bg-khaffah-primary/90 text-white font-medium h-11"
              >
                {submitting ? (
                  "Menyimpan..."
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2 inline" />
                    Kirim Permintaan Pemesanan
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-4 rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-khaffah-primary/10 to-emerald-50 px-5 py-4 border-b border-border">
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Receipt className="h-5 w-5 text-khaffah-primary shrink-0" />
                Detail Harga
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ringkasan biaya dari input kamu
              </p>
            </div>
            <CardContent className="p-5 space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Rincian pesanan
                </p>
                {items.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-center">
                    <p className="text-sm text-amber-800">
                      Isi jumlah pesanan untuk melihat ringkasan
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {items.map((it) => (
                      <li key={it.slug} className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground shrink-0">
                          {it.jenis_perlengkapan === "perempuan" ? "Perempuan" : "Laki-laki"} · {it.qty}×
                        </span>
                        <span className="font-medium text-foreground tabular-nums">
                          {formatRupiah(it.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-border pt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Pengiriman
                </p>
                <div className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-muted-foreground shrink-0 flex items-center gap-2">
                    <Truck className="h-4 w-4" />
                    Metode
                  </span>
                  <span className="font-medium text-foreground text-right">
                    {jenisPengiriman === "ambil_cabang"
                      ? "Ambil di kantor cabang"
                      : "Kurir pengiriman"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground shrink-0">Ongkir</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {jenisPengiriman === "kurir" ? formatRupiah(ongkir) : formatRupiah(0)}
                  </span>
                </div>
              </div>

              <div className="border-t border-border pt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Total
                </p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Subtotal
                  </span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="rounded-xl bg-khaffah-primary/10 border border-khaffah-primary/20 px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-foreground">Grand Total</span>
                  <span className="text-xl font-bold text-khaffah-primary tabular-nums">
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>

              {catatan.trim() && (
                <div className="rounded-xl bg-muted/30 border border-border px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Catatan
                  </p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{catatan}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

