"use client";

import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";
import Link from "next/link";

const CardKomponenMitra = () => {
  const items: Array<{
    name: string;
    icon: string;
    href?: string;
    soonLabel?: string;
  }> = [
    {
      name: "Hotel",
      icon: "/svg/hotel.svg",
      href: "/mitra/komponen/hotel",
    },
    {
      name: "Wisata/Liburan",
      icon: "/svg/museum.svg",
      href: "/mitra/komponen/wisata",
    },
    {
      name: "Tiket",
      icon: "/svg/tiket.svg",
      href: "/mitra/komponen/tiket",
    },
    {
      name: "Transportasi",
      icon: "/svg/transportasi.svg",
      soonLabel: "Segera",
    },
    {
      name: "Visa",
      icon: "/svg/visa.svg",
      href: "/mitra/komponen/visa",
    },
    {
      name: "Guide",
      icon: "/svg/guide.svg",
      soonLabel: "Segera",
    },
    {
      name: "Mutawwif",
      icon: "/svg/guide.svg",
      href: "/mitra/komponen/mutawwif",
    },
    {
      name: "Perlengkapan",
      icon: "/svg/perlengkapan.svg",
      href: "/mitra/komponen/perlengkapan",
    },
    {
      name: "Siskopatuh",
      icon: "/svg/siskopatuh.svg",
      soonLabel: "Segera",
    },
    {
      name: "Handling",
      icon: "/svg/handling.svg",
      soonLabel: "Segera",
    },
    {
      name: "Badal Haji",
      icon: "/svg/badalhaji.svg",
      href: "/mitra/komponen/badal_haji",
    },
    {
      name: "Badal Umrah",
      icon: "/svg/badalumrah.svg",
      href: "/mitra/komponen/badal_umrah",
    },
    {
      name: "Tour Leader",
      icon: "/svg/tourleader.svg",
      soonLabel: "Segera",
    },
    {
      name: "Tiket Kereta",
      icon: "/svg/tiketkereta.svg",
      soonLabel: "Segera",
    },
    {
      name: "Jabal Khandama",
      icon: "/svg/jabalkhandama.svg",
      soonLabel: "Segera",
    },
    {
      name: "Taif",
      icon: "/svg/taif.svg",
      soonLabel: "Segera",
    },
    {
      name: "Al Ula",
      icon: "/svg/alula.svg",
      soonLabel: "Segera",
    },
    {
      name: "Museum",
      icon: "/svg/museum.svg",
      soonLabel: "Segera",
    },
  ];

  const activeItems = items.filter((i) => Boolean(i.href));

  return (
    <div className="space-y-4">
      <div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-3">
          {activeItems.map((item, index) => (
            <Card
              key={index}
              className={[
                "group transition-all duration-500",
                item.href
                  ? "hover:shadow-2xl cursor-pointer"
                  : "opacity-60 cursor-not-allowed hover:shadow-none",
              ].join(" ")}
            >
              <CardContent className="relative flex flex-col items-center gap-3 py-4">
                {item.soonLabel ? (
                  <span className="absolute right-2 top-2 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-10 font-semibold text-black/60">
                    {item.soonLabel}
                  </span>
                ) : (
                  <span className="absolute right-2 top-2 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-10 font-semibold text-emerald-700">
                    Aktif
                  </span>
                )}

                <div
                  className={[
                    "w-full",
                    item.href ? "" : "pointer-events-none select-none",
                  ].join(" ")}
                >
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-khaffah-primary focus-visible:ring-offset-2"
                      aria-label={`Buka komponen ${item.name}`}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Image
                          src={item.icon}
                          className="
                            transition-all duration-700
                            group-hover:[&>svg>rect]:fill-khaffah-primary 
                            group-hover:[&>svg>path]:fill-white
                          "
                          width={50}
                          height={50}
                          alt={item.name}
                        />
                        <div className="text-center space-y-1">
                          <p className="text-10 md:text-12 lg:text-14 text-black font-semibold group-hover:text-khaffah-primary transition-all duration-300">
                            {item.name}
                          </p>
                          <p className="text-10 text-black/50">
                            Lihat &amp; pilih dari admin
                          </p>
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="block w-full rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
                      disabled
                      title="Fitur ini belum tersedia"
                      aria-label={`${item.name} belum tersedia`}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Image
                          src={item.icon}
                          className="grayscale"
                          width={50}
                          height={50}
                          alt={item.name}
                        />
                        <div className="text-center space-y-1">
                          <p className="text-10 md:text-12 lg:text-14 text-black font-semibold">
                            {item.name}
                          </p>
                          <p className="text-10 text-black/50">
                            Akan tersedia
                          </p>
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
export default CardKomponenMitra;
