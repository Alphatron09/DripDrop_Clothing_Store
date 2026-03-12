import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const MAX_ITEMS = 12

export const useRecentlyViewedStore = create(
  persist(
    (set, get) => ({
      items: [],

      addProduct: (product) => {
        if (!product?.id) return
        const entry = {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          originalPrice: product.originalPrice || null,
          brand: product.brand || '',
          image: product.image || product.images?.[0] || null,
          badge: product.badge || null,
        }
        set((state) => {
          const filtered = state.items.filter((item) => item.id !== product.id)
          return { items: [entry, ...filtered].slice(0, MAX_ITEMS) }
        })
      },

      getItems: () => get().items,
      clear: () => set({ items: [] }),
    }),
    {
      name: 'dripdrop-recently-viewed',
      version: 1,
      partialize: (state) => ({ items: state.items }),
    }
  )
)
