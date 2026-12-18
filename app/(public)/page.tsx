import BrandsCarousel from "@/components/Home/brandsCarousel";
import ClientsCarousel from "@/components/Home/clientsUs";
import FeaturedProductsClient from "./featuredProductsClient";
import HeroBanner from "@/components/Home/herobanner";
import NewsCarousel from "@/components/Home/newsCarousel";
import ServicesSection from "@/components/Home/servicesSection";
import CustomerService from "@/components/Home/customerService";
import IsoSection from "@/components/Home/isoSection";

const BRANDS = [
  {
    id: 1,
    image: "/images/brands/contec.webp",
    name: "CONTEC",
  },
  {
    id: 2,
    image: "/images/brands/edan.webp",
    name: "EDAN",
  },
  {
    id: 3,
    image: "/images/brands/fujifilm.webp",
    name: "FujiFilm",
  },
  {
    id: 4,
    image: "/images/brands/hannaInstruments.webp",
    name: "Hanna Intruments",
  },
  {
    id: 5,
    image: "/images/brands/lovibond.webp",
    name: "Brand 5",
  },
  {
    id: 6,
    image: "/images/brands/mindray.webp",
    name: "Mindray",
  },
  {
    id: 7,
    image: "/images/brands/nipro.webp",
    name: "Brand 7",
  },
  {
    id: 8,
    image: "/images/brands/ohaus.webp",
    name: "Brand 8",
  },
  {
    id: 9,
    image: "/images/brands/Philips.webp",
    name: "Philips",
  },
  {
    id: 10,
    image: "/images/brands/Dlap.webp",
    name: "Dlap",
  },
];

const news = [
  {
    id: 1,
    image: "/images/news/novedad1.webp",
  },
  {
    id: 2,
    image: "/images/news/novedad2.webp",
  },
  {
    id: 3,
    image: "/images/news/novedad3.webp",
  },
];

const CLIENTS = [
  {
    id: 1,
    image: "/images/clients/essalud1.webp",
    name: "Essalud",
  },
  {
    id: 2,
    image: "/images/clients/gorehco.webp",
    name: "Gobierno Regional Huánuco",
  },
  {
    id: 3,
    image: "/images/clients/molina.webp",
    name: "Universidad Nacional Agraria La Molina",
  },
  {
    id: 4,
    image: "/images/clients/redsaluddosdemayo.webp",
    name: "Red de salud Dos de Mayo",
  },
  {
    id: 5,
    image: "/images/clients/redsaludpachitea.webp",
    name: "Red de Salud Pachitea",
  },
  {
    id: 6,
    image: "/images/clients/unheval.webp",
    name: "UNHEVAL",
  },
  {
    id: 7,
    image: "/images/clients/uni.webp",
    name: "Universidad",
  },
];

export default function Home() {
  return (
    <>
      <HeroBanner />
      <IsoSection />

      <ServicesSection />
      <div className="flex justify-center py-6">
        <div className="h-px w-50 md:w-90 lg:w-150 bg-[var(--border)]" />
      </div>

      <FeaturedProductsClient />
      <CustomerService />
      <BrandsCarousel title="Nuestros Socios Tecnológicos" brands={BRANDS} />

      <NewsCarousel title="Novedades" items={news} />

      <ClientsCarousel title="Nuestros Clientes" brands={CLIENTS} />
    </>
  );
}
