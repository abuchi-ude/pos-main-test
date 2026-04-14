import type { Product, ProductVariant, CartItem } from './types'
import mockData from './mockData.json'

export type { Product, ProductVariant, CartItem }

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function fetchCategories(): Promise<string[]> {
  await delay(100)
  return mockData.categories
}

export async function fetchProducts(category?: string): Promise<Product[]> {
  await delay(150)
  const products = mockData.products as Product[]
  if (!category) return products
  return products.filter((p) => p.category === category)
}

export async function fetchProductByBarcode(
  barcode: string
): Promise<{ product: Product; variant: ProductVariant } | null> {
  await delay(80)
  const products = mockData.products as Product[]
  for (const product of products) {
    const variant = product.variants.find((v) => v.barcode === barcode)
    if (variant) return { product, variant }
  }
  return null
}

export async function processCheckout(
  cartItems: CartItem[],
  paymentMethod: string
): Promise<{ items: number; paymentMethod: string; date: string; amount: number }> {
  await delay(600)
  const amount = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const items = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  return {
    items,
    paymentMethod,
    date: new Date().toLocaleDateString('en-NG', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    amount,
  }
}
