import Link from 'next/link'
import { FileText, Users, TrendingUp, Wallet, AlertCircle, BadgeCheck } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type ReportRow = {
  id: number
  reason: string
  reporter_email: string
  status: string
  created_at: string
  listings: { title: string; slug: string } | null
}

// ─── Konstante ─────────────────────────────────────────────────────────────────

const reasonLabels: Record<string, string> = {
  incorrect_info: 'Netačni podaci',
  already_sold: 'Oglas je već prodat',
  fraud: 'Sumnja na prevaru',
  duplicate: 'Više stvari na jednom oglasu',
  other: 'Ostalo',
}

const statusLabels: Record<string, string> = {
  pending: 'Na čekanju',
  reviewed: 'Pregledano',
  resolved: 'Rešeno',
  dismissed: 'Odbačeno',
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  reviewed: 'bg-blue-100 text-blue-700',
  resolved: 'bg-green-100 text-green-700',
  dismissed: 'bg-gray-100 text-gray-500',
}

// ─── StatCard ──────────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  icon: Icon,
  iconBg,
}: {
  title: string
  value: string | number
  icon: React.ElementType
  iconBg: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500 mb-0.5">{title}</p>
        <p className="text-2xl font-bold text-dark">{value}</p>
      </div>
    </div>
  )
}

// ─── Dashboard page ────────────────────────────────────────────────────────────

export default async function AdminDashboardPage() {
  const supabase = createAdminClient()

  // 1. Ukupno oglasa
  const { count: totalListings } = await supabase
    .from('listings')
    .select('*', { count: 'exact', head: true })

  // 2. Novih oglasa danas
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const { count: newToday } = await supabase
    .from('listings')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', todayStart.toISOString())

  // 3. Ukupno korisnika
  const { count: totalUsers } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  // 4. Prihod ovog meseca (suma depozita)
  const firstOfMonth = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1)

  const { data: deposits } = await supabase
    .from('wallet_transactions')
    .select('amount')
    .eq('type', 'deposit')
    .gte('created_at', firstOfMonth.toISOString())

  const revenue = deposits?.reduce((sum, t) => sum + (t.amount ?? 0), 0) ?? 0

  // 5. Neverifikovane firme
  const { count: unverifiedCompanies } = await supabase
    .from('company_profiles')
    .select('*', { count: 'exact', head: true })
    .or('is_verified.is.null,is_verified.eq.false')

  // 6. Poslednjih 5 prijava
  const { data: rawReports } = await supabase
    .from('reports')
    .select(`
      id,
      reason,
      reporter_email,
      status,
      created_at,
      listings!listing_id(title, slug)
    `)
    .order('created_at', { ascending: false })
    .limit(5)

  const reports = (rawReports ?? []) as unknown as ReportRow[]

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-6">Dashboard</h1>

      {/* ── Statistike kartice ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
        <StatCard
          title="Ukupno oglasa"
          value={totalListings ?? 0}
          icon={FileText}
          iconBg="bg-primary"
        />
        <StatCard
          title="Novih oglasa danas"
          value={newToday ?? 0}
          icon={TrendingUp}
          iconBg="bg-blue-500"
        />
        <StatCard
          title="Ukupno korisnika"
          value={totalUsers ?? 0}
          icon={Users}
          iconBg="bg-violet-500"
        />
        <StatCard
          title="Prihod ovog meseca"
          value={`${revenue.toLocaleString('sr-RS')} RSD`}
          icon={Wallet}
          iconBg="bg-emerald-500"
        />
        <Link href="/admin/korisnici?filter=unverified_companies">
          <StatCard
            title="Neverifikovane firme"
            value={unverifiedCompanies ?? 0}
            icon={BadgeCheck}
            iconBg="bg-amber-500"
          />
        </Link>
      </div>

      {/* ── Poslednje prijave ──────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-dark flex items-center gap-2">
            <AlertCircle size={17} className="text-primary" />
            Poslednje prijave oglasa
          </h2>
          <Link
            href="/admin/prijave"
            className="text-sm text-primary hover:text-primary-dark font-medium transition-colors"
          >
            Sve prijave →
          </Link>
        </div>

        {reports.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-400">Nema prijava.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-6 py-3 font-semibold">Oglas</th>
                  <th className="px-6 py-3 font-semibold">Email prijaljivača</th>
                  <th className="px-6 py-3 font-semibold">Razlog</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Datum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-gray-50 transition-colors">
                    {/* Oglas */}
                    <td className="px-6 py-4 max-w-[200px]">
                      {report.listings ? (
                        <Link
                          href={`/oglas/${report.listings.slug}`}
                          target="_blank"
                          className="text-primary hover:text-primary-dark font-medium line-clamp-1"
                        >
                          {report.listings.title}
                        </Link>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>

                    {/* Email */}
                    <td className="px-6 py-4 text-gray-600 max-w-[200px] truncate">
                      {report.reporter_email}
                    </td>

                    {/* Razlog */}
                    <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                      {reasonLabels[report.reason] ?? report.reason}
                    </td>

                    {/* Status badge */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          statusColors[report.status] ?? 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {statusLabels[report.status] ?? report.status}
                      </span>
                    </td>

                    {/* Datum */}
                    <td className="px-6 py-4 text-gray-400 whitespace-nowrap">
                      {new Date(report.created_at).toLocaleDateString('sr-RS', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
