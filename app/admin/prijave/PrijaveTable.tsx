'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  ExternalLink,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react'
import clsx from 'clsx'
import type { AdminReport } from './page'
import { adminUpdateReportStatus, adminUpdateReportNote } from './actions'

// ─── Konstante ────────────────────────────────────────────────────────────────

const REASON_LABELS: Record<string, string> = {
  incorrect_info: 'Netačni podaci',
  already_sold: 'Oglas je već prodat',
  fraud: 'Sumnja na prevaru',
  duplicate: 'Više stvari na jednom oglasu',
  other: 'Ostalo',
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const STATUS_LABELS: Record<string, string> = {
  pending: 'Na čekanju',
  reviewed: 'Pregledana',
  resolved: 'Rešena',
  dismissed: 'Odbačena',
}

const STATUS_CLASSES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  reviewed: 'bg-blue-100 text-blue-800 border-blue-200',
  resolved: 'bg-green-100 text-green-800 border-green-200',
  dismissed: 'bg-gray-100 text-gray-600 border-gray-200',
}

const TABS = [
  { key: 'sve', label: 'Sve' },
  { key: 'na-cekanju', label: 'Na čekanju' },
  { key: 'pregledane', label: 'Pregledane' },
  { key: 'resene', label: 'Rešene' },
  { key: 'odbacene', label: 'Odbačene' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sr-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ─── Modalni overlay ──────────────────────────────────────────────────────────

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

// ─── Modal: Admin napomena ────────────────────────────────────────────────────

function NapomenaModal({
  report,
  onClose,
  onSubmit,
}: {
  report: AdminReport
  onClose: () => void
  onSubmit: (reportId: number, note: string) => Promise<void>
}) {
  const [note, setNote] = useState(report.admin_note ?? '')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await onSubmit(report.id, note)
    setLoading(false)
  }

  return (
    <Modal title="Admin napomena" onClose={onClose}>
      <p className="text-xs text-gray-500 mb-1 font-medium">Prijava #{report.id}</p>
      <p className="text-sm text-gray-700 mb-4 truncate">
        Oglas:{' '}
        <span className="font-semibold text-dark">{report.listing_title}</span>
      </p>
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          Napomena
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
          placeholder="Unesite internu napomenu o ovoj prijavi..."
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Otkaži
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark disabled:opacity-60 transition-colors"
          >
            {loading ? 'Čuvanje...' : 'Sačuvaj napomenu'}
          </button>
        </div>
      </form>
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

// ─── Glavna komponenta ────────────────────────────────────────────────────────

export default function PrijaveTable({
  reports,
  total,
  page,
  pageSize,
  statusFilter,
}: {
  reports: AdminReport[]
  total: number
  page: number
  pageSize: number
  statusFilter: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const [loadingRows, setLoadingRows] = useState<Set<number>>(new Set())
  const [noteModal, setNoteModal] = useState<AdminReport | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [, startTransition] = useTransition()

  const totalPages = Math.ceil(total / pageSize)

  // ─── URL helpers ─────────────────────────────────────────────────────────────

  function buildUrl(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value == null) params.delete(key)
      else params.set(key, value)
    }
    return `${pathname}?${params.toString()}`
  }

  // ─── Toast helper ─────────────────────────────────────────────────────────────

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  // ─── Akcije ──────────────────────────────────────────────────────────────────

  async function handleStatusChange(reportId: number, newStatus: string) {
    setLoadingRows((prev) => new Set(prev).add(reportId))
    const result = await adminUpdateReportStatus(reportId, newStatus)
    setLoadingRows((prev) => {
      const s = new Set(prev)
      s.delete(reportId)
      return s
    })
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Status ažuriran.')
      startTransition(() => router.refresh())
    }
  }

  async function handleNoteSubmit(reportId: number, note: string) {
    const result = await adminUpdateReportNote(reportId, note)
    setNoteModal(null)
    if (result.error) {
      showToast('error', result.error)
    } else {
      showToast('success', 'Napomena sačuvana.')
      startTransition(() => router.refresh())
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Ukupno */}
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-gray-500">
          Ukupno:{' '}
          <strong className="text-dark">{total.toLocaleString('sr-RS')}</strong> prijava
        </span>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 bg-white border border-gray-200 rounded-xl p-1 overflow-x-auto">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={buildUrl({ status: tab.key, page: null })}
            className={clsx(
              'px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors',
              statusFilter === tab.key
                ? 'bg-primary text-white'
                : 'text-gray-600 hover:bg-gray-100 hover:text-dark'
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {reports.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            Nema prijava za prikazivanje.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Oglas</th>
                  <th className="px-4 py-3 font-semibold">Email prijavljivača</th>
                  <th className="px-4 py-3 font-semibold">Razlog</th>
                  <th className="px-4 py-3 font-semibold">Poruka</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Datum</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reports.map((report) => {
                  const isLoading = loadingRows.has(report.id)

                  return (
                    <tr
                      key={report.id}
                      className={clsx(
                        'hover:bg-gray-50/70 transition-colors',
                        isLoading && 'opacity-50 pointer-events-none'
                      )}
                    >
                      {/* Oglas */}
                      <td className="px-4 py-3">
                        <div className="min-w-0">
                          {report.listing_slug ? (
                            <a
                              href={`/oglas/${report.listing_slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-dark hover:text-primary transition-colors max-w-[200px] truncate block"
                              title={report.listing_title}
                            >
                              {report.listing_title}
                            </a>
                          ) : (
                            <span className="text-gray-400 italic text-xs">
                              {report.listing_title}
                            </span>
                          )}
                          <span className="text-xs text-gray-400">#{report.listing_id}</span>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3">
                        <span className="text-gray-700 text-sm">{report.reporter_email}</span>
                      </td>

                      {/* Razlog */}
                      <td className="px-4 py-3">
                        <span className="inline-block text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                      </td>

                      {/* Poruka */}
                      <td className="px-4 py-3 max-w-[200px]">
                        {report.message ? (
                          <p
                            className="text-xs text-gray-600 line-clamp-2"
                            title={report.message}
                          >
                            {report.message}
                          </p>
                        ) : (
                          <span className="text-gray-300 text-xs">—</span>
                        )}
                      </td>

                      {/* Status — dropdown */}
                      <td className="px-4 py-3">
                        <div>
                          <select
                            value={report.status}
                            onChange={(e) => handleStatusChange(report.id, e.target.value)}
                            disabled={isLoading}
                            className={clsx(
                              'text-xs font-semibold rounded-lg px-2.5 py-1.5 border cursor-pointer',
                              'focus:outline-none focus:ring-2 focus:ring-primary/30',
                              'transition-colors disabled:cursor-wait',
                              STATUS_CLASSES[report.status] ??
                                'bg-gray-100 text-gray-600 border-gray-200'
                            )}
                          >
                            <option value="pending">Na čekanju</option>
                            <option value="reviewed">Pregledana</option>
                            <option value="resolved">Rešena</option>
                            <option value="dismissed">Odbačena</option>
                          </select>
                          {report.admin_note && (
                            <p className="text-[10px] text-primary mt-0.5 truncate max-w-[120px]" title={report.admin_note}>
                              📝 {report.admin_note}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Datum */}
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400 text-xs">
                        {formatDate(report.created_at)}
                      </td>

                      {/* Akcije */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          {/* Otvori oglas */}
                          {report.listing_slug && (
                            <a
                              href={`/oglas/${report.listing_slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Otvori oglas (novi tab)"
                              className="p-2 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}

                          {/* Dodaj / izmeni napomenu */}
                          <button
                            onClick={() => setNoteModal(report)}
                            title={report.admin_note ? 'Izmeni napomenu' : 'Dodaj napomenu'}
                            className={clsx(
                              'p-2 rounded-lg transition-colors',
                              report.admin_note
                                ? 'text-primary bg-primary/10 hover:bg-primary/20'
                                : 'text-gray-400 hover:text-primary hover:bg-primary/10'
                            )}
                          >
                            <MessageSquare size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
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
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft size={15} />
                Prethodna
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ page: String(page + 1) })}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Sledeća
                <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Modal: Admin napomena */}
      {noteModal && (
        <NapomenaModal
          report={noteModal}
          onClose={() => setNoteModal(null)}
          onSubmit={handleNoteSubmit}
        />
      )}

      {/* Toast notifikacija */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
