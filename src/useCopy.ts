import { useState } from 'react'

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(id)
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1800)
    } catch {
      window.prompt('Copy this:', text)
    }
  }
  return { copied, copy }
}
