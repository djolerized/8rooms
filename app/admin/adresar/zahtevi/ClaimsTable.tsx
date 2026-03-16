'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Check, X, AlertTriangle, Clock, CheckCircle, XCircle, MessageSquare } from 'lucide-react'
import clsx from 'clsx'
import type { ClaimRequest } from './page'
import { adminApproveClaim, adminRejectClaim } from './actions'

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: { label: 'Na čekanju', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  approved: { label: 'Odobren', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  rejected: { label: 'Odbijen', color: 'bg-red-100 text-red-700', icon: XCircle },
} as const

function StatusBadge({ status }: { status: ClaimRequest['status'] }) {
  const cfg = STATUS_CONFIG[status]
  const Icon = cfg.icon
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
        cfg.color
      )}
    >
      <Icon size={12} />
      {cfg.label}
    </span>
  )
}

// ─── Filter tabs ──────────────────────────────────────────────────────────────

type FilterTab = 'all' | 'pending' | 'approved' | 'rejected'

const TABS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'Svi' },
  { value: 'pending', label: 'Na čekanju' },
  { value: 'approved', label: 'Odobreni' },
  { value: 'rejected', label: 'Odbijeni' },
]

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
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="font-semibold text-dark">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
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

// ─── Formatiranje datuma ──────────────────────────────────────────────────────

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('sr-Latn-RS', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ─── Glavna komponenta ───────────────────────────────────────────────────────

type ModalState =
  | null
  | { type: 'reject'; claim: ClaimRequest }
  | { type: 'detail'; claim: ClaimRequest }

export default function ClaimsTable({ claims }: { claims: ClaimRequest[] }) {
  const router = useRouter()
  const [tab, setTab] = useState<FilterTab>('all')
  const [modal, setModal] = useState<ModalState>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  function showToast(type: 'success' | 'error', message: string) {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3500)
  }

  function refresh() {
    startTransition(() => router.refresh())
  }

  // Filter
  const filtered = tab === 'all' ? claims : claims.filter((c) => c.status === tab)

  // Akcije
  async function handleApprove(claimId: number) {
    const result = await adminApproveClaim(claimId)
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Zahtev odobren.')
      refresh()
    }
  }

  async function handleReject() {
    if (!modal || modal.type !== 'reject') return
    if (!rejectNote.trim()) return

    const result = await adminRejectClaim(modal.claim.id, rejectNote)
    setModal(null)
    setRejectNote('')
    if (result.error) showToast('error', result.error)
    else {
      showToast('success', 'Zahtev odbijen.')
      refresh()
    }
  }

  // Broj po statusu
  const counts = {
    all: claims.length,
    pending: claims.filter((c) => c.status === 'pending').length,
    approved: claims.filter((c) => c.status === 'approved').length,
    rejected: claims.filter((c) => c.status === 'rejected').length,
  }

  return (
    <>
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-lg font-bold text-dark">Zahtevi za preuzimanje profila</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Upravljajte zahtevima korisnika za preuzimanje firmi u adresaru
        </p>
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={clsx(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
              tab === t.value
                ? 'bg-white text-dark shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            )}
          >
            {t.label}
            <span className="ml-1.5 text-xs text-gray-400">({counts[t.value]})</span>
          </button>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-16">
            Nema zahteva u ovoj kategoriji.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  <th className="px-4 py-3 font-semibold">Firma</th>
                  <th className="px-4 py-3 font-semibold">Podnosilac</th>
                  <th className="px-4 py-3 font-semibold">Napomena</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Datum</th>
                  <th className="px-4 py-3 font-semibold text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((claim) => (
                  <tr key={claim.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Firma */}
                    <td className="px-4 py-3">
                      {claim.listing_slug ? (
                        <Link
                          href={`/adresar/${claim.listing_slug}`}
                          className="font-medium text-primary hover:underline"
                          target="_blank"
                        >
                          {claim.listing_name}
                        </Link>
                      ) : (
                        <span className="font-medium text-dark">{claim.listing_name}</span>
                      )}
                    </td>

                    {/* Podnosilac */}
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-dark leading-tight">{claim.user_name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{claim.user_email}</p>
                      </div>
                    </td>

                    {/* Napomena korisnika */}
                    <td className="px-4 py-3 max-w-[200px]">
                      {claim.message ? (
                        <button
                          onClick={() => setModal({ type: 'detail', claim })}
                          className="flex items-center gap-1 text-gray-500 hover:text-primary transition-colors text-left"
                          title="Pogledaj detalje"
                        >
                          <MessageSquare size={12} className="flex-shrink-0" />
                          <span className="truncate text-xs">{claim.message}</span>
                        </button>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <StatusBadge status={claim.status} />
                    </td>

                    {/* Datum */}
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {formatDate(claim.created_at)}
                    </td>

                    {/* Akcije */}
                    <td className="px-4 py-3 text-right">
                      {claim.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleApprove(claim.id)}
                            disabled={pending}
                            title="Odobri"
                            className="p-2 rounded-lg text-green-600 hover:bg-green-50 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setRejectNote('')
                              setModal({ type: 'reject', claim })
                            }}
                            disabled={pending}
                            title="Odbij"
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50"
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setModal({ type: 'detail', claim })}
                          className="text-xs text-gray-400 hover:text-primary transition-colors"
                        >
                          Detalji
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── Modal: Odbij zahtev ──────────────────────────────────────────── */}

      {modal?.type === 'reject' && (
        <Modal title="Odbij zahtev" onClose={() => setModal(null)}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600">
              Odbijate zahtev za preuzimanje profila{' '}
              <strong>{modal.claim.listing_name}</strong> od korisnika{' '}
              <strong>{modal.claim.user_name}</strong>.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Razlog odbijanja <span className="text-red-500">*</span>
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                placeholder="Unesite razlog odbijanja zahteva..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Otkaži
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectNote.trim() || pending}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {pending ? 'Odbijanje...' : 'Odbij zahtev'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ─── Modal: Detalji zahteva ───────────────────────────────────────── */}

      {modal?.type === 'detail' && (
        <Modal title="Detalji zahteva" onClose={() => setModal(null)}>
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Firma</p>
              <p className="text-sm font-medium text-dark">{modal.claim.listing_name}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Podnosilac</p>
              <p className="text-sm text-dark">{modal.claim.user_name}</p>
              <p className="text-xs text-gray-500">{modal.claim.user_email}</p>
            </div>
            {modal.claim.message && (
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Napomena korisnika</p>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{modal.claim.message}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Status</p>
              <StatusBadge status={modal.claim.status} />
            </div>
            {modal.claim.admin_note && (
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Admin napomena</p>
                <p className="text-sm text-gray-600 whitespace-pre-wrap">{modal.claim.admin_note}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Datum</p>
              <p className="text-sm text-gray-500">{formatDate(modal.claim.created_at)}</p>
            </div>
          </div>
        </Modal>
      )}

      {/* Toast */}
      {toast && <Toast type={toast.type} message={toast.message} />}
    </>
  )
}
