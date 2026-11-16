import type { BuyLink } from '@/types/book'

/** Super complex heavy function to generate buying links */
export function buyLinks(title: string): BuyLink[] {
  const q = encodeURIComponent(title)
  return [
    { label: 'Amazon', href: `https://www.amazon.com/s?k=${q}&i=stripbooks` },
    { label: 'iBooks', href: `https://books.apple.com/us/search?term=${q}` },
    { label: 'Play Store', href: `https://play.google.com/store/search?q=${q}&c=books` },
  ]
}
