'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import toast from 'react-hot-toast'
import AdminDashboardPanel from '@/components/admin/AdminDashboardPanel'
import AdminFeaturedProductsPanel from '@/components/admin/AdminFeaturedProductsPanel'
import AdminOrdersPanel from '@/components/admin/AdminOrdersPanel'
import AdminProductsPanel from '@/components/admin/AdminProductsPanel'
import AdminBillingPanel from '@/components/admin/AdminBillingPanel'
import AdminSettingsPanel from '@/components/admin/AdminSettingsPanel'
import AdminCouponsPanel from '@/components/admin/AdminCouponsPanel'
import AdminLoyaltyPanel from '@/components/admin/AdminLoyaltyPanel'
import AdminReturnsPanel from '@/components/admin/AdminReturnsPanel'

const navItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'featured', label: 'Homepage Featured Products' },
  { key: 'orders', label: 'Orders' },
  { key: 'products', label: 'Products' },
  { key: 'coupons', label: 'Coupons' },
  { key: 'loyalty', label: 'Loyalty' },
  { key: 'returns', label: 'Returns' },
  { key: 'billing', label: 'Billing' },
  { key: 'settings', label: 'Settings' },
]

const defaultDashboard = {
  totals: {
    revenue: 0,
    todayRevenue: 0,
    orders: 0,
    pendingOrders: 0,
  },
  ordersByStatus: [],
  lowStockProducts: [],
  topSellingProducts: [],
}

const defaultBilling = {
  taxEnabled: true,
  taxRate: 18,
  shippingEnabled: true,
  defaultShippingCost: 0,
}

const defaultSettings = {
  adminNotificationEmail: '',
  supportEmail: '',
  supportPhone: '',
  supportHours: '',
}

const defaultFeaturedProducts = {
  hero: [
    {
      slot: 1,
      imageUrl: '',
      tagline: '',
      title: '',
      subtitle: '',
      buttonText: '',
      buttonLink: '',
      isActive: true,
    },
    {
      slot: 2,
      imageUrl: '',
      tagline: '',
      title: '',
      subtitle: '',
      buttonText: '',
      buttonLink: '',
      isActive: true,
    },
  ],
}

const emptyProduct = {
  id: null,
  name: '',
  slug: '',
  price: '',
  originalPrice: '',
  brandName: '',
  category: 'men',
  badge: '',
  description: '',
  fabricCare: '',
  freeShipping: false,
  stockQuantity: '',
  images: [],
  variants: [],
}

const parseJson = async (res) => {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

const createFeaturedSlot = (slot) => ({
  slot,
  imageUrl: '',
  tagline: '',
  title: '',
  subtitle: '',
  buttonText: '',
  buttonLink: '',
  isActive: true,
})

const mapHeroSlotsToState = (hero = []) => ({
  hero: [1, 2].map((slot) => ({
    ...createFeaturedSlot(slot),
    ...(hero.find((item) => Number(item.slot) === slot) || {}),
  })),
})

export default function AdminPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState('dashboard')
  const [products, setProducts] = useState([])
  const [productForm, setProductForm] = useState(emptyProduct)
  const [productSearch, setProductSearch] = useState('')
  const [productSaving, setProductSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dashboard, setDashboard] = useState(defaultDashboard)
  const [orderGroups, setOrderGroups] = useState([])
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [savingOrderStatus, setSavingOrderStatus] = useState(false)
  const [billing, setBilling] = useState(defaultBilling)
  const [settings, setSettings] = useState(defaultSettings)
  const [featuredProducts, setFeaturedProducts] = useState(defaultFeaturedProducts)
  const [savingBilling, setSavingBilling] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [savingFeaturedProducts, setSavingFeaturedProducts] = useState(false)
  const [uploadingFeaturedSlot, setUploadingFeaturedSlot] = useState(null)

  const stockFromVariants = useMemo(
    () => (productForm.variants || []).reduce((sum, variant) => sum + Math.max(0, Number(variant.stock || 0)), 0),
    [productForm.variants]
  )

  const effectiveStock = useMemo(() => {
    if ((productForm.variants || []).length > 0) return stockFromVariants
    return Math.max(0, Number(productForm.stockQuantity || 0))
  }, [productForm.stockQuantity, productForm.variants, stockFromVariants])

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase()
    if (!query) return products
    return products.filter((product) => (
      [product.id, product.name, product.brandName, product.badge]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    ))
  }, [products, productSearch])

  const refreshData = async () => {
    const safeJson = async (res) => {
      try {
        return await parseJson(res)
      } catch {
        return null
      }
    }

    const [dashboardRes, productsRes, featuredRes, ordersRes, billingRes, settingsRes] = await Promise.all([
      fetch('/api/admin/dashboard').catch(() => null),
      fetch('/api/admin/products').catch(() => null),
      fetch('/api/admin/featured-products').catch(() => null),
      fetch('/api/admin/orders').catch(() => null),
      fetch('/api/admin/settings/billing').catch(() => null),
      fetch('/api/admin/settings/store').catch(() => null),
    ])

    const [dashboardData, productsData, featuredData, ordersData, billingData, settingsData] = await Promise.all([
      dashboardRes ? safeJson(dashboardRes) : null,
      productsRes ? safeJson(productsRes) : null,
      featuredRes ? safeJson(featuredRes) : null,
      ordersRes ? safeJson(ordersRes) : null,
      billingRes ? safeJson(billingRes) : null,
      settingsRes ? safeJson(settingsRes) : null,
    ])

    if (dashboardData) setDashboard({ ...defaultDashboard, ...dashboardData })
    if (productsData) setProducts(productsData.products || [])
    if (featuredData) setFeaturedProducts({ ...defaultFeaturedProducts, ...mapHeroSlotsToState(featuredData.hero || []) })
    if (ordersData) setOrderGroups(ordersData.groups || [])
    if (billingData) setBilling({ ...defaultBilling, ...billingData.settings })
    if (settingsData) setSettings({ ...defaultSettings, ...settingsData.settings })
  }

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const sessionRes = await fetch('/api/admin/session')
        if (!sessionRes.ok) {
          router.replace('/admin/login')
          return
        }
        await refreshData().catch(() => {
          toast.error('Some data failed to load — database may be unavailable')
        })
        setReady(true)
      } catch {
        toast.error('Failed to load admin')
      }
    }
    bootstrap()
  }, [router])

  const loadOrderDetail = async (orderId) => {
    setSelectedOrderId(orderId)
    setLoadingOrder(true)
    try {
      const data = await parseJson(await fetch(`/api/admin/orders/${orderId}`))
      setSelectedOrder(data.order || null)
    } catch (error) {
      toast.error(error.message || 'Failed to load order details')
    } finally {
      setLoadingOrder(false)
    }
  }

  const uploadImages = async (files) => {
    if (!files?.length) return
    setUploading(true)
    try {
      const urls = []
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
        const data = await parseJson(res)
        if (data.url) urls.push(data.url)
      }
      setProductForm((current) => ({ ...current, images: [...current.images, ...urls] }))
    } catch (error) {
      toast.error(error.message || 'Image upload failed')
    } finally {
      setUploading(false)
    }
  }

  const saveProduct = async () => {
    if (!productForm.name.trim()) return toast.error('Product name is required')
    if (!productForm.price) return toast.error('Product price is required')

    const payload = {
      ...productForm,
      price: Number(productForm.price || 0),
      originalPrice: productForm.originalPrice === '' ? null : Number(productForm.originalPrice || 0),
      stockQuantity: effectiveStock,
      variants: (productForm.variants || []).map((variant) => ({
        ...variant,
        size: String(variant.size || '').trim().toUpperCase(),
        price: variant.price === '' ? null : Number(variant.price || 0),
        stock: Math.max(0, Number(variant.stock || 0)),
      })),
    }

    setProductSaving(true)
    try {
      const endpoint = productForm.id ? `/api/admin/products/${productForm.id}` : '/api/admin/products'
      const method = productForm.id ? 'PUT' : 'POST'
      await parseJson(await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }))
      toast.success(productForm.id ? 'Product updated' : 'Product created')
      setProductForm(emptyProduct)
      await refreshData()
    } catch (error) {
      toast.error(error.message || 'Failed to save product')
    } finally {
      setProductSaving(false)
    }
  }

  const editProduct = async (productId) => {
    try {
      const data = await parseJson(await fetch(`/api/admin/products/${productId}`))
      setProductForm({
        ...emptyProduct,
        ...data.product,
        price: data.product?.price ?? '',
        originalPrice: data.product?.originalPrice ?? '',
        category: data.product?.category || 'men',
        stockQuantity: data.product?.stockQuantity ?? '',
        variants: (data.product?.variants || []).map((variant) => ({
          ...variant,
          price: variant.price ?? '',
          stock: Number(variant.stock || 0),
        })),
      })
      setTab('products')
    } catch (error) {
      toast.error(error.message || 'Failed to load product')
    }
  }

  const deleteProduct = async (productId) => {
    if (!window.confirm('Delete this product?')) return
    try {
      await parseJson(await fetch(`/api/admin/products/${productId}`, { method: 'DELETE' }))
      toast.success('Product deleted')
      if (productForm.id === productId) setProductForm(emptyProduct)
      await refreshData()
    } catch (error) {
      toast.error(error.message || 'Failed to delete product')
    }
  }

  const saveFeaturedProducts = async () => {
    setSavingFeaturedProducts(true)
    try {
      await parseJson(await fetch('/api/admin/featured-products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(featuredProducts),
      }))
      toast.success('Homepage featured products updated')
      await refreshData()
    } catch (error) {
      toast.error(error.message || 'Failed to save homepage featured products')
    } finally {
      setSavingFeaturedProducts(false)
    }
  }

  const uploadFeaturedImage = async (slot, file) => {
    if (!file) return

    setUploadingFeaturedSlot(slot)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = await parseJson(res)

      setFeaturedProducts((current) => ({
        ...current,
        hero: current.hero.map((item) => (
          item.slot === slot ? { ...item, imageUrl: data.url || '' } : item
        )),
      }))
    } catch (error) {
      toast.error(error.message || 'Featured image upload failed')
    } finally {
      setUploadingFeaturedSlot(null)
    }
  }

  const saveBilling = async () => {
    setSavingBilling(true)
    try {
      await parseJson(await fetch('/api/admin/settings/billing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...billing,
          taxRate: Number(billing.taxRate || 0),
          defaultShippingCost: Number(billing.defaultShippingCost || 0),
        }),
      }))
      toast.success('Billing settings updated')
      await refreshData()
    } catch (error) {
      toast.error(error.message || 'Failed to save billing settings')
    } finally {
      setSavingBilling(false)
    }
  }

  const saveSettings = async () => {
    setSavingSettings(true)
    try {
      await parseJson(await fetch('/api/admin/settings/store', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      }))
      toast.success('Settings updated')
      await refreshData()
    } catch (error) {
      toast.error(error.message || 'Failed to save settings')
    } finally {
      setSavingSettings(false)
    }
  }

  const updateSelectedOrderStatus = async (orderStatus) => {
    if (!selectedOrderId) return
    setSavingOrderStatus(true)
    try {
      await parseJson(await fetch(`/api/admin/orders/${selectedOrderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderStatus }),
      }))
      toast.success('Order status updated')
      await refreshData()
      await loadOrderDetail(selectedOrderId)
    } catch (error) {
      toast.error(error.message || 'Failed to update order')
    } finally {
      setSavingOrderStatus(false)
    }
  }

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.replace('/admin/login')
    router.refresh()
  }

  if (!ready) {
    return (
      <div className="admin-loading-screen">
        <div className="admin-loading-card">
          <div className="admin-loading-logo"><Logo showIcon={false} /></div>
          <p className="admin-loading-copy">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar-v2">
        <div className="admin-sidebar-brand">
          <Logo showIcon={false} href="/" />
          <p>Admin control panel</p>
        </div>

        <nav className="admin-sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`admin-sidebar-link${tab === item.key ? ' active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button type="button" className="admin-sidebar-link admin-sidebar-link-logout" onClick={logout}>
          <span>Logout</span>
        </button>
      </aside>

      <main className="admin-content">
        <header className="admin-topbar">
          <h1 className="admin-title">{navItems.find((item) => item.key === tab)?.label || 'Dashboard'}</h1>
        </header>

        {tab === 'dashboard' ? <AdminDashboardPanel dashboard={dashboard} /> : null}

        {tab === 'featured' ? (
          <AdminFeaturedProductsPanel
            featuredProducts={featuredProducts}
            setFeaturedProducts={setFeaturedProducts}
            savingFeaturedProducts={savingFeaturedProducts}
            uploadingFeaturedSlot={uploadingFeaturedSlot}
            onUploadFeaturedImage={uploadFeaturedImage}
            onSaveFeaturedProducts={saveFeaturedProducts}
          />
        ) : null}

        {tab === 'orders' ? (
          <AdminOrdersPanel
            orderGroups={orderGroups}
            selectedOrderId={selectedOrderId}
            selectedOrder={selectedOrder}
            loadingOrder={loadingOrder}
            savingOrderStatus={savingOrderStatus}
            onSelectOrder={loadOrderDetail}
            onUpdateOrderStatus={updateSelectedOrderStatus}
          />
        ) : null}

        {tab === 'products' ? (
          <AdminProductsPanel
            productForm={productForm}
            setProductForm={setProductForm}
            productSearch={productSearch}
            setProductSearch={setProductSearch}
            filteredProducts={filteredProducts}
            effectiveStock={effectiveStock}
            uploading={uploading}
            productSaving={productSaving}
            onUploadImages={uploadImages}
            onSaveProduct={saveProduct}
            onEditProduct={editProduct}
            onDeleteProduct={deleteProduct}
          />
        ) : null}

        {tab === 'billing' ? (
          <AdminBillingPanel
            billing={billing}
            setBilling={setBilling}
            savingBilling={savingBilling}
            onSaveBilling={saveBilling}
          />
        ) : null}

        {tab === 'coupons' ? <AdminCouponsPanel /> : null}

        {tab === 'loyalty' ? <AdminLoyaltyPanel /> : null}

        {tab === 'returns' ? <AdminReturnsPanel /> : null}

        {tab === 'settings' ? (
          <AdminSettingsPanel
            settings={settings}
            setSettings={setSettings}
            savingSettings={savingSettings}
            onSaveSettings={saveSettings}
          />
        ) : null}
      </main>
    </div>
  )
}
