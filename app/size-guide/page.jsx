import StorefrontShell from '@/components/StorefrontShell'
import Breadcrumb from '@/components/Breadcrumb'

export const metadata = {
  title: 'Size Guide',
  description: 'Find your perfect fit with our detailed size chart for tops, bottoms, and footwear.',
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

const topsSizes = [
  { size: 'XS', chest: '34-36', shoulder: '15', length: '26' },
  { size: 'S', chest: '36-38', shoulder: '16', length: '27' },
  { size: 'M', chest: '38-40', shoulder: '17', length: '28' },
  { size: 'L', chest: '40-42', shoulder: '18', length: '29' },
  { size: 'XL', chest: '42-44', shoulder: '19', length: '30' },
  { size: 'XXL', chest: '44-46', shoulder: '20', length: '31' },
]

const bottomsSizes = [
  { size: '28', waist: '28', hip: '36', length: '40' },
  { size: '30', waist: '30', hip: '38', length: '40' },
  { size: '32', waist: '32', hip: '40', length: '41' },
  { size: '34', waist: '34', hip: '42', length: '41' },
  { size: '36', waist: '36', hip: '44', length: '42' },
  { size: '38', waist: '38', hip: '46', length: '42' },
]

const footwearSizes = [
  { size: 'UK 6', eu: '39', us: '7', foot: '24.5' },
  { size: 'UK 7', eu: '40', us: '8', foot: '25.5' },
  { size: 'UK 8', eu: '41', us: '9', foot: '26' },
  { size: 'UK 9', eu: '42', us: '10', foot: '27' },
  { size: 'UK 10', eu: '43', us: '11', foot: '27.5' },
  { size: 'UK 11', eu: '44', us: '12', foot: '28.5' },
]

export default function SizeGuidePage() {
  const breadcrumbs = [
    { label: 'Home', href: `${appUrl}/` },
    { label: 'Shop', href: `${appUrl}/shop` },
    { label: 'Size Guide' },
  ]

  return (
    <StorefrontShell>
      <Breadcrumb items={breadcrumbs} />
      <div className="size-guide-page">
        <h1>Size Guide</h1>
        <p className="size-guide-intro">All measurements are in inches unless stated otherwise. For the best fit, measure over undergarments.</p>

        <div className="size-guide-section">
          <h2>Tops (T-shirts, Shirts, Jackets)</h2>
          <p>Measure chest around the fullest part, shoulder seam to seam, and length from highest shoulder point to hem.</p>
          <table className="size-guide-table">
            <thead>
              <tr>
                <th>Size</th>
                <th>Chest (in)</th>
                <th>Shoulder (in)</th>
                <th>Length (in)</th>
              </tr>
            </thead>
            <tbody>
              {topsSizes.map((row) => (
                <tr key={row.size}>
                  <td>{row.size}</td>
                  <td>{row.chest}</td>
                  <td>{row.shoulder}</td>
                  <td>{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="size-guide-section">
          <h2>Bottoms (Jeans, Trousers, Joggers)</h2>
          <p>Measure waist at your natural waistline, hips at the widest point, and inseam from crotch to ankle.</p>
          <table className="size-guide-table">
            <thead>
              <tr>
                <th>Size</th>
                <th>Waist (in)</th>
                <th>Hip (in)</th>
                <th>Length (in)</th>
              </tr>
            </thead>
            <tbody>
              {bottomsSizes.map((row) => (
                <tr key={row.size}>
                  <td>{row.size}</td>
                  <td>{row.waist}</td>
                  <td>{row.hip}</td>
                  <td>{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="size-guide-section">
          <h2>Footwear</h2>
          <p>Measure foot length from heel to longest toe. If between sizes, size up for comfort.</p>
          <table className="size-guide-table">
            <thead>
              <tr>
                <th>UK Size</th>
                <th>EU</th>
                <th>US</th>
                <th>Foot Length (cm)</th>
              </tr>
            </thead>
            <tbody>
              {footwearSizes.map((row) => (
                <tr key={row.size}>
                  <td>{row.size}</td>
                  <td>{row.eu}</td>
                  <td>{row.us}</td>
                  <td>{row.foot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StorefrontShell>
  )
}
