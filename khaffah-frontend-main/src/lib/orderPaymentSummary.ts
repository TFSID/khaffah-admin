import type { Order } from "@/types/order";
import type { SnapshotLayananItem } from "@/types/order";
import { parseNumberLoose } from "@/lib/utils";

/** Pengelompokan baris rincian untuk tampilan order detail */
export type CostBreakdownGroup = "akomodasi" | "layanan" | "wisata" | "lainnya";

export type CostBreakdownLine = {
  label: string;
  value: number;
  detail?: string;
  group?: CostBreakdownGroup;
};

export interface OrderPaymentSummary {
  totalBiaya: number;
  jamaahCount: number;
  hargaPerPax: number;
  duration: number;
  departureDate: Date;
  returnDate: Date;
  costBreakdown: CostBreakdownLine[];
}

interface FallbackLayanan {
  layanan_wajib: SnapshotLayananItem[];
  layanan_tambahan: SnapshotLayananItem[];
}

/**
 * Menghitung total biaya, jemaah, dan harga per pax sesuai logic di order detail.
 * Dipakai di Rincian Pembayaran (order detail) dan halaman pembayaran (step 1).
 */
export function getOrderPaymentSummary(
  order: Order,
  fallbackLayanan?: FallbackLayanan | null
): OrderPaymentSummary {
  const snap = order.snapshot_produk;
  const isKomponenVisa = snap?.kategori_paket === "Komponen Visa";
  const dataVisa = snap?.data_visa as {
    layanan_nama?: string;
    jumlah_visa?: number;
    harga_per_pax?: number;
    total?: number;
    tanggal_keberangkatan?: string;
  } | undefined;

  const isKomponenBadalUmrah = snap?.kategori_paket === "Komponen Badal Umrah";
  const dataBadalUmrah = snap?.data_badal_umrah as {
    layanan_nama?: string;
    layanan_slug?: string;
    waktu_pemesanan?: string;
    harga_per_pax?: number;
    jumlah_jamaah?: number;
    total?: number;
  } | undefined;

  const isKomponenBadalHaji = snap?.kategori_paket === "Komponen Badal Haji";
  const dataBadalHaji = snap?.data_badal_haji as {
    layanan_nama?: string;
    layanan_slug?: string;
    waktu_pemesanan?: string;
    harga_per_pax?: number;
    jumlah_jamaah?: number;
    total?: number;
  } | undefined;

  const isKomponenTiketPesawat = snap?.kategori_paket === "Komponen Tiket Pesawat";
  const dataTiketPesawat = snap?.data_tiket_pesawat as {
    maskapai_nama?: string;
    maskapai_id?: string;
    waktu_pemesanan?: string;
    tanggal_keberangkatan?: string;
    tanggal_kepulangan?: string;
    harga_per_pax?: number;
    jumlah_penumpang?: number;
    total?: number;
  } | undefined;

  const isKomponenPerlengkapan = snap?.kategori_paket === "Komponen Perlengkapan";
  const dataPerlengkapan = snap?.data_perlengkapan as
    | {
        items?: Array<{
          layanan_nama?: string;
          layanan_slug?: string;
          jenis_perlengkapan?: string;
          jumlah_pesanan?: number;
          harga_per_item?: number;
          subtotal?: number;
        }>;
        subtotal?: number;
        ongkir?: number;
        total?: number;
        waktu_pemesanan?: string;
      }
    | undefined;

  /** Mitra: permintaan wisata/liburan (Master Wisata) */
  const isKomponenWisataLiburan =
    snap?.kategori_paket === "Komponen Wisata/Liburan" ||
    (typeof snap?.kategori_paket === "string" &&
      snap.kategori_paket.toLowerCase().includes("wisata/liburan"));
  const dataWisata = snap?.data_wisata as
    | {
        nama_paket?: string;
        durasi_hari?: number;
        durasi_malam?: number;
        harga_paket?: number;
        deskripsi?: string;
        itinerary?: string | unknown;
        foto_url?: string | null;
        waktu_pemesanan?: string;
        total?: number;
      }
    | undefined;

  const isKomponenMutawwif = snap?.kategori_paket === "Komponen Mutawwif";
  const dataMutawwif = snap?.data_mutawwif as
    | {
        mutawwif_id?: number;
        mutawwif_nama?: string;
        jenis_kelamin?: string;
        status_pernikahan?: string;
        foto_url?: string;
        harga_per_hari?: number;
        jumlah_hari?: number;
        subtotal?: number;
        total?: number;
        catatan?: string;
        waktu_pemesanan?: string;
      }
    | undefined;

  if (isKomponenMutawwif && dataMutawwif) {
    const jumlahHari = Math.max(Number(dataMutawwif.jumlah_hari) || 1, 1);
    const totalBiaya = parseNumberLoose(dataMutawwif.total ?? order.total_biaya);
    const hargaPerHari =
      parseNumberLoose(dataMutawwif.harga_per_hari) ||
      (totalBiaya > 0 ? totalBiaya / jumlahHari : 0);

    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      const label = dataMutawwif.mutawwif_nama || "Mutawwif";
      const fmt = (n: number) =>
        new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(n);
      costBreakdown.push({
        label,
        value: totalBiaya,
        detail: `${jumlahHari} hari × ${fmt(hargaPerHari)} = ${fmt(totalBiaya)}`,
        group: "lainnya",
      });
    }

    const waktuStr = dataMutawwif.waktu_pemesanan ?? null;
    const departureDate = waktuStr ? new Date(waktuStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);

    return {
      totalBiaya,
      jamaahCount: jumlahHari,
      hargaPerPax: hargaPerHari,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenPerlengkapan && dataPerlengkapan) {
    const items = Array.isArray(dataPerlengkapan.items) ? dataPerlengkapan.items : [];
    const totalQty = Math.max(
      items.reduce((sum, it) => sum + Math.max(Number(it.jumlah_pesanan) || 0, 0), 0),
      1
    );
    const totalBiaya = parseNumberLoose(dataPerlengkapan.total ?? order.total_biaya);
    const subtotal = parseNumberLoose(dataPerlengkapan.subtotal);
    const ongkir = parseNumberLoose(dataPerlengkapan.ongkir);
    const hargaPerPax = totalBiaya > 0 && totalQty > 0 ? totalBiaya / totalQty : 0;
    const costBreakdown: CostBreakdownLine[] = [];

    const formatCurrency = (n: number) =>
      new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(n);

    items.forEach((it) => {
      const qty = Math.max(Number(it.jumlah_pesanan) || 0, 0);
      const harga = parseNumberLoose(it.harga_per_item);
      const lineSubtotal = parseNumberLoose(it.subtotal) || (qty > 0 ? qty * harga : 0);
      if (qty > 0 && lineSubtotal > 0) {
        const jenis =
          it.jenis_perlengkapan === "perempuan"
            ? "Perempuan"
            : it.jenis_perlengkapan === "laki"
              ? "Laki-laki"
              : (it.jenis_perlengkapan ?? "");
        const name = it.layanan_nama ?? it.layanan_slug ?? "Perlengkapan";
        costBreakdown.push({
          label: jenis ? `${name} (${jenis})` : name,
          value: lineSubtotal,
          detail: `${qty} item × ${formatCurrency(harga)} = ${formatCurrency(lineSubtotal)}`,
          group: "lainnya",
        });
      }
    });

    if (ongkir > 0) {
      costBreakdown.push({
        label: "Ongkir",
        value: ongkir,
        detail: formatCurrency(ongkir),
        group: "lainnya",
      });
    }

    // waktu_pemesanan dipakai sebagai anchor tanggal (kalau ada)
    const waktuStr = dataPerlengkapan.waktu_pemesanan ?? null;
    const departureDate = waktuStr ? new Date(waktuStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);

    // Jika totalBiaya kosong tapi ada subtotal/ongkir, fallback hitung dari breakdown
    const totalFromBreakdown =
      costBreakdown.length > 0 ? costBreakdown.reduce((s, x) => s + x.value, 0) : 0;
    const finalTotal = totalBiaya > 0 ? totalBiaya : totalFromBreakdown > 0 ? totalFromBreakdown : subtotal + ongkir;
    const finalHarga = finalTotal > 0 && totalQty > 0 ? finalTotal / totalQty : hargaPerPax;

    return {
      totalBiaya: finalTotal,
      jamaahCount: totalQty,
      hargaPerPax: finalHarga,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenTiketPesawat && dataTiketPesawat) {
    const totalBiaya = parseNumberLoose(dataTiketPesawat.total ?? order.total_biaya);
    const jumlahPenumpang = Math.max(Number(dataTiketPesawat.jumlah_penumpang) || 1, 1);
    const hargaPerPax = parseNumberLoose(dataTiketPesawat.harga_per_pax) || (totalBiaya > 0 ? totalBiaya / jumlahPenumpang : 0);
    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      costBreakdown.push({
        label: dataTiketPesawat.maskapai_nama || "Tiket Pesawat",
        value: totalBiaya,
        detail: `${jumlahPenumpang} penumpang × ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(hargaPerPax)} = ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalBiaya)}`,
        group: "lainnya",
      });
    }
    const depStr = dataTiketPesawat.tanggal_keberangkatan ?? dataTiketPesawat.waktu_pemesanan ?? null;
    const departureDate = depStr ? new Date(depStr) : new Date();
    const retStr = dataTiketPesawat.tanggal_kepulangan ?? null;
    const returnDate = retStr ? new Date(retStr) : new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);
    return {
      totalBiaya,
      jamaahCount: jumlahPenumpang,
      hargaPerPax,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenBadalUmrah && dataBadalUmrah) {
    const totalBiaya = parseNumberLoose(dataBadalUmrah.total ?? order.total_biaya);
    const jumlahJamaah = Math.max(Number(dataBadalUmrah.jumlah_jamaah) || 1, 1);
    const hargaPerPax = parseNumberLoose(dataBadalUmrah.harga_per_pax) || (totalBiaya > 0 ? totalBiaya / jumlahJamaah : 0);
    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      costBreakdown.push({
        label: dataBadalUmrah.layanan_nama || "Badal Umrah",
        value: totalBiaya,
        detail: `${jumlahJamaah} jamaah × ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(hargaPerPax)} = ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalBiaya)}`,
        group: "lainnya",
      });
    }
    const waktuStr = dataBadalUmrah.waktu_pemesanan ?? null;
    const departureDate = waktuStr ? new Date(waktuStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);
    return {
      totalBiaya,
      jamaahCount: jumlahJamaah,
      hargaPerPax,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenBadalHaji && dataBadalHaji) {
    const totalBiaya = parseNumberLoose(dataBadalHaji.total ?? order.total_biaya);
    const jumlahJamaah = Math.max(Number(dataBadalHaji.jumlah_jamaah) || 1, 1);
    const hargaPerPax = parseNumberLoose(dataBadalHaji.harga_per_pax) || (totalBiaya > 0 ? totalBiaya / jumlahJamaah : 0);
    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      costBreakdown.push({
        label: dataBadalHaji.layanan_nama || "Badal Haji",
        value: totalBiaya,
        detail: `${jumlahJamaah} jamaah × ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(hargaPerPax)} = ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalBiaya)}`,
        group: "lainnya",
      });
    }
    const waktuStr = dataBadalHaji.waktu_pemesanan ?? null;
    const departureDate = waktuStr ? new Date(waktuStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);
    return {
      totalBiaya,
      jamaahCount: jumlahJamaah,
      hargaPerPax,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenVisa && dataVisa) {
    const totalBiaya = parseNumberLoose(dataVisa.total ?? order.total_biaya);
    const jumlahVisa = Math.max(Number(dataVisa.jumlah_visa) || 1, 1);
    const hargaPerPax = parseNumberLoose(dataVisa.harga_per_pax) || (totalBiaya > 0 ? totalBiaya / jumlahVisa : 0);
    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      costBreakdown.push({
        label: dataVisa.layanan_nama || "Visa",
        value: totalBiaya,
        detail: `${jumlahVisa} visa × ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(hargaPerPax)} = ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(totalBiaya)}`,
        group: "lainnya",
      });
    }
    const depStr = dataVisa.tanggal_keberangkatan ?? snap?.tanggal_program_umrah?.departureDate ?? null;
    const departureDate = depStr ? new Date(depStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + 1);
    return {
      totalBiaya,
      jamaahCount: jumlahVisa,
      hargaPerPax,
      duration: 0,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  if (isKomponenWisataLiburan && dataWisata) {
    const totalBiaya = parseNumberLoose(dataWisata.total ?? order.total_biaya);
    const hargaPaket = parseNumberLoose(dataWisata.harga_paket);
    const durasiHari = Math.max(Number(dataWisata.durasi_hari) || 1, 1);
    const durasiMalam = Math.max(Number(dataWisata.durasi_malam) || 0, 0);
    const fmt = (n: number) =>
      new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
      }).format(n);
    const costBreakdown: CostBreakdownLine[] = [];
    if (totalBiaya > 0) {
      costBreakdown.push({
        label: dataWisata.nama_paket || "Paket wisata / liburan",
        value: totalBiaya,
        detail:
          hargaPaket > 0
            ? `${durasiHari} hari${durasiMalam > 0 ? ` / ${durasiMalam} malam` : ""} · ${fmt(hargaPaket)}`
            : undefined,
        group: "wisata",
      });
    }
    const waktuStr = dataWisata.waktu_pemesanan ?? null;
    const departureDate = waktuStr ? new Date(waktuStr) : new Date();
    const returnDate = new Date(departureDate);
    returnDate.setDate(returnDate.getDate() + Math.max(durasiHari - 1, 0));
    return {
      totalBiaya,
      jamaahCount: 1,
      hargaPerPax: totalBiaya > 0 ? totalBiaya : hargaPaket,
      duration: durasiHari,
      departureDate,
      returnDate,
      costBreakdown,
    };
  }

  const jamaahCount = order.jamaah_data?.length || 1;
  const tanggalProgram = snap?.tanggal_program_umrah;
  const depStr = tanggalProgram?.departureDate ?? null;
  const retStr = tanggalProgram?.returnDate ?? null;
  const departureDate = depStr ? new Date(depStr) : new Date("2025-08-21");
  const returnDate = retStr
    ? new Date(retStr)
    : (() => {
        const r = new Date(departureDate);
        r.setDate(departureDate.getDate() + 9);
        return r;
      })();
  // Sama seperti product-request summary & backend: hari program inklusif (check-in s/d check-out)
  const rawDiff = Math.round(
    (returnDate.getTime() - departureDate.getTime()) / (24 * 60 * 60 * 1000)
  );
  const duration = Number.isFinite(rawDiff) ? Math.max(rawDiff + 1, 1) : 9;

  const dataHotel = snap?.data_hotel;
  const costBreakdown: CostBreakdownLine[] = [];
  const hari = Math.max(duration, 1);
  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(n);

  if (dataHotel) {
    const roomDetails = Array.isArray(dataHotel.room_details)
      ? dataHotel.room_details
      : [];
    if (roomDetails.length > 0) {
      const hotelName = (dataHotel.hotelMekkah ?? dataHotel.hotelMadinah ?? "Hotel") as string;
      roomDetails.forEach((rd: { roomTypeName?: string | null; qty?: number; hargaPerMalam?: number | null }) => {
        const qty = Math.max(Number(rd.qty) || 0, 0);
        const harga = parseNumberLoose(rd.hargaPerMalam);
        if (qty > 0 && harga > 0) {
          const value = harga * qty * hari;
          const label = rd.roomTypeName
            ? `${rd.roomTypeName} (${hotelName})`
            : hotelName;
          costBreakdown.push({
            label,
            value,
            detail: `${qty} kamar × ${hari} hari × ${formatCurrency(harga)} = ${formatCurrency(value)}`,
            group: "akomodasi",
          });
        }
      });
    } else {
      const hMekkah = parseNumberLoose(dataHotel.hotelMekkahHarga);
      const hMadinah = parseNumberLoose(dataHotel.hotelMadinahHarga);
      const kamar = Math.max(parseNumberLoose(dataHotel.kuotaKamar) || 1, 1);
      if (hMekkah > 0) {
        const value = hMekkah * kamar * hari;
        costBreakdown.push({
          label: dataHotel.hotelMekkah
            ? `Hotel Mekkah (${dataHotel.hotelMekkah})`
            : "Hotel Mekkah",
          value,
          detail: `${kamar} kamar × ${hari} hari × ${formatCurrency(hMekkah)} / malam (perkiraan)`,
          group: "akomodasi",
        });
      }
      if (hMadinah > 0) {
        const value = hMadinah * kamar * hari;
        costBreakdown.push({
          label: dataHotel.hotelMadinah
            ? `Hotel Madinah (${dataHotel.hotelMadinah})`
            : "Hotel Madinah",
          value,
          detail: `${kamar} kamar × ${hari} hari × ${formatCurrency(hMadinah)} / malam (perkiraan)`,
          group: "akomodasi",
        });
      }
    }
  }

  const layananWajib =
    Array.isArray(snap?.layanan_wajib) && (snap.layanan_wajib?.length ?? 0) > 0
      ? snap.layanan_wajib
      : fallbackLayanan?.layanan_wajib ?? [];
  const layananTambahan =
    Array.isArray(snap?.layanan_tambahan) &&
    (snap.layanan_tambahan?.length ?? 0) > 0
      ? snap.layanan_tambahan
      : fallbackLayanan?.layanan_tambahan ?? [];

  const toLayananValue = (item: {
    harga?: number | string;
    satuan?: string | null;
  }) => {
    const base = parseNumberLoose(item.harga);
    if (!base || base <= 0) return 0;
    const satuan = (item.satuan ?? "").toLowerCase();
    const perPax = /pax|orang/.test(satuan);
    const perHari = /hari/.test(satuan);
    const mult = perPax ? jamaahCount : perHari ? duration : 1;
    return base * mult;
  };
  const getLayananDetail = (
    item: { harga?: number | string; satuan?: string | null },
    value: number
  ) => {
    const base = parseNumberLoose(item.harga);
    if (!base || base <= 0) return undefined;
    const satuan = (item.satuan ?? "").trim() || "/pax";
    const perPax = /pax|orang/.test(satuan.toLowerCase());
    const perHari = /hari/.test(satuan.toLowerCase());
    const multLabel = perPax
      ? `${jamaahCount} orang`
      : perHari
        ? `${duration} hari`
        : "1";
    return `${formatCurrency(base)} ${satuan} × ${multLabel} = ${formatCurrency(value)}`;
  };

  [...layananWajib, ...layananTambahan].forEach((item) => {
    const value = toLayananValue(item);
    if (value > 0 && item.nama) {
      const detail = getLayananDetail(item, value);
      costBreakdown.push({ label: item.nama, value, detail, group: "layanan" });
    }
  });

  const kategoriPaket = snap?.kategori_paket;
  const wisataTotalSnap = parseNumberLoose(snap?.wisata_total_perkiraan);
  const wisataUnit = parseNumberLoose(snap?.wisata_harga_perkiraan);
  let wisataLineTotal = 0;
  if (wisataTotalSnap > 0) {
    wisataLineTotal = wisataTotalSnap;
  } else if (kategoriPaket === "Umrah Plus Liburan" && wisataUnit > 0) {
    wisataLineTotal = wisataUnit * jamaahCount;
  }
  if (wisataLineTotal > 0) {
    const namaPaket =
      typeof snap?.additionalDestination === "string" && snap.additionalDestination.trim()
        ? snap.additionalDestination.trim()
        : "Paket wisata liburan";
    const detail =
      wisataTotalSnap > 0
        ? formatCurrency(wisataLineTotal)
        : `${formatCurrency(wisataUnit)} × ${jamaahCount} jemaah = ${formatCurrency(wisataLineTotal)}`;
    costBreakdown.push({
      label: `Wisata liburan (${namaPaket})`,
      value: wisataLineTotal,
      detail,
      group: "wisata",
    });
  }

  const totalFromApi = parseNumberLoose(order.total_biaya);
  const hargaPerPaxFromSnapshot = parseNumberLoose(snap?.harga_per_pax);
  const totalFromRincian =
    costBreakdown.length > 0
      ? costBreakdown.reduce((sum, item) => sum + item.value, 0)
      : 0;

  const isCustomUmrahRequest =
    snap?.tipe === "umrah_custom" &&
    typeof kategoriPaket === "string" &&
    !kategoriPaket.startsWith("Komponen");

  const totalBiaya =
    isCustomUmrahRequest && totalFromRincian > 0
      ? totalFromRincian
      : totalFromApi > 0
        ? totalFromApi
        : hargaPerPaxFromSnapshot > 0
          ? hargaPerPaxFromSnapshot * jamaahCount
          : totalFromRincian > 0
            ? totalFromRincian
            : 0;

  const hargaPerPax =
    jamaahCount > 0 ? totalBiaya / jamaahCount : totalBiaya;

  return {
    totalBiaya,
    jamaahCount,
    hargaPerPax,
    duration,
    departureDate,
    returnDate,
    costBreakdown,
  };
}
