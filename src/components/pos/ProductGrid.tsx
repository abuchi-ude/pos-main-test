'use client'

import type { Product, ProductVariant } from '@/lib/types'

interface ProductGridProps {
  /** Products to display — either all in the selected category, or just the
   *  family of the most-recently scanned product. */
  products: Product[]
  /** Unused here; barcode indicator is rendered in the page instead. */
  lastBarcode: string
  /** Fallback: called when the user clicks a variant card directly. */
  onAddVariant: (product: Product, variant: ProductVariant) => void
  /** Set of variantIds currently in the cart — those cards are non-interactive. */
  cartVariantIds: Set<string>
}

function formatPrice(price: number): string {
  return `₦${price.toLocaleString('en-NG')}`
}

function CheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

export default function ProductGrid({ products, onAddVariant, cartVariantIds }: ProductGridProps) {
  const hasProducts = products.length > 0

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      {!hasProducts && (
        <div className="flex items-center justify-center h-40 text-pos-muted text-sm">
          No products found.
        </div>
      )}

      {/* Product variant cards */}
      <div className="grid grid-cols-3 gap-3">
        {products.flatMap((product) =>
          product.variants.map((variant) => {
            const inCart = cartVariantIds.has(variant.variantId)

            return inCart ? (
              /* ── Already in cart: non-interactive, shows badge ── */
              <div
                key={variant.variantId}
                className="relative bg-pos-card rounded-xl p-4 flex flex-col gap-1 select-none
                           border border-pos-highlight cursor-default"
              >
                {/* "In cart" badge */}
                <span className="absolute top-2 right-2 flex items-center gap-1
                                 bg-pos-highlight text-white text-[10px] font-semibold
                                 px-1.5 py-0.5 rounded-full leading-none">
                  <CheckIcon />
                  In cart
                </span>

                <span className="text-pos-primary font-bold text-base leading-tight pr-14">
                  {product.name}
                </span>
                <span className="text-pos-secondary text-xs">
                  Sold in {variant.unit}
                </span>
                <span className="text-pos-accent font-semibold text-sm mt-1">
                  {formatPrice(variant.price)}
                </span>
              </div>
            ) : (
              /* ── Not in cart: clickable ── */
              <div
                key={variant.variantId}
                role="button"
                tabIndex={0}
                onClick={() => onAddVariant(product, variant)}
                onKeyDown={(e) => e.key === 'Enter' && onAddVariant(product, variant)}
                className="bg-pos-card rounded-xl p-4 flex flex-col gap-1 select-none border border-pos-border
                           cursor-pointer hover:border-pos-highlight hover:bg-pos-input
                           active:scale-95 transition-all duration-100"
              >
                <span className="text-pos-primary font-bold text-base leading-tight">
                  {product.name}
                </span>
                <span className="text-pos-secondary text-xs">
                  Sold in {variant.unit}
                </span>
                <span className="text-pos-accent font-semibold text-sm mt-1">
                  {formatPrice(variant.price)}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
