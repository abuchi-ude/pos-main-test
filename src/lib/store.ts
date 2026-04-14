'use client'

import { useState, useEffect, useCallback } from 'react'
import type { PendingOrder } from './types'

const STORAGE_KEY = 'stockup_orders'
const CHANGE_EVENT = 'stockup_orders_changed'

function readOrders(): PendingOrder[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PendingOrder[]) : []
  } catch {
    return []
  }
}

function writeOrders(orders: PendingOrder[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function useOrders() {
  const [orders, setOrders] = useState<PendingOrder[]>([])

  useEffect(() => {
    // Hydrate from storage on mount
    setOrders(readOrders())

    const handler = () => setOrders(readOrders())
    window.addEventListener(CHANGE_EVENT, handler)
    return () => window.removeEventListener(CHANGE_EVENT, handler)
  }, [])

  const addOrder = useCallback((order: PendingOrder) => {
    const next = [...readOrders(), order]
    writeOrders(next)
    setOrders(next)
  }, [])

  const updateOrder = useCallback((orderId: string, changes: Partial<PendingOrder>) => {
    const next = readOrders().map((o) =>
      o.orderId === orderId ? { ...o, ...changes } : o
    )
    writeOrders(next)
    setOrders(next)
  }, [])

  return { orders, addOrder, updateOrder }
}
