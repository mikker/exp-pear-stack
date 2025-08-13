import { Store, useStore as useTanstackStore } from '@tanstack/react-store'

export const store = new Store({
  currentRoom: null,
  rooms: []
})

export function useStore(cb) {
  return useTanstackStore(store, cb)
}
