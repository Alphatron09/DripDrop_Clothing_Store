import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const categoryTree = [
  { name: 'Men', children: ['Tops', 'Bottoms', 'Outerwear', 'Footwear', 'Accessories'] },
  { name: 'Women', children: ['Tops', 'Bottoms', 'Outerwear', 'Footwear', 'Accessories'] },
  { name: 'Streetwear', children: ['Hoodies', 'Tees', 'Sweats', 'Cargo', 'Sneakers'] },
  { name: 'Luxury', children: ['Bags', 'Outerwear', 'Footwear', 'Accessories'] },
]

const brands = [
  'Fear of God',
  'Off-White',
  'Amiri',
  'Rick Owens',
  'Balenciaga',
  'Stone Island',
  'Givenchy',
  'Jacquemus',
  'Maison Margiela',
  'Bottega Veneta',
]

const tickerItems = [
  'Ralph Lauren',
  'Lacoste',
  'Zara',
  'H&M',
  'Tommy Hilfiger',
  'Calvin Klein',
  'Uniqlo',
  "Levi's",
  'Nike',
  'Adidas',
  'Puma',
  'Reebok',
  'Guess',
  'Diesel',
  'Pepe Jeans',
  'Superdry',
  'Mango',
  'Massimo Dutti',
  'Hollister',
  'Abercrombie & Fitch',
  'American Eagle',
  'Gant',
  'Hugo Boss',
  'Armani Exchange',
  'GAP',
  'Marks & Spencer',
]

const lookbookItems = [
  { title: 'Urban Monochrome', subtitle: '4 pieces | From Rs.12,000' },
  { title: 'Golden Hour Luxe', subtitle: '3 pieces | From Rs.18,500' },
  { title: 'Midnight Street', subtitle: '5 pieces | From Rs.8,999' },
]

const ensureCategory = async (name, parentId = null, sortOrder = 0) => {
  const slug = slugify(name)
  const res = await pool.query(
    `INSERT INTO categories (name, slug, parent_id, sort_order, is_active)
     VALUES ($1,$2,$3,$4,true)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [name, slug, parentId, sortOrder]
  )
  return res.rows[0].id
}

const ensureBrand = async (name, sortOrder = 0) => {
  const slug = slugify(name)
  await pool.query(
    `INSERT INTO brands (name, slug, sort_order, is_active)
     VALUES ($1,$2,$3,true)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name`,
    [name, slug, sortOrder]
  )
}

const ensureAdmin = async () => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) return
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email])
  if (existing.rows.length) return
  const hash = await bcrypt.hash(password, 10)
  await pool.query(
    'INSERT INTO users (email, password, role) VALUES ($1,$2,$3)',
    [email, hash, 'admin']
  )
}

const ensureTicker = async () => {
  const existing = await pool.query("SELECT id FROM banners WHERE position = 'ticker'")
  if (existing.rows.length) return
  for (let i = 0; i < tickerItems.length; i += 1) {
    await pool.query(
      `INSERT INTO banners (title, position, sort_order, is_active)
       VALUES ($1,'ticker',$2,true)`,
      [tickerItems[i], i]
    )
  }
}

const ensureLookbook = async () => {
  const existing = await pool.query("SELECT id FROM banners WHERE position = 'lookbook'")
  if (existing.rows.length) return
  for (let i = 0; i < lookbookItems.length; i += 1) {
    const item = lookbookItems[i]
    await pool.query(
      `INSERT INTO banners (title, subtitle, position, sort_order, is_active)
       VALUES ($1,$2,'lookbook',$3,true)`,
      [item.title, item.subtitle, i]
    )
  }
}

const run = async () => {
  try {
    for (let i = 0; i < categoryTree.length; i += 1) {
      const parent = categoryTree[i]
      const parentId = await ensureCategory(parent.name, null, i)
      for (let j = 0; j < parent.children.length; j += 1) {
        await ensureCategory(parent.children[j], parentId, j)
      }
    }

    for (let i = 0; i < brands.length; i += 1) {
      await ensureBrand(brands[i], i)
    }

    await ensureAdmin()
    await ensureTicker()
    await ensureLookbook()
    console.log('Seed complete')
  } catch (err) {
    console.error('Seed failed', err)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

run()
