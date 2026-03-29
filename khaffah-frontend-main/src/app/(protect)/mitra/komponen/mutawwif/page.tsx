"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/utils";
import { useMe } from "@/query/auth";
import { apiInstance } from "@/lib/axios";
import { toast } from "sonner";
import { UserCheck, Receipt } from "lucide-react";

type JenisKelamin = "laki" | "perempuan";
type StatusPernikahan = "lajang" | "menikah" | "janda" | "duda" | "lainnya";
type GradeMutawwif = "junior" | "profesional";

type MasterMutawwifItem = {
  id: number;
  nama_lengkap: string;
  jenis_kelamin: JenisKelamin;
  status_pernikahan: StatusPernikahan;
  grade?: GradeMutawwif;
  foto?: string | null;
  foto_url?: string | null;
  harga_per_hari: number;
  keterangan?: string | null;
  urutan: number;
};

function toDatetimeLocalValue(d: Date) {
  const tzOffsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

function humanizeStatusPernikahan(s: string) {
  if (s === "lajang") return "Lajang";
  if (s === "menikah") return "Menikah";
  if (s === "janda") return "Janda";
  if (s === "duda") return "Duda";
  if (s === "lainnya") return "Lainnya";
  return s || "—";
}

function humanizeGrade(g: string | null | undefined) {
  if (g === "profesional") return "Profesional";
  if (g === "junior") return "Junior";
  return g || "—";
}

export default function MutawwifKomponenPage() {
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

  const [mutawwifList, setMutawwifList] = useState<MasterMutawwifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [jumlahHari, setJumlahHari] = useState<number>(1);
  const [catatan, setCatatan] = useState("");
  const [waktuPemesanan, setWaktuPemesanan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setWaktuPemesanan(toDatetimeLocalValue(new Date()));
  }, []);

  useEffect(() => {
    if (defaultName && !namaPemesan) setNamaPemesan(defaultName);
    if (defaultEmail && !emailPemesan) setEmailPemesan(defaultEmail);
    if (defaultPhone && !noHpPemesan) setNoHpPemesan(defaultPhone);
  }, [defaultName, defaultEmail, defaultPhone, namaPemesan, emailPemesan, noHpPemesan]);

  useEffect(() => {
    let cancelled = false;
    async function loadMaster() {
      setLoading(true);
      try {
        const apiBase = (process.env.NEXT_PUBLIC_API ?? "").replace(/\/+$/, "");
        const res = await fetch(`${apiBase}/api/master-mutawwif/list`, { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const json = (await res.json()) as { data?: MasterMutawwifItem[] };
        const raw = Array.isArray(json?.data) ? json.data : [];
        const list = raw
          .filter((x) => x && x.id && x.nama_lengkap)
          .sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (cancelled) return;
        setMutawwifList(list);
        setSelectedId((prev) => prev ?? (list[0]?.id ?? null));
      } catch {
        if (!cancelled) setMutawwifList([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMaster();
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = useMemo(
    () => mutawwifList.find((m) => m.id === selectedId) ?? null,
    [mutawwifList, selectedId]
  );

  const hargaPerHari = useMemo(() => Math.max(0, Number(selected?.harga_per_hari ?? 0) || 0), [selected]);
  const safeHari = useMemo(() => Math.max(1, Number(jumlahHari) || 1), [jumlahHari]);
  const total = useMemo(() => hargaPerHari * safeHari, [hargaPerHari, safeHari]);

  const canSubmit = useMemo(() => {
    if (!namaPemesan.trim()) return false;
    if (!emailPemesan.trim()) return false;
    if (!noHpPemesan.trim()) return false;
    if (!selected) return false;
    if (safeHari <= 0) return false;
    if (total <= 0) return false;
    return true;
  }, [namaPemesan, emailPemesan, noHpPemesan, selected, safeHari, total]);

  const handleKirim = async () => {
    if (!namaPemesan.trim()) return toast.error("Nama pemesan wajib diisi.");
    if (!emailPemesan.trim()) return toast.error("Email pemesan wajib diisi.");
    if (!noHpPemesan.trim()) return toast.error("No. HP pemesan wajib diisi.");
    if (!selected) return toast.error("Pilih mutawwif terlebih dahulu.");
    if (!waktuPemesanan) return toast.error("Waktu pemesanan belum terisi.");
    if (safeHari <= 0) return toast.error("Jumlah hari minimal 1.");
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
          address: "",
          email: emailPemesan.trim(),
          nik: "",
          gender: "male" as const,
        },
        clients: [],
        tipePaket: "la_custom",
        kategoriPaket: "Komponen Mutawwif",
        dibuat_sebagai_mitra: true,
        totalBiayaMutawwif: total,
        data_mutawwif: {
          mutawwif_id: selected.id,
          mutawwif_nama: selected.nama_lengkap,
          jenis_kelamin: selected.jenis_kelamin,
          status_pernikahan: selected.status_pernikahan,
          grade: selected.grade ?? null,
          foto_url: selected.foto_url ?? null,
          harga_per_hari: hargaPerHari,
          jumlah_hari: safeHari,
          subtotal: total,
          catatan: catatan.trim() || null,
          waktu_pemesanan: waktuPemesanan,
          total,
        },
      };

      const res = await apiInstance.post<{ data?: { transaksi?: { id: number } } }>("/api/request-products", payload);
      const transaksiId = res.data?.data?.transaksi?.id;
      toast.success("Permintaan mutawwif berhasil dikirim.");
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
          <UserCheck className="h-6 w-6 text-khaffah-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Komponen Mutawwif</h1>
          <p className="text-sm text-muted-foreground">
            Pilih mutawwif, tentukan jumlah hari layanan, lalu kirim permintaan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="rounded-2xl border border-border bg-card shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-semibold text-foreground">
                Form Pemesanan Mutawwif
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Nama Pemesan <span className="text-destructive">*</span>
                  </Label>
                  <Input value={namaPemesan} onChange={(e) => setNamaPemesan(e.target.value)} placeholder="Nama lengkap" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input value={emailPemesan} onChange={(e) => setEmailPemesan(e.target.value)} placeholder="email@contoh.com" />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    No. HP / WhatsApp <span className="text-destructive">*</span>
                  </Label>
                  <Input value={noHpPemesan} onChange={(e) => setNoHpPemesan(e.target.value)} placeholder="08xxxxxxxxxx" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Jumlah Hari <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    value={safeHari}
                    onChange={(e) => setJumlahHari(Math.max(1, parseInt(e.target.value || "1", 10) || 1))}
                    placeholder="1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Pilih Mutawwif <span className="text-destructive">*</span>
                </Label>
                <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-sm">
                  {loading ? (
                    <div className="px-4 py-4 text-sm text-muted-foreground">Memuat master mutawwif...</div>
                  ) : mutawwifList.length === 0 ? (
                    <div className="px-4 py-4 text-sm text-amber-700">
                      Master mutawwif belum ada. Tambahkan dulu dari admin:{" "}
                      <span className="font-semibold">Data Master → Master Mutawwif</span>.
                    </div>
                  ) : (
                    <table className="min-w-full text-left text-12">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80">
                          <th className="px-4 py-3 font-semibold text-black/80 rounded-tl-xl w-10"></th>
                          <th className="px-4 py-3 font-semibold text-black/80">Mutawwif</th>
                          <th className="px-4 py-3 font-semibold text-black/80">Gender</th>
                          <th className="px-4 py-3 font-semibold text-black/80">Status</th>
                          <th className="px-4 py-3 font-semibold text-black/80">Grade</th>
                          <th className="px-4 py-3 font-semibold text-black/80 text-right rounded-tr-xl tabular-nums">
                            Harga / hari
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {mutawwifList.map((m, idx) => {
                          const checked = m.id === selectedId;
                          const harga = Math.max(0, Number(m.harga_per_hari) || 0);
                          return (
                            <tr
                              key={String(m.id)}
                              className={`border-b border-slate-100 last:border-0 ${
                                idx % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                              } hover:bg-khaffah-primary/5 transition-colors`}
                              onClick={() => setSelectedId(m.id)}
                              role="button"
                            >
                              <td className="px-4 py-3 align-middle">
                                <input
                                  type="radio"
                                  name="mutawwif"
                                  checked={checked}
                                  onChange={() => setSelectedId(m.id)}
                                />
                              </td>
                              <td className="px-4 py-3 text-black font-medium">
                                <div className="flex items-center gap-3">
                                  <div className="h-9 w-9 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={m.foto_url ?? "/svg/guide.svg"}
                                      alt={m.nama_lengkap}
                                      className="h-9 w-9 object-cover"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src = "/svg/guide.svg";
                                      }}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate">{m.nama_lengkap}</p>
                                    {m.keterangan ? (
                                      <p className="text-11 text-black/50 mt-0.5 line-clamp-1">{m.keterangan}</p>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-black/70 whitespace-nowrap">
                                {m.jenis_kelamin === "perempuan" ? "Perempuan" : "Laki-laki"}
                              </td>
                              <td className="px-4 py-3 text-black/70 whitespace-nowrap">
                                {humanizeStatusPernikahan(m.status_pernikahan)}
                              </td>
                              <td className="px-4 py-3 text-black/70 whitespace-nowrap">
                                {humanizeGrade(m.grade)}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                {harga > 0 ? (
                                  <span className="font-semibold text-khaffah-primary">{formatRupiah(harga)}</span>
                                ) : (
                                  <span className="text-black/50">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Catatan</Label>
                <Textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Catatan tambahan (opsional)" />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Waktu Pemesanan <span className="text-destructive">*</span>
                  </Label>
                  <Input type="datetime-local" value={waktuPemesanan} onChange={(e) => setWaktuPemesanan(e.target.value)} />
                </div>
              </div>

              <Button
                onClick={handleKirim}
                disabled={!canSubmit || submitting}
                className="w-full rounded-xl bg-khaffah-primary hover:bg-khaffah-primary/90"
              >
                {submitting ? "Mengirim..." : "Kirim Permintaan"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="rounded-2xl border border-border bg-card shadow-sm sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <Receipt className="h-5 w-5 text-khaffah-primary" />
                Detail Harga
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Harga / hari</span>
                <span className="font-semibold">{hargaPerHari > 0 ? formatRupiah(hargaPerHari) : "—"}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Jumlah hari</span>
                <span className="font-semibold tabular-nums">{safeHari} hari</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Total</span>
                <span className="text-lg font-bold text-khaffah-secondary">
                  {total > 0 ? formatRupiah(total) : "—"}
                </span>
              </div>
              <p className="text-11 text-muted-foreground">
                Total dihitung dari harga per hari × jumlah hari.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

