export interface ProductVariant {
  variantId: string
  unit: string
  price: number
  barcode: string
}

export interface Product {
  id: string
  name: string
  category: string
  variants: ProductVariant[]
}

export interface CartItem {
  variantId: string
  productId: string
  productName: string
  unit: string
  price: number
  quantity: number
}

export type OrderStatus = 'pending' | 'draft' | 'completed' | 'cancelled'

export interface PendingOrder {
  orderId: string
  /** Total quantity of all line items */
  items: number
  /** Full line items — used in the order detail panel */
  cartItems: CartItem[]
  paymentMethod: string
  /** Unix ms timestamp of when the order was created */
  createdAt: number
  date: string
  amount: number
  status: OrderStatus
}
