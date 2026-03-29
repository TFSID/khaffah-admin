import { Header } from "@/components/shared";
import { useFormContext, useWatch } from "react-hook-form";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiInstance } from "@/lib/axios";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RequestProduct } from "@/typing/request-product";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Search } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { CariHotelModal, type HotelItem } from "./cari_hotel_modal";

type BandaraItem = { value: string; label: string };
type MaskapaiItem = { id: number; nama_maskapai: string; kode_iata?: string };
/** Opsi dari GET /api/master-wisata/list (paket wisata aktif). */
type WisataLiburanOption = { id: number; value: string; hargaPaket: number; durasiStr: string };

interface JourneyFormProps {
  onNext?: () => void;
  onBack?: () => void;
}

const PLUS_LIBURAN_LABEL = "Umrah Plus Liburan";

const JourneyForm = ({ onNext, onBack }: JourneyFormProps) => {
  const form = useFormContext<RequestProduct>();
  const searchParams = useSearchParams();
  const kategoriPaket = useWatch({ control: form.control, name: "kategoriPaket" });
  /** URL atau nilai form (draft localStorage bisa punya kategori tanpa query). */
  const isPlusLiburan =
    searchParams.get("kategori") === "plus-liburan" || kategoriPaket === PLUS_LIBURAN_LABEL;
  const [bandaraList, setBandaraList] = useState<BandaraItem[]>([]);
  const [hotelList, setHotelList] = useState<HotelItem[]>([]);
  const [maskapaiList, setMaskapaiList] = useState<MaskapaiItem[]>([]);
  const [wisataLiburanOptions, setWisataLiburanOptions] = useState<WisataLiburanOption[]>([]);
  const [wisataLiburanLoading, setWisataLiburanLoading] = useState(false);
  const [cariHotelOpen, setCariHotelOpen] = useState(false);
  const [hotelPickerCity, setHotelPickerCity] = useState<"mekkah" | "madinah">("mekkah");

  useEffect(() => {
    apiInstance
      .get("/api/utility/bandara")
      .then((res) => {
        const data = res?.data?.data ?? [];
        setBandaraList(Array.isArray(data) ? data : []);
      })
      .catch(() => setBandaraList([]));
  }, []);

  useEffect(() => {
    apiInstance
      .get("/api/utility/hotels")
      .then((res) => {
        const data = res?.data?.data ?? [];
        setHotelList(Array.isArray(data) ? data : []);
      })
      .catch(() => setHotelList([]));
  }, []);

  useEffect(() => {
    apiInstance
      .get("/api/utility/maskapai")
      .then((res) => {
        const data = res?.data?.data ?? [];
        setMaskapaiList(Array.isArray(data) ? data : []);
      })
      .catch(() => setMaskapaiList([]));
  }, []);

  useEffect(() => {
    if (!isPlusLiburan) {
      setWisataLiburanOptions([]);
      setWisataLiburanLoading(false);
      return;
    }
    setWisataLiburanLoading(true);
    apiInstance
      .get("/api/master-wisata/list")
      .then((res) => {
        const raw = res?.data?.data ?? [];
        const arr = Array.isArray(raw) ? raw : [];
        const list: WisataLiburanOption[] = arr
          .filter(
            (x: { id?: unknown; nama_paket?: string }) =>
              x != null && typeof x.id === "number" && typeof x.nama_paket === "string" && x.nama_paket.trim() !== ""
          )
          .map(
            (x: {
              id: number;
              nama_paket: string;
              durasi_hari?: number;
              durasi_malam?: number;
              harga_paket?: number;
            }) => {
              const nama = x.nama_paket.trim();
              const h = Number(x.durasi_hari) || 0;
              const m = Number(x.durasi_malam) || 0;
              const hargaPaket =
                typeof x.harga_paket === "number" && Number.isFinite(x.harga_paket)
                  ? Math.max(0, Math.round(x.harga_paket))
                  : Math.max(0, Math.round(Number(x.harga_paket) || 0));
              const durasiStr = h > 0 || m > 0 ? `${h}H ${m}M` : "";
              return { id: x.id, value: nama, hargaPaket, durasiStr };
            }
          );
        setWisataLiburanOptions(list);
      })
      .catch(() => setWisataLiburanOptions([]))
      .finally(() => setWisataLiburanLoading(false));
  }, [isPlusLiburan]);

  const hotelMekkahOptions = hotelList.filter((h) => (h.kota || "").toLowerCase().includes("makkah") || (h.kota || "").toLowerCase().includes("mekkah"));
  const hotelMadinahOptions = hotelList.filter((h) => (h.kota || "").toLowerCase().includes("madinah"));

  // Deduplikasi maskapai berdasarkan nama_maskapai agar tidak ada duplicate key (value) di Select
  const maskapaiUnik = maskapaiList.reduce<MaskapaiItem[]>((acc, m) => {
    if (!acc.some((x) => x.nama_maskapai === m.nama_maskapai)) acc.push(m);
    return acc;
  }, []);

  return (
    <div className="sm:space-y-6">
      <div className="p-4 sm:p-0">
        <Header
          title="Perjalanan"
          description={
            isPlusLiburan
              ? "Lengkapi hotel, penerbangan, dan opsi paket wisata tambahan untuk permintaan Umrah Plus Liburan Anda."
              : "Lengkapi informasi di bawah ini untuk memulai rancangan paket umrah custom yang disesuaikan dengan keinginan Anda."
          }
        />
      </div>
      <Card className="rounded-none md:rounded-2xl">
        <CardHeader>
          <div>
            <h1 className="text-12  md:text-14 lg:text-16 font-bold">{`Tentukan Hotel`}</h1>
            <p className="text-10  md:text-12  lg:text-14">
              Pilih hotel di Mekkah dan Madinah — keduanya ditampilkan sekaligus agar Anda bisa mengisi keduanya tanpa berganti tab.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-semibold flex items-center gap-2 text-teal-700">
                  <Building2 className="w-4 h-4 shrink-0" />
                  Hotel Mekkah
                </p>
                <div className="flex gap-2 flex-wrap items-center">
                  <div className="flex-1 min-w-[160px] flex items-center gap-2 bg-khaffah-neutral-light py-3 px-4 rounded-md border border-input">
                    <span className="text-muted-foreground truncate">
                      {form.watch("hotelMekkah") || "Belum dipilih"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHotelPickerCity("mekkah");
                      setCariHotelOpen(true);
                    }}
                    className="bg-teal-600 text-white px-5 py-3 rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors shrink-0 flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    Cari Hotel
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold flex items-center gap-2 text-teal-700">
                  <Building2 className="w-4 h-4 shrink-0" />
                  Hotel Madinah
                </p>
                <div className="flex gap-2 flex-wrap items-center">
                  <div className="flex-1 min-w-[160px] flex items-center gap-2 bg-khaffah-neutral-light py-3 px-4 rounded-md border border-input">
                    <span className="text-muted-foreground truncate">
                      {form.watch("hotelMadinah") || "Belum dipilih"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHotelPickerCity("madinah");
                      setCariHotelOpen(true);
                    }}
                    className="bg-teal-600 text-white px-5 py-3 rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors shrink-0 flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    Cari Hotel
                  </button>
                </div>
              </div>
            </div>
            <CariHotelModal
              open={cariHotelOpen}
              onOpenChange={(open) => {
                setCariHotelOpen(open);
              }}
              hotelList={hotelPickerCity === "mekkah" ? hotelMekkahOptions : hotelMadinahOptions}
              onSelectHotel={(hotel) => {
                if (hotelPickerCity === "mekkah") {
                  form.setValue("hotelMekkah", hotel.nama_hotel);
                  form.setValue(
                    "hotelMekkahHarga",
                    typeof hotel.harga_mulai === "string" ? parseFloat(hotel.harga_mulai) : hotel.harga_mulai ?? null
                  );
                } else {
                  form.setValue("hotelMadinah", hotel.nama_hotel);
                  form.setValue(
                    "hotelMadinahHarga",
                    typeof hotel.harga_mulai === "string" ? parseFloat(hotel.harga_mulai) : hotel.harga_mulai ?? null
                  );
                }
              }}
              selectedValue={
                hotelPickerCity === "mekkah"
                  ? (form.watch("hotelMekkah") ?? "")
                  : (form.watch("hotelMadinah") ?? "")
              }
              title={hotelPickerCity === "mekkah" ? "Cari Hotel Mekkah" : "Cari Hotel Madinah"}
            />
            {(form.formState.errors.hotelMekkah?.message || form.formState.errors.hotelMadinah?.message) && (
              <p className="text-sm text-destructive">
                {form.formState.errors.hotelMekkah?.message || form.formState.errors.hotelMadinah?.message}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-none md:rounded-2xl">
        <CardHeader>
           <div>
            <h1 className="text-12  md:text-14 lg:text-16 font-bold">{`Tentukan Maskapai`}</h1>
            <p className="text-10  md:text-12  lg:text-14">{`Informasikan preferensi penerbangan Anda. Kami akan mencari rute dan maskapai terbaik sesuai lokasi keberangkatan Anda.`}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="departureAirport"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lokasi Keberangkatan Bandara</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <SelectTrigger className="w-full bg-khaffah-neutral-light py-6 px-4">
                            <SelectValue placeholder="Lokasi Keberangkatan Bandara" />
                        </SelectTrigger>
                        <SelectContent>
                            {bandaraList.length > 0 ? (
                              bandaraList.map((b) => (
                                <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                              ))
                            ) : (
                              <>
                                <SelectItem value="CGK">Soekarno-Hatta (CGK) - Jakarta</SelectItem>
                                <SelectItem value="SUB">Juanda (SUB) - Surabaya</SelectItem>
                              </>
                            )}
                        </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="arrivalAirport"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lokasi Kepulangan Bandara</FormLabel>
                  <FormControl>
                     <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <SelectTrigger className="w-full bg-khaffah-neutral-light py-6 px-4">
                            <SelectValue placeholder="Lokasi Kepulangan Bandara" />
                        </SelectTrigger>
                        <SelectContent>
                            {bandaraList.length > 0 ? (
                              bandaraList.map((b) => (
                                <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                              ))
                            ) : (
                              <>
                                <SelectItem value="CGK">Soekarno-Hatta (CGK) - Jakarta</SelectItem>
                                <SelectItem value="SUB">Juanda (SUB) - Surabaya</SelectItem>
                              </>
                            )}
                        </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="namaMaskapai"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferensi Maskapai (opsional)</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value ?? ""}>
                      <SelectTrigger className="w-full bg-khaffah-neutral-light py-6 px-4">
                        <SelectValue placeholder="Pilih Maskapai" />
                      </SelectTrigger>
                      <SelectContent>
                        {maskapaiUnik.map((m) => (
                          <SelectItem key={m.id} value={m.nama_maskapai}>
                            {m.nama_maskapai}
                            {m.kode_iata ? ` (${m.kode_iata})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </CardContent>
      </Card>

      {isPlusLiburan && (
        <Card className="rounded-none md:rounded-2xl bg-khaffah-neutral-light">
          <CardHeader>
            <div>
              <h2 className="text-12 md:text-14 lg:text-16 font-bold text-foreground">
                Tujuan Tambahan (Opsional)
              </h2>
              <p className="text-10 md:text-12 lg:text-14 text-foreground mt-1">
                Pilih paket wisata/liburan tambahan dari master (yang aktif di admin). Harga paket ditampilkan untuk referensi; detail pembayaran mengikuti konfirmasi dari tim kami.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="additionalDestination"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">Negara / Kota Tujuan</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={(v) => {
                        if (!v) {
                          field.onChange("");
                          form.setValue("negaraLiburan", []);
                          form.setValue("wisataHargaPaket", null);
                          return;
                        }
                        const opt = wisataLiburanOptions.find((o) => String(o.id) === v);
                        const nama = opt?.value ?? "";
                        field.onChange(nama);
                        form.setValue("negaraLiburan", nama ? [nama] : []);
                        form.setValue("wisataHargaPaket", opt != null ? opt.hargaPaket : null);
                      }}
                      value={(() => {
                        const cur = (field.value ?? "").trim();
                        if (!cur) return "";
                        const match = wisataLiburanOptions.find((o) => o.value === cur);
                        return match ? String(match.id) : "";
                      })()}
                    >
                      <SelectTrigger className="w-full bg-white py-6 px-4 rounded-lg border border-input">
                        <SelectValue placeholder="Pilih paket wisata / liburan" />
                      </SelectTrigger>
                      <SelectContent className="max-w-[min(100vw-2rem,28rem)]">
                        {wisataLiburanOptions.map((opt) => (
                          <SelectItem key={opt.id} value={String(opt.id)}>
                            <span className="flex flex-col items-start gap-0.5 py-0.5">
                              <span className="text-left leading-snug font-medium">
                                {opt.value}
                                {opt.durasiStr ? (
                                  <span className="font-normal text-muted-foreground"> · {opt.durasiStr}</span>
                                ) : null}
                              </span>
                              <span className="text-xs font-semibold text-teal-700">
                                {formatRupiah(opt.hargaPaket)}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  {(() => {
                    const cur = (field.value ?? "").trim();
                    const opt = wisataLiburanOptions.find((o) => o.value === cur);
                    if (!opt) return null;
                    return (
                      <p className="text-11 md:text-12 font-semibold text-teal-800 pt-1">
                        Harga paket wisata: {formatRupiah(opt.hargaPaket)}
                      </p>
                    );
                  })()}
                  <FormMessage />
                </FormItem>
              )}
            />
            {wisataLiburanLoading ? (
              <p className="text-10 md:text-12 text-muted-foreground">Memuat daftar paket wisata…</p>
            ) : wisataLiburanOptions.length === 0 ? (
              <p className="text-10 md:text-12 text-muted-foreground">
                Belum ada paket wisata aktif. Aktifkan entri di admin (Master Wisata) agar muncul di sini.
              </p>
            ) : null}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="w-full sm:w-[11rem] shrink-0 py-3 rounded-xl border-2 border-input bg-white font-bold text-12 md:text-14 text-foreground hover:bg-muted transition-colors"
                >
                  Kembali
                </button>
              )}
              <button
                className="bg-teal-600 hover:bg-teal-700 py-3 rounded-xl flex-1 text-white font-bold text-12 md:text-14 lg:text-16 transition-colors"
                type="button"
                onClick={onNext}
              >
                Pilih Pelayanan
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {!isPlusLiburan && (
        <Card className="rounded-none md:rounded-2xl">
          <CardContent className="pt-6">
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="w-full sm:w-[11rem] shrink-0 py-3 rounded-xl border-2 border-input bg-white font-bold text-12 md:text-14 text-foreground hover:bg-muted transition-colors"
                >
                  Kembali
                </button>
              )}
              <button
                className="bg-khaffah-primary py-3 rounded-xl flex-1 text-white font-bold text-12 md:text-14 lg:text-16"
                type="button"
                onClick={onNext}
              >
                Pilih Pelayanan
              </button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default JourneyForm;
