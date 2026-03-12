import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const normalizeWishlistItem = (product = {}) => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  brand: product.brand,
  price: product.price,
  originalPrice: product.originalPrice || null,
  image: product.image || null,
  defaultVariantId: product.defaultVariantId || product.variantId || null,
  defaultVariantSize: product.defaultVariantSize || product.variant?.size || null,
})

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product) => {
        if (!product?.id) return
        const exists = get().items.some((item) => item.id === product.id)
        if (exists) return
        set((state) => ({ items: [...state.items, normalizeWishlistItem(product)] }))
      },

      removeItem: (productId) => {
        set((state) => ({ items: state.items.filter((item) => item.id !== productId) }))
      },

      toggleItem: (product) => {
        if (!product?.id) return false
        const exists = get().items.some((item) => item.id === product.id)
        if (exists) {
          get().removeItem(product.id)
          return false
        }
        get().addItem(product)
        return true
      },

      hasItem: (productId) => get().items.some((item) => item.id === productId),
      clearWishlist: () => set({ items: [] }),
    }),
    { name: 'dripdrop-wishlist', version: 1 }
  )
)
