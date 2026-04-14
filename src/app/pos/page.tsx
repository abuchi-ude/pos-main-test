'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import CategorySidebar from '@/components/pos/CategorySidebar'
import ProductGrid from '@/components/pos/ProductGrid'
import CartSidebar from '@/components/pos/CartSidebar'
import { useBarcodeScanner } from '@/hooks/useBarcodeScanner'
import { useOrders } from '@/lib/store'
import {
  fetchCategories,
  fetchProducts,
  fetchProductByBarcode,
  processCheckout,
} from '@/lib/api'
import type { Product, ProductVariant, CartItem } from '@/lib/types'

// ─── Icon helpers ─────────────────────────────────────────────────────────────

function SearchIcon() {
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
      className="text-pos-muted shrink-0"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function POSPage() {
  const { addOrder } = useOrders()

  const [categories, setCategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState('Vegies')
  const [products, setProducts] = useState<Product[]>([])
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [cart, setCart] = useState<CartItem[]>([])
  const [lastAddedVariantId, setLastAddedVariantId] = useState<string | null>(null)
  const [lastBarcode, setLastBarcode] = useState('')
  const [orderNumber, setOrderNumber] = useState(10)

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('transfer')
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [notification, setNotification] = useState<{ text: string; ok: boolean } | null>(null)


  // ── Data loading ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchCategories().then(setCategories)
  }, [])

  useEffect(() => {
    fetchProducts().then(setAllProducts)
  }, [])

  useEffect(() => {
    fetchProducts(selectedCategory).then(setProducts)
  }, [selectedCategory])

  // ── Barcode handling ──────────────────────────────────────────────────────

  const handleScan = useCallback(async (barcode: string) => {
    setSearchQuery('')
    setLastBarcode(barcode)

    const result = await fetchProductByBarcode(barcode)

    if (!result) {
      setNotification({ text: `No product found for barcode: ${barcode}`, ok: false })
      return
    }

    const { product, variant } = result

    setSelectedCategory(product.category)
    setScannedProduct(product)

    setCart((prev) => {
      const existing = prev.find((item) => item.variantId === variant.variantId)
      if (existing) {
        return prev.map((item) =>
          item.variantId === variant.variantId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [
        ...prev,
        {
          variantId: variant.variantId,
          productId: product.id,
          productName: product.name,
          unit: variant.unit,
          price: variant.price,
          quantity: 1,
        },
      ]
    })

    setLastAddedVariantId(variant.variantId)
    setNotification({ text: `Added: ${product.name} (${variant.unit})`, ok: true })
  }, [])

  useBarcodeScanner(handleScan)

  // ── Category selection ────────────────────────────────────────────────────

  const handleSelectCategory = useCallback((category: string) => {
    setSelectedCategory(category)
    setScannedProduct(null)
    setLastBarcode('')
    setSearchQuery('')
  }, [])

  // ── Search ────────────────────────────────────────────────────────────────

  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    if (query) {
      setScannedProduct(null)
      setLastBarcode('')
    }
  }, [])

  // ── Cart mutation ─────────────────────────────────────────────────────────

  const handleUpdateQuantity = useCallback((variantId: string, delta: number) => {
    setCart((prev) => {
      const item = prev.find((i) => i.variantId === variantId)
      if (!item) return prev
      const newQty = item.quantity + delta
      if (newQty <= 0) return prev.filter((i) => i.variantId !== variantId)
      return prev.map((i) => (i.variantId === variantId ? { ...i, quantity: newQty } : i))
    })
  }, [])

  const handleAddVariant = useCallback((product: Product, variant: ProductVariant) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.variantId === variant.variantId)
      if (existing) {
        return prev.map((item) =>
          item.variantId === variant.variantId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [
        ...prev,
        {
          variantId: variant.variantId,
          productId: product.id,
          productName: product.name,
          unit: variant.unit,
          price: variant.price,
          quantity: 1,
        },
      ]
    })
    setLastAddedVariantId(variant.variantId)
    setNotification({ text: `Added: ${product.name} (${variant.unit})`, ok: true })
  }, [])

  const handleRemoveItem = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId))
    setLastAddedVariantId((prev) => (prev === variantId ? null : prev))
  }, [])

  // ── Checkout → creates a pending order ───────────────────────────────────

  const handleCheckout = useCallback(async () => {
    if (cart.length === 0 || isCheckingOut) return
    setIsCheckingOut(true)
    try {
      const summary = await processCheckout(cart, selectedPaymentMethod)
      const formattedId = `#${String(orderNumber).padStart(4, '0')}`
      addOrder({
        ...summary,
        orderId: formattedId,
        cartItems: [...cart],
        createdAt: Date.now(),
        status: 'pending',
      })
      setOrderNumber((n) => n + 1)
      setCart([])
      setLastAddedVariantId(null)
      setLastBarcode('')
      setScannedProduct(null)
      setNotification({ text: 'Order sent to Pending Payments!', ok: true })
    } catch {
      setNotification({ text: 'Checkout failed. Please try again.', ok: false })
    } finally {
      setIsCheckingOut(false)
    }
  }, [cart, isCheckingOut, selectedPaymentMethod, orderNumber, addOrder])

  // ── Auto-clear notification ───────────────────────────────────────────────

  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => setNotification(null), 2500)
    return () => clearTimeout(timer)
  }, [notification])

  // ── Derived ───────────────────────────────────────────────────────────────

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      return allProducts.filter((p) => p.name.toLowerCase().includes(q))
    }
    return scannedProduct ? [scannedProduct] : products
  }, [searchQuery, allProducts, scannedProduct, products])

  const cartVariantIds = useMemo(
    () => new Set(cart.map((i) => i.variantId)),
    [cart]
  )

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-full bg-pos-base text-pos-primary overflow-hidden">

      {/* ── Left: category sidebar ── */}
      <CategorySidebar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
      />

      {/* ── Center: main content ── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* Search bar + branding */}
        <header className="shrink-0 flex items-center gap-3 px-4 pt-4 pb-3">
          <div className="flex items-center gap-1 mr-2 shrink-0">
            <span className="text-pos-primary font-bold text-lg">StockUp</span>
            <span className="bg-green-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              ↑
            </span>
          </div>

          <div className="flex-1 flex items-center gap-2 bg-pos-card border border-pos-border rounded-full px-4 py-2.5">
            <SearchIcon />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search anything here"
              className="bg-transparent flex-1 text-sm text-pos-secondary placeholder:text-pos-muted outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="text-pos-muted hover:text-pos-primary transition-colors shrink-0"
                aria-label="Clear search"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </header>

        {/* Context label + product grid */}
        <div className="flex-1 flex flex-col overflow-hidden px-4">
          {searchQuery ? (
            <p className="text-pos-secondary text-sm mb-3 shrink-0">
              Results for{' '}
              <span className="font-semibold text-pos-primary">&quot;{searchQuery}&quot;</span>
              {' '}— {displayedProducts.length} product{displayedProducts.length !== 1 ? 's' : ''} found
            </p>
          ) : lastBarcode ? (
            <p className="text-pos-primary font-semibold text-lg mb-3 shrink-0">
              Barcode #{lastBarcode}
            </p>
          ) : null}
          <ProductGrid
            products={displayedProducts}
            lastBarcode=""
            onAddVariant={handleAddVariant}
            cartVariantIds={cartVariantIds}
          />
        </div>

      </div>

      {/* ── Right: cart sidebar ── */}
      <CartSidebar
        orderNumber={orderNumber}
        cartItems={cart}
        lastAddedVariantId={lastAddedVariantId}
        subtotal={subtotal}
        selectedPaymentMethod={selectedPaymentMethod}
        isCheckingOut={isCheckingOut}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
        onSelectPaymentMethod={setSelectedPaymentMethod}
      />

      {/* ── Toast notification ── */}
      {notification && (
        <div
          className={`
            fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap
            shadow-lg transition-all duration-300
            ${notification.ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}
          `}
        >
          {notification.text}
        </div>
      )}
    </div>
  )
}
