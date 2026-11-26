import Link from "next/link";
import Image from "next/image";
import {
  Search,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Sparkles,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { getCategories, getListings } from "@/lib/data";
import { ListingCard } from "@/components/marketplace/ListingCard";

export default async function HomePage() {
  const [categories, { listings, usingDemoFallback }] = await Promise.all([
    getCategories(),
    getListings({ sort: "featured" }),
  ]);

  const featuredListings = listings.slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-zambezi-950 text-white">
        <div className="absolute inset-0">
          <Image
            src="/images/hero-victoria-falls.jpg"
            alt="Victoria Falls Mosi-oa-Tunya at golden hour sunset"
            fill
            priority
            className="object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-zambezi-950/70 via-zambezi-950/45 to-zambezi-950/90" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-medium text-amber-200 mb-6">
              <MapPin className="w-3.5 h-3.5" />
              Victoria Falls (Mosi-oa-Tunya) · Livingstone, Zambia
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] mb-5">
              Discover & Book Trusted Victoria Falls Experiences
            </h1>
            <p className="text-base sm:text-lg text-stone-200 leading-relaxed max-w-2xl mb-9">
              Connect directly with Livingstone lodges, guided rainforest walks,
              Zambezi river cruises, Batoka Gorge adventures, airport transfers,
              riverside dining, and independent local guides.
            </p>

            {/* Search Bar */}
            <form
              action="/explore"
              method="GET"
              className="bg-white rounded-2xl p-2 shadow-xl flex flex-col sm:flex-row gap-2 max-w-3xl text-stone-900"
            >
              <div className="flex-1 flex items-center px-3 gap-2.5">
                <Search className="w-5 h-5 text-stone-400 shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search Devil's Pool, sunset cruise, lodge, rafting..."
                  className="w-full py-2.5 text-sm bg-transparent focus:outline-none placeholder:text-stone-400"
                />
              </div>
              <select
                name="category"
                aria-label="Service category"
                className="sm:w-52 px-3 py-2.5 rounded-xl bg-mist-50 border border-mist-200 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-zambezi-700"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
              >
                Explore
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Trust indicators */}
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-stone-200">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sunset-500" />
                Verified Local Operators
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sunset-500" />
                Transparent Upfront Pricing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sunset-500" />
                7 Tourism Verticals in Livingstone
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zambezi-700 mb-2">
              Service Categories
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">
              Everything for Your Livingstone Trip
            </h2>
          </div>
          <Link
            href="/explore"
            className="text-sm font-semibold text-zambezi-800 hover:text-zambezi-700 inline-flex items-center gap-1.5"
          >
            View all services
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group relative rounded-2xl overflow-hidden border border-mist-200 bg-white shadow-xs hover:shadow-md transition-all"
            >
              <div className="relative h-44 w-full overflow-hidden">
                <Image
                  src={cat.image_url || "/images/hero-victoria-falls.jpg"}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zambezi-950/85 via-zambezi-950/25 to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 text-white">
                  <h3 className="font-serif text-lg font-bold leading-snug">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-stone-200 mt-0.5">
                    {cat.subcategories?.length ?? 0} subcategories
                  </p>
                </div>
              </div>
              <div className="p-4">
                <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Listings */}
      <section className="bg-white border-y border-mist-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sunset-600 mb-2">
                {usingDemoFallback ? "Demonstration Marketplace Catalog" : "Featured Experiences"}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-900">
                Explore Victoria Falls & Zambezi Highlights
              </h2>
              {usingDemoFallback && (
                <p className="text-sm text-stone-600 mt-2">
                  The services below are clearly labelled <strong>Demo Listings</strong> showcasing our multi-vendor marketplace until local businesses publish live offerings.
                </p>
              )}
            </div>
            <Link
              href="/explore"
              className="text-sm font-semibold text-zambezi-800 hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              Browse & filter all
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* Destination Story & How Booking Works (Preserved & Upgraded from original Index.html) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-zambezi-700">
              About Mosi-oa-Tunya
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 leading-tight">
              The Smoke That Thunders — Planned Effortlessly
            </h2>
            <p className="text-stone-600 leading-relaxed">
              Victoria Falls, one of the world&apos;s largest and most breathtaking
              waterfalls, straddles the border of Zambia and Zimbabwe. From
              Livingstone—Zambia&apos;s adventure capital—travellers have direct
              access to Mosi-oa-Tunya National Park, Devil&apos;s Pool, Batoka Gorge
              rafting, Upper Zambezi sunset cruises, Chobe wildlife excursions,
              riverside lodges, and vibrant Toka-Leya cultural heritage.
            </p>

            <ol className="space-y-3 pt-2">
              {[
                "Browse verified local accommodation, tours, adventures, transport, and dining by category or travel dates.",
                "Compare transparent pricing, seasonal offers, inclusions, and provider verification badges.",
                "Submit a booking request or build a multi-day Victoria Falls itinerary from your personal dashboard.",
                "Communicate directly with your Livingstone provider and leave a verified review after your experience.",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-stone-700">
                  <span className="w-6 h-6 rounded-full bg-zambezi-100 text-zambezi-900 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Local Business CTA Card */}
          <div className="bg-zambezi-950 text-white rounded-3xl p-8 sm:p-10 shadow-lg relative overflow-hidden">
            <div className="relative z-10 space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sunset-600/20 text-sunset-500 text-xs font-semibold">
                <Briefcase className="w-3.5 h-3.5" />
                For Livingstone Tourism Businesses & Guides
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold leading-snug">
                Reach International Travellers Directly
              </h3>
              <p className="text-sm text-stone-300 leading-relaxed">
                Are you a lodge, tour operator, adventure outfitter, airport
                transfer service, restaurant, or licensed tour guide in
                Livingstone? Register your business, verify your credentials,
                manage seasonal pricing & availability calendars, and track
                revenue in one dedicated portal.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/signup?role=provider"
                  className="px-5 py-3 rounded-xl bg-sunset-600 hover:bg-sunset-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  Register Your Business
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/provider"
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
                >
                  Open Provider Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
