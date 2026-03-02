export default function ListingCardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-pulse">
      {/* Slika */}
      <div className="aspect-[4/3] bg-gray-200" />

      {/* Sadržaj */}
      <div className="p-3 space-y-2">
        {/* Kategorija + Stanje */}
        <div className="flex gap-2">
          <div className="h-4 w-16 bg-gray-200 rounded-md" />
          <div className="h-4 w-14 bg-gray-200 rounded-md" />
        </div>

        {/* Naslov */}
        <div className="space-y-1.5">
          <div className="h-3.5 w-full bg-gray-200 rounded" />
          <div className="h-3.5 w-3/4 bg-gray-200 rounded" />
        </div>

        {/* Cena */}
        <div className="h-5 w-24 bg-gray-200 rounded" />

        {/* Grad + datum */}
        <div className="flex justify-between pt-0.5">
          <div className="h-3 w-20 bg-gray-200 rounded" />
          <div className="h-3 w-16 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  )
}
