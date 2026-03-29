"use client";

import { Suspense, useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useUmrah } from "@/query/umrah";
import { productNameToSlug } from "@/lib/slug";
import { packagesFromUmrahListQuery } from "@/lib/umrah-packages-from-response";
import ProductDescription from "@/components/pages/product/description";
import ProductGalery from "@/components/pages/product/galery";
import ProductHeadline from "@/components/pages/product/headline";
import ProductDetail from "@/components/pages/product/detail";
import HomeProduct from "@/components/pages/home/product";
import ProductReview from "@/components/pages/product/review";

const loadingPlaceholder = (
  <div className="h-screen flex items-center justify-center">
    <p className="text-gray-500">Memuat detail paket...</p>
  </div>
);

type ResolvedState = "loading" | "not_found" | string;

function SlugProductContent() {
  const params = useParams();
  const slug = params.slug as string;
  const [resolved, setResolved] = useState<ResolvedState>("loading");
  const { data: umrahData, isLoading } = useUmrah();

  const packages = useMemo(
    () => packagesFromUmrahListQuery(umrahData),
    [umrahData]
  );

  const matchedPackage = useMemo(
    () => packages.find((pkg) => productNameToSlug(pkg.nama_paket) === slug),
    [slug, packages]
  );
  const paketUmrahId = matchedPackage?.id != null ? String(matchedPackage.id) : undefined;

  useEffect(() => {
    if (isLoading) {
      setResolved("loading");
      return;
    }
    if (slug && !matchedPackage) {
      setResolved("not_found");
      return;
    }
    if (paketUmrahId) {
      setResolved(paketUmrahId);
    } else {
      setResolved("loading");
    }
  }, [isLoading, slug, matchedPackage, paketUmrahId]);

  if (resolved === "loading") {
    return loadingPlaceholder;
  }

  if (resolved === "not_found") {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center px-4 py-12">
        <div className="text-center space-y-4 max-w-md">
          <p className="text-xl font-semibold text-gray-800">Paket tidak ditemukan</p>
          <p className="text-gray-600">
            Slug &quot;{slug}&quot; tidak sesuai dengan paket umrah yang tersedia. Periksa URL atau pilih dari daftar
            program.
          </p>
          <Link
            href="/program-umrah"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl font-medium bg-khaffah-primary text-white hover:opacity-90"
          >
            Lihat program umrah
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="h-14" />
      <div className="space-y-6">
        <ProductGalery paketUmrahId={resolved} />
        <ProductHeadline paketUmrahId={resolved} slug={slug} />
        <ProductDescription paketUmrahId={resolved} />
        <ProductDetail paketUmrahId={resolved} />
        <ProductReview paketUmrahId={resolved} />
        <div className="h-8" />
        <div className="bg-white py-8">
          <HomeProduct
            header={{
              link: "/",
              description:
                "Beberapa pilihan paket serupa. Temukan durasi, fasilitas, dan harga terbaik sesuai kebutuhan perjalanan ibadah Anda.",
              title: "Paket Serupa",
            }}
          />
        </div>
      </div>
    </>
  );
}

const SlugProduct = () => {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center">Loading...</div>}>
      <SlugProductContent />
    </Suspense>
  );
};

export default SlugProduct;
