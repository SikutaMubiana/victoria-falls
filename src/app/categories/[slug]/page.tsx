import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCategories, getListings } from "@/lib/data";
import { ListingCard } from "@/components/marketplace/ListingCard";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string }>;
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const { sub } = await searchParams;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    notFound();
  }

  const { listings } = await getListings({
    category: slug,
    subcategory: sub,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zambezi-800 hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        All Categories
      </Link>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-2 mb-8">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
              cat.slug === slug
                ? "bg-zambezi-800 text-white border-zambezi-800"
                : "bg-white text-stone-700 border-mist-200 hover:bg-mist-100"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-mist-200 p-6 sm:p-8 mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 mb-2">
          {category.name}
        </h1>
        <p className="text-stone-600 max-w-3xl mb-5">{category.description}</p>

        {category.subcategories && category.subcategories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/categories/${slug}`}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                !sub
                  ? "bg-sunset-600 text-white border-sunset-600"
                  : "bg-mist-50 text-stone-700 border-mist-200 hover:bg-mist-100"
              }`}
            >
              All
            </Link>
            {category.subcategories.map((s) => (
              <Link
                key={s.id}
                href={`/categories/${slug}?sub=${s.slug}`}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  sub === s.slug
                    ? "bg-sunset-600 text-white border-sunset-600"
                    : "bg-mist-50 text-stone-700 border-mist-200 hover:bg-mist-100"
                }`}
              >
                {s.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {listings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-mist-200 p-12 text-center">
          <h2 className="text-xl font-bold text-stone-900 mb-2">
            No listings in this subcategory yet
          </h2>
          <p className="text-sm text-stone-600 mb-6">
            Local Livingstone providers can register and publish services in this category through the Provider Portal.
          </p>
          <Link
            href="/signup?role=provider"
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-zambezi-800 text-white text-sm font-semibold"
          >
            List a Service Here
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
