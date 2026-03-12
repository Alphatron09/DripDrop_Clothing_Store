import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { query } from '@/lib/db'

export async function POST(request) {
  try {
    const user = getUserFromRequest(request)

    const { order } = await request.json()
    if (!order) return NextResponse.json({ error: 'Order required' }, { status: 400 })

    // Verify the requester owns this order
    const orderNumber = order.order_number || order.orderNumber
    if (!orderNumber) return NextResponse.json({ error: 'Order number required' }, { status: 400 })

    const ownerCheck = await query(
      `SELECT id FROM orders
       WHERE order_number = $1
         AND (user_id = $2 OR LOWER(guest_email) = $3)
       LIMIT 1`,
      [
        orderNumber,
        user?.user_id || null,
        user?.email?.toLowerCase() || order.address?.email?.toLowerCase() || '',
      ]
    )
    if (!ownerCheck.rows.length) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const PDFDocument = (await import('pdfkit')).default
    const chunks = []
    const doc = new PDFDocument({ margin: 50, size: 'A4' })
    doc.on('data', chunk => chunks.push(chunk))

    const toRupees = (n) => Math.round(Number(n || 0) / 100)

    await new Promise((resolve, reject) => {
      doc.on('end', resolve)
      doc.on('error', reject)

      const accent = '#D42027'
      const dark = '#0A0A0B'

      doc.rect(0, 0, 595, 110).fill(dark)
      doc.fill(accent).fontSize(26).font('Helvetica-Bold').text('Drip Drop', 50, 36)
      doc.fill('#EDEDED').fontSize(9).font('Helvetica').text('LUXURY FASHION', 50, 68)
      doc.fill('#EDEDED').fontSize(20).font('Helvetica-Bold').text('INVOICE', 400, 38, { align: 'right', width: 145 })
      doc.fill(accent).fontSize(10).text(`#${order.order_number || order.orderNumber}`, 400, 65, { align: 'right', width: 145 })

      doc.fill(dark).fontSize(9).font('Helvetica')
        .text(`Date: ${new Date(order.created_at || order.createdAt).toLocaleDateString('en-IN')}`, 50, 130)
        .text('Payment: ONLINE', 50, 146)
        .text('Status: PAID', 50, 162)

      const addr = order.address_snapshot || order.address || {}
      doc.fill(accent).fontSize(9).font('Helvetica-Bold').text('BILL TO', 380, 130)
      doc.fill(dark).font('Helvetica')
        .text(`${addr.firstName || ''} ${addr.lastName || ''}`, 380, 146)
        .text(addr.line1 || '', 380, 160)
        .text(`${addr.city || ''}, ${addr.state || ''} ${addr.pincode || ''}`, 380, 174)
        .text(addr.phone || '', 380, 188)

      doc.moveTo(50, 210).lineTo(545, 210).strokeColor('#E5E5E5').stroke()

      doc.fill(dark).font('Helvetica-Bold').fontSize(9)
        .text('ITEM', 50, 225).text('QTY', 350, 225).text('PRICE', 450, 225, { align: 'right', width: 95 })
      doc.moveTo(50, 238).lineTo(545, 238).stroke()

      let y = 252
      const items = order.items || []
      items.forEach(item => {
        const name = item.name || item.product_name || 'Item'
        const brand = item.brand || item.brand_name || ''
        const size = item.variant?.size || item.size
        const price = item.price != null ? item.price : toRupees(item.unit_price)

        doc.fill(dark).font('Helvetica').fontSize(9)
          .text(`${brand} - ${name}`, 50, y, { width: 280 })
        if (size) doc.fill('#888').fontSize(8).text(`Size: ${size}`, 50, y + 13)
        doc.fill(dark).fontSize(9).text(item.quantity, 350, y)
          .text(`Rs.${(price * item.quantity).toLocaleString('en-IN')}`, 450, y, { align: 'right', width: 95 })
        y += 36
      })

      doc.moveTo(50, y + 10).lineTo(545, y + 10).stroke()
      y += 24

      const fmt = n => `Rs.${toRupees(n).toLocaleString('en-IN')}`
      doc.fill('#555').fontSize(9)
        .text('Subtotal', 350, y).text(fmt(order.subtotal || 0), 450, y, { align: 'right', width: 95 })
      y += 16
      if (order.discount > 0) {
        doc.fill('green').text('Discount', 350, y).text(`-${fmt(order.discount)}`, 450, y, { align: 'right', width: 95 })
        y += 16
      }
      doc.fill('#555').text('GST (18%)', 350, y).text(fmt(order.gst || 0), 450, y, { align: 'right', width: 95 })
      y += 16
      doc.moveTo(350, y).lineTo(545, y).stroke()
      y += 10
      doc.fill(dark).font('Helvetica-Bold').fontSize(11)
        .text('TOTAL', 350, y).text(fmt(order.total || 0), 450, y, { align: 'right', width: 95 })

      doc.fill('#aaa').font('Helvetica').fontSize(8)
        .text('Thank you for shopping with Drip Drop. Returns accepted within 7 days.', 50, 760, { align: 'center', width: 495 })

      doc.end()
    })

    const pdfBuffer = Buffer.concat(chunks)
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="dripdrop-invoice-${order.order_number || order.orderNumber}.pdf"`,
      },
    })
  } catch (err) {
    console.error('Invoice error:', err)
    return NextResponse.json({ error: 'Invoice generation failed' }, { status: 500 })
  }
}
