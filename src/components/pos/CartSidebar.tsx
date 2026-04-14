'use client'

import { useState } from 'react'
import type { CartItem } from '@/lib/types'

// ─── Icon components ──────────────────────────────────────────────────────────

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

function TransferIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
      <path d="M12 15v-3m0 0l-2 2m2-2l2 2" />
    </svg>
  )
}

function CardIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  )
}

function CashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="3" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface CartSidebarProps {
  orderNumber: number
  cartItems: CartItem[]
  lastAddedVariantId: string | null
  subtotal: number
  selectedPaymentMethod: string
  isCheckingOut: boolean
  onUpdateQuantity: (variantId: string, delta: number) => void
  onRemoveItem: (variantId: string) => void
  onCheckout: () => void
  onSelectPaymentMethod: (method: string) => void
}

type PaymentMethod = 'transfer' | 'card' | 'cash'

const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'transfer', label: 'Transfer', icon: <TransferIcon /> },
  { id: 'card', label: 'Card', icon: <CardIcon /> },
  { id: 'cash', label: 'Cash', icon: <CashIcon /> },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`
}

// ─── Delete confirmation modal ────────────────────────────────────────────────

interface DeleteModalProps {
  itemName: string
  onConfirm: () => void
  onCancel: () => void
}

function DeleteModal({ itemName, onConfirm, onCancel }: DeleteModalProps) {
  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      {/* Dimmed overlay — click to cancel */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal card */}
      <div className="relative bg-pos-panel border border-pos-border rounded-2xl p-6 w-72 shadow-2xl">
        {/* Warning icon */}
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-950 mx-auto mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-red-600 dark:text-red-400"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" /><path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </div>

        <h3
          id="delete-modal-title"
          className="text-pos-primary font-bold text-base text-center mb-1"
        >
          Remove item?
        </h3>
        <p className="text-pos-secondary text-sm text-center mb-6">
          <span className="font-medium text-pos-primary">{itemName}</span> will be
          removed from this order.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl bg-pos-input text-pos-primary text-sm font-semibold
                       hover:bg-pos-hover transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold
                       hover:bg-red-700 transition-colors"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Cart Item Row ────────────────────────────────────────────────────────────

interface CartItemRowProps {
  item: CartItem
  isHighlighted: boolean
  onUpdateQuantity: (variantId: string, delta: number) => void
  /** Request deletion — the parent decides whether to show confirmation first. */
  onRequestRemove: (variantId: string) => void
}

function CartItemRow({ item, isHighlighted, onUpdateQuantity, onRequestRemove }: CartItemRowProps) {
  return (
    <div
      className={`
        rounded-xl p-3 transition-all duration-200 bg-pos-card
        ${isHighlighted ? 'border border-pos-highlight' : 'border border-pos-border'}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        {/* Product info */}
        <div className="flex-1 min-w-0">
          <p className="text-pos-primary font-semibold text-sm leading-tight truncate">
            {item.productName}
          </p>
          <p className="text-pos-secondary text-xs mt-0.5">Sold in {item.unit}</p>
          <p className="text-pos-accent font-semibold text-sm mt-1">
            {formatPrice(item.price)}
          </p>
        </div>

        {/* Quantity controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* When qty is 1, minus becomes a delete button that opens the modal */}
          {item.quantity === 1 ? (
            <button
              onClick={() => onRequestRemove(item.variantId)}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-pos-input text-pos-secondary
                         hover:bg-red-100 hover:text-red-600
                         dark:hover:bg-red-950 dark:hover:text-red-400
                         transition-colors"
              aria-label="Remove item"
            >
              <TrashIcon />
            </button>
          ) : (
            <button
              onClick={() => onUpdateQuantity(item.variantId, -1)}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-pos-input text-pos-primary hover:bg-pos-hover transition-colors text-lg font-bold leading-none"
              aria-label="Decrease quantity"
            >
              −
            </button>
          )}

          <span className="w-6 text-center text-pos-primary font-semibold text-sm">
            {item.quantity}
          </span>

          <button
            onClick={() => onUpdateQuantity(item.variantId, 1)}
            className="w-7 h-7 flex items-center justify-center rounded-md bg-pos-input text-pos-primary hover:bg-pos-hover transition-colors text-lg font-bold leading-none"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Cart Sidebar ─────────────────────────────────────────────────────────────

export default function CartSidebar({
  orderNumber,
  cartItems,
  lastAddedVariantId,
  subtotal,
  selectedPaymentMethod,
  isCheckingOut,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  onSelectPaymentMethod,
}: CartSidebarProps) {
  const formattedOrder = `#${String(orderNumber).padStart(4, '0')}`

  // variantId pending deletion — set when trash is tapped, cleared on confirm/cancel
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const pendingItem = cartItems.find((i) => i.variantId === pendingDeleteId) ?? null

  function handleRequestRemove(variantId: string) {
    setPendingDeleteId(variantId)
  }

  function handleConfirmDelete() {
    if (pendingDeleteId) {
      onRemoveItem(pendingDeleteId)
      setPendingDeleteId(null)
    }
  }

  function handleCancelDelete() {
    setPendingDeleteId(null)
  }

  return (
    <>
      <aside className="w-80 shrink-0 flex flex-col bg-pos-panel border-l border-pos-border">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-pos-border shrink-0">
          <span className="text-pos-primary font-bold text-base">Order {formattedOrder}</span>
          <button
            onClick={onCheckout}
            disabled={cartItems.length === 0 || isCheckingOut}
            className="text-pos-accent font-semibold text-sm hover:text-pos-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
          >
            {isCheckingOut ? 'Processing…' : 'Checkout →'}
          </button>
        </div>

        {/* Cart items + totals — scrollable */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cartItems.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-pos-muted text-sm gap-2">
              <span className="text-3xl">🛒</span>
              <span>Scan a barcode to add items</span>
            </div>
          )}
          {cartItems.map((item) => (
            <CartItemRow
              key={item.variantId}
              item={item}
              isHighlighted={item.variantId === lastAddedVariantId}
              onUpdateQuantity={onUpdateQuantity}
              onRequestRemove={handleRequestRemove}
            />
          ))}

          {/* Subtotal and fees scroll with the list */}
          {cartItems.length > 0 && (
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
          )}
        </div>

        {/* Payment method — always visible at the bottom */}
        <div className="shrink-0 border-t border-pos-border px-4 py-4">
          <p className="text-pos-secondary text-xs mb-2">Payment method</p>
          <div className="flex gap-2">
            {PAYMENT_METHODS.map(({ id, label, icon }) => (
              <button
                key={id}
                onClick={() => onSelectPaymentMethod(id)}
                title={label}
                className={`
                  flex-1 flex items-center justify-center py-2.5 rounded-xl transition-colors
                  ${selectedPaymentMethod === id
                    ? 'bg-pos-hover text-pos-primary'
                    : 'bg-pos-card text-pos-secondary hover:bg-pos-input hover:text-pos-primary'
                  }
                `}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Delete confirmation modal — rendered outside the aside so it overlays the whole page */}
      {pendingDeleteId && pendingItem && (
        <DeleteModal
          itemName={`${pendingItem.productName} (${pendingItem.unit})`}
          onConfirm={handleConfirmDelete}
          onCancel={handleCancelDelete}
        />
      )}
    </>
  )
}
