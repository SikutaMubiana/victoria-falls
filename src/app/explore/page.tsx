import Link from "next/link";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { getCategories, getListings } from "@/lib/data";
import { ListingCard } from "@/components/marketplace/ListingCard";

interface ExplorePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    subcategory?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
  }>;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const sort =
    params.sort === "price_asc" ||
    params.sort === "price_desc" ||
    params.sort === "newest"
      ? params.sort
      : "featured";

  const minPrice = params.minPrice ? Number(params.minPrice) : undefined;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined;

  const [categories, { listings, usingDemoFallback }] = await Promise.all([
    getCategories(),
    getListings({
      query: params.q,
      category: params.category,
      subcategory: params.subcategory,
      minPrice,
      maxPrice,
      sort,
    }),
  ]);

  const activeCategory = categories.find((c) => c.slug === params.category);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-zambezi-700 mb-1.5">
          Victoria Falls & Livingstone Directory
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">
          Explore Tourism Services
        </h1>
        <p className="text-sm text-stone-600 mt-1.5">
          Filter by category, budget, and travel style to compare local experiences.
        </p>
      </div>

      {/* Filter Bar */}
      <form
        action="/explore"
        method="GET"
        className="bg-white rounded-2xl border border-mist-200 p-4 sm:p-5 shadow-xs mb-8 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            name="q"
            defaultValue={params.q || ""}
            placeholder="Search experiences, lodges, areas..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
        </div>

        <select
          name="category"
          defaultValue={params.category || ""}
          aria-label="Category"
          className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zambezi-700"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            name="minPrice"
            min={0}
            defaultValue={params.minPrice || ""}
            placeholder="Min $"
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
          <input
            type="number"
            name="maxPrice"
            min={0}
            defaultValue={params.maxPrice || ""}
            placeholder="Max $"
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-zambezi-700"
          />
        </div>

        <select
          name="sort"
          defaultValue={sort}
          aria-label="Sort results"
          className="px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-zambezi-700"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="newest">Newest Added</option>
        </select>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2.5 px-4 rounded-xl bg-zambezi-800 hover:bg-zambezi-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Apply
          </button>
          <Link
            href="/explore"
            title="Reset filters"
            className="p-2.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-mist-100 inline-flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </Link>
        </div>
      </form>

      {/* Subcategory Quick Chips when a category is selected */}
      {activeCategory?.subcategories && activeCategory.subcategories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <Link
            href={`/explore?category=${activeCategory.slug}`}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              !params.subcategory
                ? "bg-zambezi-800 text-white border-zambezi-800"
                : "bg-white text-stone-700 border-mist-200 hover:bg-mist-100"
            }`}
          >
            All {activeCategory.name}
          </Link>
          {activeCategory.subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/explore?category=${activeCategory.slug}&subcategory=${sub.slug}`}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                params.subcategory === sub.slug
                  ? "bg-zambezi-800 text-white border-zambezi-800"
                  : "bg-white text-stone-700 border-mist-200 hover:bg-mist-100"
              }`}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between mb-6 text-sm text-stone-600">
        <p>
          Showing <strong className="text-stone-900">{listings.length}</strong>{" "}
          {listings.length === 1 ? "service" : "services"}
          {usingDemoFallback ? " (Demo Catalog)" : ""}
        </p>
      </div>

      {listings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-12 text-center">
          <h2 className="text-xl font-bold text-stone-900 mb-2">
            No matching services found
          </h2>
          <p className="text-sm text-stone-600 mb-6">
            Try clearing your price range or searching a broader Victoria Falls category.
          </p>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold"
          >
            Reset All Filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
