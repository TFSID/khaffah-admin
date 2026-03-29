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
import { formatRupiah } from "@/lib/utils";
import { useMe } from "@/query/auth";
import { apiInstance } from "@/lib/axios";
import { toast } from "sonner";
import { MapPin, Receipt, Send, Sun } from "lucide-react";

type MasterWisataItem = {
  id: number;
  nama_paket: string;
  slug: string;
  durasi_hari: number;
  durasi_malam: number;
  harga_paket: number;
  deskripsi?: string | null;
  itinerary?: string[] | null;
  foto_url?: string | null;
  foto_file_url?: string | null;
  urutan?: number;
};

function toDatetimeLocalValue(d: Date) {
  const tzOffsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export default function WisataKomponenPage() {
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
  const [waktuPemesanan, setWaktuPemesanan] = useState("");

  const [masterList, setMasterList] = useState<MasterWisataItem[]>([]);
  const [masterLoading, setMasterLoading] = useState(true);
  const [selectedMasterId, setSelectedMasterId] = useState<number | null>(null);

  const [namaPaket, setNamaPaket] = useState("");
  const [durasiHari, setDurasiHari] = useState<number>(1);
  const [durasiMalam, setDurasiMalam] = useState<number>(0);
  const [hargaPaket, setHargaPaket] = useState<number>(0);
  const [deskripsi, setDeskripsi] = useState("");
  const [itinerary, setItinerary] = useState<string[]>([""]);

  const [fotoUrl, setFotoUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setWaktuPemesanan(toDatetimeLocalValue(new Date()));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadMaster() {
      setMasterLoading(true);
      try {
        const apiBase = (process.env.NEXT_PUBLIC_API ?? "").replace(/\/+$/, "");
        const res = await fetch(`${apiBase}/api/master-wisata/list`, { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const json = (await res.json()) as { data?: MasterWisataItem[] };
        const raw = Array.isArray(json?.data) ? json.data : [];
        const list = raw
          .filter((x) => x && x.id && x.slug && x.nama_paket)
          .sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (cancelled) return;
        setMasterList(list);
        setSelectedMasterId((prev) => prev ?? (list[0]?.id ?? null));
      } catch {
        if (!cancelled) {
          setMasterList([]);
          setSelectedMasterId(null);
        }
      } finally {
        if (!cancelled) setMasterLoading(false);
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
  }, [defaultName, defaultEmail, defaultPhone, namaPemesan, emailPemesan, noHpPemesan]);

  const selectedMaster = useMemo(
    () => masterList.find((m) => m.id === selectedMasterId) ?? null,
    [masterList, selectedMasterId]
  );

  const applyMasterToForm = (m: MasterWisataItem) => {
    setNamaPaket(m.nama_paket ?? "");
    setDurasiHari(Math.max(1, Number(m.durasi_hari) || 1));
    setDurasiMalam(Math.max(0, Number(m.durasi_malam) || 0));
    setHargaPaket(Math.max(0, Number(m.harga_paket) || 0));
    setDeskripsi((m.deskripsi ?? "") as string);
    const it = Array.isArray(m.itinerary) ? m.itinerary : [];
    if (it.length > 0) setItinerary(it.map((x) => String(x ?? "")));
    else setItinerary([""]);
    const foto = (m.foto_file_url ?? m.foto_url ?? "") as string;
    setFotoUrl(foto);
  };

  useEffect(() => {
    if (selectedMaster) applyMasterToForm(selectedMaster);
    // hanya saat user ganti selection
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMasterId]);

  const safeHari = useMemo(() => Math.max(1, Number(durasiHari) || 1), [durasiHari]);
  const safeMalam = useMemo(() => Math.max(0, Number(durasiMalam) || 0), [durasiMalam]);
  const safeHarga = useMemo(() => Math.max(0, Number(hargaPaket) || 0), [hargaPaket]);

  const itineraryClean = useMemo(
    () => itinerary.map((x) => x.trim()).filter((x) => x.length > 0),
    [itinerary]
  );

  const canSubmit = useMemo(() => {
    if (!namaPemesan.trim()) return false;
    if (!noHpPemesan.trim()) return false;
    if (!selectedMasterId) return false;
    if (!namaPaket.trim()) return false;
    if (safeHari <= 0) return false;
    if (safeHarga <= 0) return false;
    if (!deskripsi.trim()) return false;
    if (itineraryClean.length === 0) return false;
    return true;
  }, [
    namaPemesan,
    noHpPemesan,
    selectedMasterId,
    namaPaket,
    safeHari,
    safeHarga,
    deskripsi,
    itineraryClean.length,
  ]);

  const handleKirim = async () => {
    if (!namaPemesan.trim()) return toast.error("Nama pemesan wajib diisi.");
    if (!noHpPemesan.trim()) return toast.error("No. HP/WhatsApp wajib diisi.");
    if (!selectedMasterId) return toast.error("Pilih salah satu paket wisata terlebih dahulu.");
    if (!namaPaket.trim()) return toast.error("Nama paket wajib diisi.");
    if (!deskripsi.trim()) return toast.error("Deskripsi wajib diisi.");
    if (itineraryClean.length === 0) return toast.error("Isi minimal 1 lokasi itinerary.");
    if (!waktuPemesanan) return toast.error("Waktu pemesanan belum terisi.");
    if (safeHari <= 0) return toast.error("Durasi hari minimal 1.");
    if (safeHarga <= 0) return toast.error("Harga paket harus lebih dari 0.");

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
        kategoriPaket: "Komponen Wisata/Liburan",
        dibuat_sebagai_mitra: true,
        totalBiayaWisata: safeHarga,
        data_wisata: {
          nama_paket: namaPaket.trim(),
          durasi_hari: safeHari,
          durasi_malam: safeMalam,
          harga_paket: safeHarga,
          deskripsi: deskripsi.trim(),
          itinerary: itineraryClean,
          foto_url: fotoUrl.trim() || null,
          foto_data_url: null,
          waktu_pemesanan: waktuPemesanan,
          total: safeHarga,
        },
      };

      const res = await apiInstance.post<{ data?: { transaksi?: { id: number } } }>(
        "/api/request-products",
        payload
      );
      const transaksiId = res.data?.data?.transaksi?.id;
      toast.success("Permintaan Wisata/Liburan berhasil dikirim.");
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
          <Sun className="h-6 w-6 text-khaffah-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Komponen Wisata/Liburan</h1>
          <p className="text-sm text-muted-foreground">
            Buat permintaan paket wisata/liburan dengan itinerary dan foto.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="rounded-2xl border border-border bg-card shadow-sm">
            <CardHeader className="pb-4">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Pilih Paket Wisata/Liburan
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pilih salah satu paket wisata/liburan yang tersedia. Detail paket akan muncul di bawah.
                </p>
                <div className="mt-3">
                  {masterLoading ? (
                    <div className="text-sm text-muted-foreground">Memuat daftar paket liburan...</div>
                  ) : masterList.length === 0 ? (
                    <div className="text-sm text-amber-700">
                      Belum ada paket wisata yang diaktifkan. Tambahkan dulu dari admin:{" "}
                      <span className="font-semibold">Data Master → Master Wisata</span>.
                    </div>
                  ) : (
                    <Select
                      value={selectedMasterId ? String(selectedMasterId) : ""}
                      onValueChange={(val) => setSelectedMasterId(Number(val))}
                    >
                      <SelectTrigger className="w-full h-11 rounded-lg border-border bg-muted/30">
                        <SelectValue placeholder="Pilih paket wisata/liburan" />
                      </SelectTrigger>
                      <SelectContent>
                        {masterList.map((m) => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            <span className="font-medium">{m.nama_paket}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </CardHeader>
            {selectedMaster && (
              <div className="px-6 pb-4">
                <div className="rounded-xl border border-border bg-emerald-50/50 overflow-hidden">
                  <div className="bg-emerald-100 border-b border-emerald-200 px-4 py-2">
                    <span className="text-11 font-semibold text-emerald-800">
                      Paket wisata terpilih
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-3">
                        {fotoUrl.trim() && (
                          <div className="rounded-lg overflow-hidden border border-border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={fotoUrl.trim()}
                              alt={selectedMaster.nama_paket}
                              className="h-40 w-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                              }}
                            />
                          </div>
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          <Sun className="h-5 w-5 text-emerald-600 shrink-0" />
                          <h3 className="text-15 font-bold text-foreground">{selectedMaster.nama_paket}</h3>
                        </div>
                        <p className="text-12 text-muted-foreground">
                          Durasi {safeHari} hari{safeMalam ? ` / ${safeMalam} malam` : ""}
                        </p>
                        {deskripsi.trim() && (
                          <p className="text-12 text-muted-foreground whitespace-pre-line">{deskripsi}</p>
                        )}
                        {itineraryClean.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-11 font-semibold text-muted-foreground">Itinerary</p>
                            <ul className="text-12 text-foreground space-y-0.5">
                              {itineraryClean.slice(0, 5).map((loc, idx) => (
                                <li key={idx} className="flex items-start gap-1.5">
                                  <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-khaffah-primary shrink-0" />
                                  <span>{loc}</span>
                                </li>
                              ))}
                              {itineraryClean.length > 5 && (
                                <li className="text-11 text-muted-foreground">
                                  + {itineraryClean.length - 5} lokasi lainnya
                                </li>
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 border-t sm:border-t-0 sm:border-l border-emerald-200 pt-3 sm:pt-0 sm:pl-4 flex flex-col items-start sm:items-end gap-1">
                        {safeHarga > 0 ? (
                          <>
                            <p className="text-lg font-bold text-khaffah-primary tabular-nums">
                              {formatRupiah(safeHarga)}
                            </p>
                            <p className="text-11 text-muted-foreground">total paket</p>
                          </>
                        ) : (
                          <p className="text-12 text-muted-foreground font-medium">Hubungi untuk harga</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Nama Pemesan <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={namaPemesan}
                    onChange={(e) => setNamaPemesan(e.target.value)}
                    placeholder="Nama lengkap"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Email</Label>
                  <Input
                    type="email"
                    value={emailPemesan}
                    onChange={(e) => setEmailPemesan(e.target.value)}
                    placeholder="nama@email.com"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    No. HP / WhatsApp <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    value={noHpPemesan}
                    onChange={(e) => setNoHpPemesan(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Waktu Pemesanan</Label>
                  <Input
                    type="datetime-local"
                    value={waktuPemesanan}
                    readOnly
                    className="h-10 rounded-lg border-border bg-muted/30"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Nama Paket <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={namaPaket}
                  readOnly
                  placeholder="Pilih salah satu dari Master Wisata"
                  className="h-10 rounded-lg border-border bg-muted/30 bg-slate-50"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Durasi (Hari) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    value={safeHari}
                    readOnly
                    className="h-10 rounded-lg border-border bg-muted/30 bg-slate-50 tabular-nums"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Durasi (Malam)</Label>
                  <Input
                    type="number"
                    value={safeMalam}
                    readOnly
                    className="h-10 rounded-lg border-border bg-muted/30 bg-slate-50 tabular-nums"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">
                    Harga Paket (IDR) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={safeHarga > 0 ? formatRupiah(safeHarga) : ""}
                    readOnly
                    placeholder="Terisi dari Master Wisata"
                    className="h-10 rounded-lg border-border bg-muted/30 bg-slate-50 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Deskripsi <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  value={deskripsi}
                  readOnly
                  placeholder="Terisi dari Master Wisata"
                  className="rounded-lg border-border bg-muted/30 bg-slate-50"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Itinerary (Lokasi) <span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Itinerary diambil dari <span className="font-semibold">Master Wisata</span> yang diatur admin dan tidak dapat
                  diedit di sini.
                </p>
                {itineraryClean.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Itinerary belum diisi di Master Wisata. Minta admin untuk melengkapinya.
                  </div>
                ) : (
                  <ul className="space-y-1 rounded-lg border border-slate-200 bg-muted/20 px-3 py-2 text-sm text-foreground">
                    {itineraryClean.map((loc, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                        <span>{loc}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Button
                type="button"
                onClick={handleKirim}
                disabled={!canSubmit || submitting}
                className="w-full rounded-xl bg-khaffah-primary hover:bg-khaffah-primary/90 text-white font-medium h-11"
              >
                {submitting ? (
                  "Mengirim..."
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2 inline" />
                    Kirim Permintaan Paket Wisata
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
                Ringkasan
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Cek total sebelum mengirim</p>
            </div>
            <CardContent className="p-5 space-y-4">
              <div className="rounded-xl bg-muted/30 border border-border px-4 py-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Nama paket</span>
                  <span className="font-medium text-foreground text-right max-w-[60%] truncate">
                    {namaPaket.trim() || "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Durasi</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {safeHari} hari{safeMalam ? ` / ${safeMalam} malam` : ""}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Lokasi itinerary</span>
                  <span className="font-medium text-foreground tabular-nums">{itineraryClean.length || 0}</span>
                </div>
              </div>

              <div className="rounded-xl bg-khaffah-primary/10 border border-khaffah-primary/20 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-foreground">Total</span>
                <span className="text-xl font-bold text-khaffah-primary tabular-nums">
                  {safeHarga > 0 ? formatRupiah(safeHarga) : "—"}
                </span>
              </div>

              <p className="text-11 text-muted-foreground">
                Total mengikuti input harga paket.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

