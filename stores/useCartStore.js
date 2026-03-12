import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const sanitizePersistedCartItems = (items) => {
  if (!Array.isArray(items)) return []
  return items
    .filter((item) => item && item.id && item.name && Number.isFinite(Number(item.price)))
    .map((item) => ({
      key: item.key || `${item.id}-${item?.variant?.size || ''}-${item?.variant?.color || ''}`,
      id: item.id,
      name: item.name,
      brand: item.brand || '',
      price: Number(item.price || 0),
      originalPrice: Number(item.originalPrice || 0) || null,
      image: item.image || null,
      variant: item.variant || {},
      quantity: Math.max(1, Math.min(Number(item.quantity || 1), 10)),
    }))
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      coupon: null,
      discount: 0,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

      addItem: (product, variant = {}) => {
        const { items } = get()
        const key = `${product.id}-${variant.size || ''}-${variant.color || ''}`
        const existing = items.find((i) => i.key === key)
        if (existing) {
          set({ items: items.map((i) => i.key === key ? { ...i, quantity: Math.min(i.quantity + 1, 10) } : i) })
        } else {
          set({
            items: [...items, {
              key,
              id: product.id,
              name: product.name,
              brand: product.brand,
              price: product.price,
              originalPrice: product.originalPrice,
              image: product.image,
              variant,
              quantity: 1,
            }],
          })
        }
      },

      removeItem: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),

      updateQuantity: (key, qty) => {
        if (qty < 1) { get().removeItem(key); return }
        set((s) => ({ items: s.items.map((i) => i.key === key ? { ...i, quantity: Math.min(qty, 10) } : i) }))
      },

      clearCart: () => set({ items: [], coupon: null, discount: 0 }),

      applyCoupon: async (code) => {
        try {
          const subtotal = get().getSubtotal()
          const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, subtotal }),
          })
          const data = await res.json()
          if (data.valid) {
            set({ coupon: data.code, discount: data.discount })
            return { success: true, message: data.message }
          }
          return { success: false, message: data.message || 'Invalid coupon code' }
        } catch {
          return { success: false, message: 'Failed to validate coupon' }
        }
      },

      removeCoupon: () => set({ coupon: null, discount: 0 }),

      getSubtotal: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      getDiscountAmount: () => get().getSubtotal() * get().discount,
      getCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      lastActiveAt: Date.now(),
      touchLastActive: () => set({ lastActiveAt: Date.now() }),
    }),
    {
      name: 'dripdrop-cart',
      version: 2,
      partialize: (state) => ({
        items: state.items,
        coupon: state.coupon,
        discount: state.discount,
        lastActiveAt: state.lastActiveAt,
      }),
      migrate: (persistedState, version) => {
        const safeState = typeof persistedState === 'object' && persistedState ? persistedState : {}

        if (version < 2) {
          return {
            ...safeState,
            items: [],
            isOpen: false,
            coupon: null,
            discount: 0,
          }
        }

        return {
          ...safeState,
          items: sanitizePersistedCartItems(safeState.items),
          isOpen: false,
          coupon: safeState.coupon || null,
          discount: Number(safeState.discount || 0),
        }
      },
    }
  )
)
