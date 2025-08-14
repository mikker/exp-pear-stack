import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import crypto from 'hypercore-crypto'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
//
// A-Z, a-z, 0-9, _ and - (NanoID default alphabet, 64 chars)
const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export function nanoid(size = 21) {
  const bytes = crypto.randomBytes(size)
  let id = ''
  for (let i = 0; i < size; i++) {
    id += ALPHABET[bytes[i] & 63] // 63 = 0b00111111 to get index in 0..63
  }
  return id
}
