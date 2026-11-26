import Link from "next/link";
import { Compass, Mail, Phone, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-zambezi-950 text-stone-300 border-t border-zambezi-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-9 h-9 rounded-xl bg-zambezi-700 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
            <div>
              <p className="font-serif font-bold text-lg leading-tight">Victoria Falls</p>
              <p className="text-[11px] uppercase tracking-widest text-zambezi-100/70">
                Livingstone, Zambia
              </p>
            </div>
          </div>
          <p className="text-sm text-stone-400 leading-relaxed">
            Connecting international visitors with local lodges, safari operators,
            adventure companies, transport providers, restaurants, and independent
            guides around Mosi-oa-Tunya.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            Discover
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link href="/explore" className="hover:text-white transition-colors">
                All Services
              </Link>
            </li>
            <li>
              <Link href="/categories/accommodation" className="hover:text-white transition-colors">
                Accommodation
              </Link>
            </li>
            <li>
              <Link href="/categories/tours" className="hover:text-white transition-colors">
                Victoria Falls & Zambezi Tours
              </Link>
            </li>
            <li>
              <Link href="/categories/adventure" className="hover:text-white transition-colors">
                Adventure & Adrenaline
              </Link>
            </li>
            <li>
              <Link href="/categories/transport" className="hover:text-white transition-colors">
                Airport Transfers & Transport
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            For Local Businesses
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link href="/signup?role=provider" className="hover:text-white transition-colors">
                Register as a Provider
              </Link>
            </li>
            <li>
              <Link href="/provider" className="hover:text-white transition-colors">
                Provider Portal
              </Link>
            </li>
            <li>
              <Link href="/dashboard/itineraries" className="hover:text-white transition-colors">
                Trip Itinerary Planner
              </Link>
            </li>
            <li>
              <Link href="/dashboard/bookings" className="hover:text-white transition-colors">
                Manage Bookings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            Visitor Support
          </h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-sunset-500 mt-0.5 shrink-0" />
              <span>Livingstone, Southern Province, Zambia</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-sunset-500 shrink-0" />
              <a
                href="mailto:support@victoriafalls.com"
                className="hover:text-white transition-colors"
              >
                support@victoriafalls.com
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-sunset-500 shrink-0" />
              <span>+260 97 123 4567</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zambezi-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-400">
          <p>© {new Date().getFullYear()} Victoria Falls Marketplace · sikutamubiana™</p>
          <p>Built for Livingstone & Mosi-oa-Tunya Tourism</p>
        </div>
      </div>
    </footer>
  );
}
