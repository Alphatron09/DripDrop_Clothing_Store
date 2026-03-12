const CLOUDINARY_HOST = 'res.cloudinary.com'

export function getOptimizedImageUrl(url, { width, height } = {}) {
  if (!url || typeof url !== 'string') return url
  if (!url.includes(CLOUDINARY_HOST) || !url.includes('/upload/')) return url

  const transforms = ['f_auto', 'q_auto:good']

  if (width) transforms.push(`w_${Math.max(1, Math.round(width))}`)
  if (height) transforms.push(`h_${Math.max(1, Math.round(height))}`)

  if (width && height) {
    transforms.push('c_fill', 'g_auto')
  } else {
    transforms.push('c_limit')
  }

  return url.replace('/upload/', `/upload/${transforms.join(',')}/`)
}
