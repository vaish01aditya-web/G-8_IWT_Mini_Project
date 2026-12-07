import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  Sofa,
  UtensilsCrossed,
  Coffee,
  CakeSlice,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  MENU_ITEMS,
  MENU_SECTIONS,
  CUISINES,
  DIETARY_FILTERS,
} from '../data/menuData';
import ItemCard from './ItemCard';
import DietaryBadge from './DietaryBadge';
import { useOrders } from '../context/OrderContext';

const SECTION_ICONS = {
  dishes: UtensilsCrossed,
  drinks: Coffee,
  subsidiaries: CakeSlice,
};

export default function Menu() {
  const { tableNumber } = useOrders();
  const [activeSection, setActiveSection] = useState('all');
  const [dietaryFilter, setDietaryFilter] = useState('All');
  const [cuisineFilter, setCuisineFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      if (activeSection !== 'all' && item.section !== activeSection) {
        return false;
      }
      if (dietaryFilter !== 'All' && item.dietary !== dietaryFilter) {
        return false;
      }
      if (cuisineFilter !== 'All' && item.cuisine !== cuisineFilter) {
        return false;
      }
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchIng = item.ingredients.some((ing) =>
          ing.toLowerCase().includes(q)
        );
        const matchCuisine = item.cuisine.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchIng && !matchCuisine) {
          return false;
        }
      }
      return true;
    });
  }, [activeSection, dietaryFilter, cuisineFilter, searchQuery]);

  const sectionsToDisplay = useMemo(() => {
    return MENU_SECTIONS.filter(
      (sec) => activeSection === 'all' || sec.id === activeSection
    )
      .map((sec) => ({
        ...sec,
        items: filteredItems.filter((item) => item.section === sec.id),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [activeSection, filteredItems]);

  const hasActiveFilters =
    dietaryFilter !== 'All' ||
    cuisineFilter !== 'All' ||
    searchQuery.trim() !== '' ||
    activeSection !== 'all';

  const resetFilters = () => {
    setActiveSection('all');
    setDietaryFilter('All');
    setCuisineFilter('All');
    setSearchQuery('');
  };

  return (
    <main className="pb-24 sm:pb-12">
      {/* Cozy Central Perk Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2B1D14] via-[#3B2314] to-[#1A4331] text-[#FAF5EE] border-b border-[#C8963E]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-10 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D96B27]/20 border border-[#D96B27]/50 text-[#FFBE0B] text-xs font-semibold mb-3">
                <Sofa className="w-3.5 h-3.5 text-[#D96B27]" />
                <span>
                  {tableNumber
                    ? `Reserved for Table #${tableNumber} • Scan-to-Table Active`
                    : 'Welcome to the Orange Couch • Greenwich Village Vibes'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Fresh Brews, Warm Plates &amp;{' '}
                <span className="text-[#FFBE0B]">Good Friends</span>
              </h1>
              <p className="text-sm sm:text-base text-[#F3E8D8]/85 mt-2 leading-relaxed">
                Pick your favourite dishes, coffees, and sides in Quarter, Half,
                Full, or 250ml / 400ml sizes. Confirm your table number at
                checkout and our kitchen gets cooking immediately!
              </p>
            </div>

            <div className="bg-[#FAF5EE]/10 backdrop-blur-sm border border-[#FAF5EE]/15 rounded-2xl p-4 sm:min-w-[260px]">
              <div className="flex items-center gap-2 text-[#FFBE0B] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>House Note from Gunther</span>
              </div>
              <p className="text-xs sm:text-sm text-[#FAF5EE]/90 mt-1.5 italic">
                &ldquo;No need to wave us down—your order syncs live to our
                kitchen &amp; reception screen with your personal Token
                Number.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Filter & Section Navigation Bar */}
      <section className="sticky top-[98px] sm:top-[106px] z-30 bg-[#FAF5EE]/95 backdrop-blur-md border-b border-[#E6D7C3] shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 space-y-2.5">
          {/* Row 1: Category Tabs + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            {/* Section Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setActiveSection('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                  activeSection === 'all'
                    ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                    : 'bg-[#F3E8D8] text-[#3B2314] hover:bg-[#E7D6BE]'
                }`}
              >
                All Menu ({MENU_ITEMS.length})
              </button>
              {MENU_SECTIONS.map((sec) => {
                const Icon = SECTION_ICONS[sec.id];
                const count = MENU_ITEMS.filter(
                  (i) => i.section === sec.id
                ).length;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                      activeSection === sec.id
                        ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                        : 'bg-[#F3E8D8] text-[#3B2314] hover:bg-[#E7D6BE]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{sec.label}</span>
                    <span className="opacity-75 text-[11px]">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Search Bar */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#8B6F5C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, coffee, or ingredient..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-white border border-[#DECBB3] text-xs sm:text-sm text-[#2B1D14] placeholder:text-[#9A806E] focus:outline-none focus:ring-2 focus:ring-[#D96B27]/50 focus:border-[#D96B27]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8B6F5C] hover:text-[#2B1D14] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Dietary Filter + Cuisine Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Dietary Pills */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C6250] mr-1">
                Diet:
              </span>
              {DIETARY_FILTERS.map((diet) => {
                const active = dietaryFilter === diet;
                return (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => setDietaryFilter(diet)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-[#2B1D14] text-[#FAF5EE] border-[#2B1D14]'
                        : 'bg-white text-[#3B2314] border-[#DECBB3] hover:border-[#9E3B33]'
                    }`}
                  >
                    {diet !== 'All' && <DietaryBadge dietary={diet} size="sm" />}
                    <span>{diet}</span>
                  </button>
                );
              })}
            </div>

            {/* Cuisine Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C6250] mr-1 shrink-0">
                Cuisine:
              </span>
              {CUISINES.map((cuisine) => {
                const active = cuisineFilter === cuisine;
                return (
                  <button
                    key={cuisine}
                    type="button"
                    onClick={() => setCuisineFilter(cuisine)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                      active
                        ? 'bg-[#D96B27] text-white border-[#D96B27]'
                        : 'bg-white text-[#3B2314] border-[#DECBB3] hover:border-[#D96B27]'
                    }`}
                  >
                    {cuisine}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#9E3B33] hover:bg-[#9E3B33]/10 transition cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Menu Grid Grouped by Section */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 space-y-10">
        {sectionsToDisplay.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6D7C3] p-10 text-center max-w-lg mx-auto my-8">
            <Coffee className="w-12 h-12 text-[#D96B27] mx-auto mb-3 opacity-80" />
            <h3 className="font-display text-xl font-bold text-[#2B1D14]">
              No matching menu items found
            </h3>
            <p className="text-sm text-[#6E5340] mt-1.5">
              Try clearing a dietary or cuisine filter, or search for something
              else like &ldquo;paneer&rdquo;, &ldquo;coffee&rdquo;, or
              &ldquo;trifle&rdquo;.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-[#1A4331] text-white text-sm font-bold hover:bg-[#112D20] transition cursor-pointer"
            >
              Show Full Central Perk Menu
            </button>
          </div>
        ) : (
          sectionsToDisplay.map((sec) => {
            const Icon = SECTION_ICONS[sec.id];
            return (
              <div key={sec.id} className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[#E6D7C3] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#1A4331] text-[#FAF5EE] flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#FFBE0B]" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#2B1D14]">
                        {sec.label}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#6E5340]">
                        {sec.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F3E8D8] text-[#3B2314]">
                    {sec.items.length} item{sec.items.length !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {sec.items.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
