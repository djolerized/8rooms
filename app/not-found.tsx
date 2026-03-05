import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center px-4" style={{ paddingTop: 120, paddingBottom: 120 }}>
      <p className="text-[120px] font-bold leading-none" style={{ color: '#E86517' }}>
        404
      </p>
      <h1 className="text-2xl font-bold text-dark mt-4">
        Stranica nije pronađena
      </h1>
      <p className="text-gray-500 mt-2 max-w-md">
        Oglas koji tražiš možda je obrisan ili URL nije ispravan.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 mt-8">
        <Link
          href="/"
          className="px-6 py-3 rounded-lg text-white font-medium bg-primary hover:bg-primary-dark transition-colors"
        >
          Nazad na početnu
        </Link>
        <Link
          href="/motocikli"
          className="px-6 py-3 rounded-lg font-medium border-2 border-primary text-primary hover:bg-primary hover:text-white transition-colors"
        >
          Pretraži oglase
        </Link>
      </div>
    </div>
  );
}
