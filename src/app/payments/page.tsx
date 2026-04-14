'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useOrders } from '@/lib/store'
import type { PendingOrder, CartItem, OrderStatus } from '@/lib/types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(n: number): string {
  return `₦${n.toLocaleString('en-NG')}`
}

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

function XIcon({ size = 16 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending:   'text-amber-600 dark:text-amber-400',
  draft:     'text-slate-500 dark:text-zinc-400',
  completed: 'text-green-600 dark:text-green-400',
  cancelled: 'text-red-600 dark:text-red-400',
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  )
}

// ─── Order detail panel (right sidebar) ──────────────────────────────────────

interface OrderDetailPanelProps {
  order: PendingOrder
  onClose: () => void
  onUpdate: (orderId: string, changes: Partial<PendingOrder>) => void
  onConfirm: (orderId: string) => void
  onCancel: (orderId: string) => void
}

function OrderDetailPanel({ order, onClose, onUpdate, onConfirm, onCancel }: OrderDetailPanelProps) {
  const editable = order.status === 'pending'
  const [items, setItems] = useState<CartItem[]>(order.cartItems)

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0)

  function updateQty(variantId: string, delta: number) {
    setItems((prev) => {
      const item = prev.find((i) => i.variantId === variantId)
      if (!item) return prev
      const newQty = item.quantity + delta
      const next = newQty <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) => i.variantId === variantId ? { ...i, quantity: newQty } : i)
      // Persist changes to the store immediately
      const amount = next.reduce((s, i) => s + i.price * i.quantity, 0)
      const itemCount = next.reduce((s, i) => s + i.quantity, 0)
      onUpdate(order.orderId, { cartItems: next, amount, items: itemCount })
      return next
    })
  }

  return (
    <aside className="w-80 shrink-0 flex flex-col bg-pos-panel border-l border-pos-border">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-pos-border shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-pos-primary font-bold text-base">Order {order.orderId}</span>
          <StatusBadge status={order.status} />
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
          aria-label="Close panel"
        >
          <XIcon size={13} />
        </button>
      </div>

      {/* Item list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {items.length === 0 && (
          <p className="text-pos-muted text-sm text-center py-8">No items in this order.</p>
        )}

        {items.map((item) => (
          <div
            key={item.variantId}
            className="rounded-xl p-3 bg-pos-card border border-pos-border"
          >
            <div className="flex items-start justify-between gap-2">
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-pos-primary font-semibold text-sm leading-tight truncate">
                  {item.productName}
                </p>
                <p className="text-pos-secondary text-xs mt-0.5">Sold in {item.unit}</p>
                <p className="text-pos-accent font-semibold text-sm mt-1">
                  {formatPrice(item.price)}
                </p>
              </div>

              {/* Controls */}
              {editable ? (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => updateQty(item.variantId, -1)}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-pos-input text-pos-secondary hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400 transition-colors"
                    aria-label={item.quantity === 1 ? 'Remove item' : 'Decrease quantity'}
                  >
                    {item.quantity === 1 ? <TrashIcon /> : <span className="text-lg font-bold leading-none">−</span>}
                  </button>
                  <span className="w-6 text-center text-pos-primary font-semibold text-sm">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQty(item.variantId, 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-pos-input text-pos-primary hover:bg-pos-hover transition-colors text-lg font-bold leading-none"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              ) : (
                <span className="shrink-0 text-pos-secondary font-semibold text-sm">
                  ×{item.quantity}
                </span>
              )}
            </div>
          </div>
        ))}

        {/* Totals */}
        <div className="border-t border-pos-border pt-3 mt-2 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-pos-secondary">Subtotal</span>
            <span className="text-pos-primary font-semibold">{formatPrice(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-pos-secondary">Fees</span>
            <span className="text-pos-primary font-semibold">₦0.00</span>
          </div>
        </div>
      </div>

      {/* Payment method + actions */}
      <div className="shrink-0 border-t border-pos-border px-4 py-4 space-y-3">
        <div>
          <p className="text-pos-secondary text-xs mb-1">Payment method</p>
          <p className="text-pos-primary text-sm font-semibold capitalize">{order.paymentMethod}</p>
        </div>

        {editable && (
          <div className="flex gap-2">
            <button
              onClick={() => onConfirm(order.orderId)}
              className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors"
            >
              Confirm Payment
            </button>
            <button
              onClick={() => onCancel(order.orderId)}
              className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
            >
              Cancel Order
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

// ─── Tab config ───────────────────────────────────────────────────────────────

const TABS: { id: OrderStatus; label: string }[] = [
  { id: 'pending',   label: 'Pending'   },
  { id: 'draft',     label: 'Draft'     },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Canceled'  },
]

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const { orders, updateOrder } = useOrders()

  const [activeTab, setActiveTab] = useState<OrderStatus>('pending')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [notification, setNotification] = useState<{ text: string; ok: boolean } | null>(null)

  const filteredOrders = useMemo(
    () => orders.filter((o) => o.status === activeTab),
    [orders, activeTab]
  )

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.orderId === selectedOrderId) ?? null : null),
    [orders, selectedOrderId]
  )

  const showNotification = useCallback((text: string, ok: boolean) => {
    setNotification({ text, ok })
  }, [])

  useEffect(() => {
    if (!notification) return
    const t = setTimeout(() => setNotification(null), 2500)
    return () => clearTimeout(t)
  }, [notification])

  const handleConfirm = useCallback((orderId: string) => {
    updateOrder(orderId, { status: 'completed' })
    setSelectedOrderId(null)
    showNotification(`Order ${orderId} confirmed!`, true)
  }, [updateOrder, showNotification])

  const handleCancel = useCallback((orderId: string) => {
    updateOrder(orderId, { status: 'cancelled' })
    setSelectedOrderId(null)
    showNotification(`Order ${orderId} cancelled.`, false)
  }, [updateOrder, showNotification])

  // Whether the active tab has action buttons (Confirm/Cancel) in-row
  const tabHasActions = activeTab === 'pending'

  return (
    <div className="flex h-full bg-pos-base text-pos-primary overflow-hidden">

      {/* ── Main content ── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* Header */}
        <header className="shrink-0 flex items-center gap-3 px-6 pt-4 pb-3 border-b border-pos-border bg-pos-panel">
          <div className="flex items-center gap-1 mr-2 shrink-0">
            <span className="text-pos-primary font-bold text-lg">StockUp</span>
            <span className="bg-green-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">↑</span>
          </div>
          <h1 className="text-pos-primary font-bold text-base flex-1">Payments</h1>
        </header>

        {/* Tabs */}
        <div className="shrink-0 flex items-center gap-1 px-6 pt-4 pb-0 border-b border-pos-border bg-pos-panel">
          {TABS.map(({ id, label }) => {
            const count = orders.filter((o) => o.status === id).length
            const active = activeTab === id
            return (
              <button
                key={id}
                onClick={() => { setActiveTab(id); setSelectedOrderId(null) }}
                className={`
                  relative pb-3 px-3 text-sm font-semibold transition-colors
                  ${active ? 'text-pos-accent border-b-2 border-pos-accent' : 'text-pos-muted hover:text-pos-secondary'}
                `}
              >
                {label}
                {count > 0 && (
                  <span className={`ml-1.5 inline-flex items-center justify-center text-[10px] font-bold rounded-full min-w-4.5 h-4 px-1
                    ${active ? 'bg-pos-accent text-white' : 'bg-pos-input text-pos-secondary'}`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-hidden flex flex-col px-6 py-4">

          {/* Table header */}
          <div className={`grid text-xs font-semibold text-pos-muted uppercase tracking-wide pb-2 border-b border-pos-border gap-3
            ${tabHasActions
              ? 'grid-cols-[1.4fr_0.8fr_1.2fr_0.9fr_1fr_auto]'
              : 'grid-cols-[1.4fr_0.8fr_1.2fr_0.9fr_1fr]'
            }`}
          >
            <span>Order ID</span>
            <span>Items</span>
            <span>Time / Date</span>
            <span>Status</span>
            <span>Amount</span>
            {tabHasActions && <span>Actions</span>}
          </div>

          {/* Table rows */}
          <div className="flex-1 overflow-y-auto mt-1 space-y-0.5">
            {filteredOrders.length === 0 && (
              <div className="flex flex-col items-center justify-center h-40 text-pos-muted text-sm gap-2">
                <span className="text-3xl">📋</span>
                <span>No {activeTab} orders yet.</span>
              </div>
            )}

            {filteredOrders.map((order) => {
              const isSelected = selectedOrderId === order.orderId
              return (
                <div
                  key={order.orderId}
                  onClick={() => setSelectedOrderId(isSelected ? null : order.orderId)}
                  className={`
                    grid gap-3 items-center px-3 py-3 rounded-xl cursor-pointer
                    transition-colors border
                    ${isSelected
                      ? 'bg-pos-hover border-pos-accent'
                      : 'bg-pos-card border-transparent hover:bg-pos-input'
                    }
                    ${tabHasActions
                      ? 'grid-cols-[1.4fr_0.8fr_1.2fr_0.9fr_1fr_auto]'
                      : 'grid-cols-[1.4fr_0.8fr_1.2fr_0.9fr_1fr]'
                    }
                  `}
                >
                  <span className="text-sm font-semibold text-pos-primary">{order.orderId}</span>
                  <span className="text-sm text-pos-secondary">{order.items} item{order.items !== 1 ? 's' : ''}</span>
                  <div className="flex flex-col">
                    <span className="text-sm text-pos-secondary">{timeAgo(order.createdAt)}</span>
                    <span className="text-xs text-pos-muted">{order.date}</span>
                  </div>
                  <StatusBadge status={order.status} />
                  <span className="text-sm font-semibold text-pos-accent">{formatPrice(order.amount)}</span>

                  {tabHasActions && (
                    <div
                      className="flex gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => handleConfirm(order.orderId)}
                        className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => handleCancel(order.orderId)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

      </div>

      {/* ── Order detail panel ── */}
      {selectedOrder && (
        <OrderDetailPanel
          key={selectedOrder.orderId}
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onUpdate={updateOrder}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      {/* ── Toast notification ── */}
      {notification && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg transition-all duration-300 whitespace-nowrap
          ${notification.ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}
        >
          {notification.text}
        </div>
      )}
    </div>
  )
}
