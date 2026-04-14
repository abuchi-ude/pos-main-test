'use client'

import { useEffect, useRef } from 'react'

/**
 * Max milliseconds allowed between consecutive keystrokes for a scan event.
 * A real barcode scanner fires characters much faster than a human can type.
 * If the gap between two keystrokes exceeds this threshold, the buffer is
 * cleared and the new keystroke starts a fresh capture.
 */
const SCAN_THRESHOLD_MS = 50

/**
 * Listens globally for keyboard events and distinguishes rapid barcode-scanner
 * input from normal human typing.  When a complete barcode is received (buffer
 * flushed by an Enter key within the threshold window), `onScan` is called with
 * the captured barcode string.
 *
 * @param onScan  Callback invoked with the scanned barcode value.
 */
export function useBarcodeScanner(onScan: (barcode: string) => void): void {
  const bufferRef = useRef('')
  const lastKeyTimeRef = useRef(0)
  // Keep a ref to the latest callback so the effect never needs to re-run when
  // the parent re-renders with a new function identity.
  const onScanRef = useRef(onScan)

  useEffect(() => {
    onScanRef.current = onScan
  })

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not intercept input when the user is focused on a form field.
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      const now = Date.now()

      if (e.key === 'Enter') {
        // Minimum barcode length guard — ignore accidental Enter presses.
        if (bufferRef.current.length > 2) {
          onScanRef.current(bufferRef.current)
        }
        bufferRef.current = ''
        lastKeyTimeRef.current = 0
        return
      }

      // If too much time has elapsed since the last keystroke, the user is
      // probably typing manually — reset and start fresh.
      if (lastKeyTimeRef.current > 0 && now - lastKeyTimeRef.current > SCAN_THRESHOLD_MS) {
        bufferRef.current = ''
      }

      lastKeyTimeRef.current = now

      // Only accumulate printable single characters.
      if (e.key.length === 1) {
        bufferRef.current += e.key
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])
}
