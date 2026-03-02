'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  Check,
  AlertTriangle,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  QrCode,
  Receipt,
  ExternalLink,
  Star,
  Zap,
  CalendarClock,
} from 'lucide-react'
import clsx from 'clsx'
import type { AdminPayment, AdminActivePromotion } from './page'
import { adminApprovePayment, adminRejectPayment } from './actions'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatAmount(amount: number) {
  return amount.toLocaleString('sr-RS', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function daysUntil(iso: string | null) {
  if (!iso) return null
  const diff = new Date(iso).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// ─── Status badge — plaćanja ──────────────────────────────────────────────────

function PaymentStatusBadge({ status }: { status: string }) {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-yellow-50 text-yellow-700">
        <Clock size={11} />
        Na čekanju
      </span>
    )
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-700">
        <XCircle size={11} />
        Neuspešno
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700">
      <CheckCircle2 size={11} />
      Završeno
    </span>
  )
}

// ─── Metoda plaćanja badge ────────────────────────────────────────────────────

function MethodBadge({ method }: { method: string | null }) {
  if (method === 'ips_qr') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
        <QrCode size={12} className="text-blue-500" />
        IPS QR
      </span>
    )
  }
  if (method === 'uplatnica') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
        <Receipt size={12} className="text-purple-500" />
        Uplatnica
      </span>
    )
  }
  if (method === 'kartica') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
        <CreditCard size={12} className="text-green-600" />
        Kartica
      </span>
    )
  }
  return <span className="text-xs text-gray-400">—</span>
}

// ─── Promocija tip badge ──────────────────────────────────────────────────────

function PromoTypeBadge({ type, name }: { type: string; name: string }) {
  if (type === 'featured') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary">
        <Star size={11} />
        {name}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
      <Zap size={11} />
      {name}
    </span>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-dark">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

// ─── Modal: Odobri plaćanje ───────────────────────────────────────────────────

function ApproveModal({
  payment,
  onClose,
  onConfirm,
}: {
  payment: AdminPayment
  onClose: () => void
  onConfirm: (id: number) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(payment.id)
    setLoading(false)
  }

  return (
    <Modal title="Odobri plaćanje" onClose={onClose}>
      <div className="flex items-start gap-3 mb-6">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 size={18} className="text-green-600" />
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            Odobriti uplatu od{' '}
            <span className="font-bold text-dark">{formatAmount(payment.amount)} RSD</span>?
          </p>
          <p className="text-xs text-gray-500">
            Korisnik: <span className="font-medium">{payment.user_name}</span>
          </p>
          {payment.reference && (
            <p className="text-xs text-gray-500 mt-0.5">
              Referenca: <span className="font-mono">{payment.reference}</span>
            </p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            Iznos će biti dodat na wallet korisnika.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-60 transition-colors"
        >
          {loading ? 'Odobravanje...' : 'Odobri uplatu'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal: Odbij plaćanje ────────────────────────────────────────────────────

function RejectModal({
  payment,
  onClose,
  onConfirm,
}: {
  payment: AdminPayment
  onClose: () => void
  onConfirm: (id: number) => Promise<void>
}) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    await onConfirm(payment.id)
    setLoading(false)
  }

  return (
    <Modal title="Odbij plaćanje" onClose={onClose}>
      <div className="flex items-start gap-3 mb-6">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
          <XCircle size={18} className="text-red-600" />
        </div>
        <div>
          <p className="text-sm text-gray-700 mb-1">
            Odbiti uplatu od{' '}
            <span className="font-bold text-dark">{formatAmount(payment.amount)} RSD</span>?
          </p>
          <p className="text-xs text-gray-500">
            Korisnik: <span className="font-medium">{payment.user_name}</span>
          </p>
          {payment.reference && (
            <p className="text-xs text-gray-500 mt-0.5">
              Referenca: <span className="font-mono">{payment.reference}</span>
            </p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            Uplata će biti označena kao neuspešna. Korisnik neće dobiti kredit.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Otkaži
        </button>
        <button
          onClick={handleConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
        >
          {loading ? 'Odbijanje...' : 'Odbij uplatu'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div
      className={clsx(
        'fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-in slide-in-from-bottom-2',
        type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
      )}
    >
      {type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
      {message}
    </div>
  )
}

// ─── Tab plaćanja filter ──────────────────────────────────────────────────────

const STATUS_TABS = [
  { key: 'svi', label: 'Svi' },
  { key: 'na-cekanju', label: 'Na čekanju' },
  { key: 'zavrseni', label: 'Završeni' },
  { key: 'neuspesni', label: 'Neuspešni' },
] as const

// ─── Tabela plaćanja ──────────────────────────────────────────────────────────

function PlacanjaTab({
  payments,
  total,
  page,
  pageSize,
  statusFilter,
  onApprove,
  onReject,
  buildUrl,
}: {
  payments: AdminPayment[]
  total: number
  page: number
  pageSize: number
  statusFilter: string
  onApprove: (p: AdminPayment) => void
  onReject: (p: AdminPayment) => void
  buildUrl: (updates: Record<string, string | null>) => string
}) {
  const totalPages = Math.ceil(total / pageSize)

  return (
    <>
      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
        {STATUS_TABS.map((t) => (
          <Link
            key={t.key}
            href={buildUrl({ status: t.key === 'svi' ? null : t.key, page: null })}
            className={clsx(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap',
              statusFilter === t.key || (t.key === 'svi' && statusFilter === 'svi')
                ? 'bg-white text-dark shadow-sm'
                : 'text-gray-500 hover:text-dark'
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Ukupno */}
      <p className="text-sm text-gray-500 mb-3">
        Ukupno:{' '}
        <strong className="text-dark">{total.toLocaleString('sr-RS')}</strong> plaćanja
      </p>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {payments.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            Nema plaćanja za prikazivanje.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Oglas / Korisnik</th>
                  <th className="px-4 py-3 font-semibold text-right">Iznos (RSD)</th>
                  <th className="px-4 py-3 font-semibold">Metoda</th>
                  <th className="px-4 py-3 font-semibold">Referenca</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Datum</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Oglas + korisnik */}
                    <td className="px-4 py-3">
                      {p.listing_title && p.listing_slug ? (
                        <Link
                          href={`/oglas/${p.listing_slug}`}
                          target="_blank"
                          className="flex items-center gap-1 font-medium text-dark hover:text-primary transition-colors max-w-[200px] truncate"
                          title={p.listing_title}
                        >
                          <span className="truncate">{p.listing_title}</span>
                          <ExternalLink size={11} className="flex-shrink-0 text-gray-400" />
                        </Link>
                      ) : (
                        <span className="text-gray-400 text-xs">— bez oglasa —</span>
                      )}
                      <p className="text-xs text-gray-400 mt-0.5">{p.user_name}</p>
                    </td>

                    {/* Iznos */}
                    <td className="px-4 py-3 text-right font-semibold text-dark whitespace-nowrap">
                      {formatAmount(p.amount)}
                    </td>

                    {/* Metoda */}
                    <td className="px-4 py-3">
                      <MethodBadge method={p.payment_method} />
                    </td>

                    {/* Referenca */}
                    <td className="px-4 py-3">
                      {p.reference ? (
                        <span className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                          {p.reference}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={p.status} />
                    </td>

                    {/* Datum */}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                      {formatDateTime(p.created_at)}
                    </td>

                    {/* Akcije */}
                    <td className="px-4 py-3">
                      {p.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onApprove(p)}
                            title="Odobri uplatu"
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
                          >
                            <Check size={12} />
                            Odobri
                          </button>
                          <button
                            onClick={() => onReject(p)}
                            title="Odbij uplatu"
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            <X size={12} />
                            Odbij
                          </button>
                        </div>
                      ) : (
                        <span className="block text-right text-xs text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginacija */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Stranica <strong>{page}</strong> od <strong>{totalPages}</strong>
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ page: String(page - 1) })}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                ← Prethodna
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ page: String(page + 1) })}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Sledeća →
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  )
}

// ─── Tabela aktivnih promocija ────────────────────────────────────────────────

function AktivnePromocijeTab({ promotions }: { promotions: AdminActivePromotion[] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {promotions.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-16">
          Nema aktivnih promocija.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                <th className="px-4 py-3 font-semibold">Oglas</th>
                <th className="px-4 py-3 font-semibold">Korisnik</th>
                <th className="px-4 py-3 font-semibold">Tip promocije</th>
                <th className="px-4 py-3 font-semibold">Počelo</th>
                <th className="px-4 py-3 font-semibold">Važi do</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {promotions.map((promo) => {
                const days = daysUntil(promo.expires_at)
                return (
                  <tr key={promo.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Oglas */}
                    <td className="px-4 py-3">
                      <Link
                        href={`/oglas/${promo.listing_slug}`}
                        target="_blank"
                        className="flex items-center gap-1 font-medium text-dark hover:text-primary transition-colors max-w-[220px]"
                        title={promo.listing_title}
                      >
                        <span className="truncate">{promo.listing_title}</span>
                        <ExternalLink size={11} className="flex-shrink-0 text-gray-400" />
                      </Link>
                    </td>

                    {/* Korisnik */}
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {promo.user_name}
                    </td>

                    {/* Tip promocije */}
                    <td className="px-4 py-3">
                      <PromoTypeBadge type={promo.package_type} name={promo.package_name} />
                    </td>

                    {/* Počelo */}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                      {formatDate(promo.started_at)}
                    </td>

                    {/* Važi do */}
                    <td className="px-4 py-3">
                      {promo.expires_at ? (
                        <div>
                          <span className="text-xs text-gray-700 font-medium whitespace-nowrap">
                            {formatDate(promo.expires_at)}
                          </span>
                          {days !== null && (
                            <p
                              className={clsx(
                                'text-[11px] mt-0.5',
                                days <= 3 ? 'text-red-500' : days <= 7 ? 'text-yellow-600' : 'text-gray-400'
                              )}
                            >
                              <CalendarClock size={10} className="inline mr-0.5" />
                              {days === 1 ? '1 dan' : `${days} dana`}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function PromocijeTable({
  tab,
  payments,
  paymentsTotal,
  paymentsPage,
  paymentsPageSize,
  statusFilter,
  promotions,
}: {
  tab: string
  payments: AdminPayment[]
  paymentsTotal: number
  paymentsPage: number
  paymentsPageSize: number
  statusFilter: string
  promotions: AdminActivePromotion[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const [modal, setModal] = useState<
    | null
    | { type: 'approve'; payment: AdminPayment }
    | { type: 'reject'; payment: AdminPayment }
  >(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [, startTransition] = useTransition()

  // ─── URL helpers ────────────────────────────────────────────────────────────

  function buildUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) params.delete(key)
      else params.set(key, value)
    }
    return `${pathname}?${params.toString()}`
  }

  function handleTabSwitch(newTab: string) {
    startTransition(() => {
      const params = new URLSearchParams()
      if (newTab !== 'placanja') params.set('tab', newTab)
      const qs = params.toString()
      router.push(qs ? `${pathname}?${qs}` : pathname)
    })
  }

  // ─── Toast helper ────────────────────────────────────────────────────────────

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  // ─── Akcije ─────────────────────────────────────────────────────────────────

  async function handleApprove(id: number) {
    const result = await adminApprovePayment(id)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Uplata odobrena. Wallet korisnika kreditiran.')
      router.refresh()
    }
  }

  async function handleReject(id: number) {
    const result = await adminRejectPayment(id)
    setModal(null)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Uplata odbijena.')
      router.refresh()
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Glavni tabovi */}
      <div className="flex gap-0.5 mb-6 border-b border-gray-200">
        {[
          { key: 'placanja', label: 'Plaćanja' },
          { key: 'aktivne', label: 'Aktivne promocije' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => handleTabSwitch(t.key)}
            className={clsx(
              'px-5 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px',
              tab === t.key
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-dark'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sadržaj taba */}
      {tab === 'placanja' ? (
        <PlacanjaTab
          payments={payments}
          total={paymentsTotal}
          page={paymentsPage}
          pageSize={paymentsPageSize}
          statusFilter={statusFilter}
          onApprove={(p) => setModal({ type: 'approve', payment: p })}
          onReject={(p) => setModal({ type: 'reject', payment: p })}
          buildUrl={buildUrl}
        />
      ) : (
        <AktivnePromocijeTab promotions={promotions} />
      )}

      {/* ─── Modali ──────────────────────────────────────────────────────────── */}

      {modal?.type === 'approve' && (
        <ApproveModal
          payment={modal.payment}
          onClose={() => setModal(null)}
          onConfirm={handleApprove}
        />
      )}

      {modal?.type === 'reject' && (
        <RejectModal
          payment={modal.payment}
          onClose={() => setModal(null)}
          onConfirm={handleReject}
        />
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
