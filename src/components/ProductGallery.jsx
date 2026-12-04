import { useState } from 'react'
import Thumbnail from './Thumbnail.jsx'
import { getProductImages } from '../utils/images.js'

export default function ProductGallery({ product, onSale }) {
  const images = getProductImages(product)
  const [selected, setSelected] = useState(0)
  const hasMultiple = images.length > 1
  const hasImage = images.length > 0

  const [zoom, setZoom] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })

  // Track the cursor as a percentage of the image so we can zoom toward it.
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100))
    setPos({ x, y })
  }

  return (
    <div className="gallery">
      <div
        className={`detail__media gallery__main ${hasImage ? 'is-zoomable' : ''} ${
          zoom ? 'is-zooming' : ''
        }`}
        onMouseEnter={hasImage ? () => setZoom(true) : undefined}
        onMouseLeave={
          hasImage
            ? () => {
                setZoom(false)
                setPos({ x: 50, y: 50 })
              }
            : undefined
        }
        onMouseMove={hasImage && zoom ? onMove : undefined}
        style={zoom ? { '--zx': `${pos.x}%`, '--zy': `${pos.y}%` } : undefined}
      >
        <Thumbnail product={product} src={images[selected]} className="detail__image" />
        {hasImage && (
          <span className="gallery__zoom-hint" aria-hidden="true">
            🔍
          </span>
        )}
        {onSale && <span className="badge badge--sale">Sale</span>}
      </div>

      {hasMultiple && (
        <div className="gallery__thumbs" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === selected}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              className={`gallery__thumb ${i === selected ? 'is-active' : ''}`}
              onClick={() => setSelected(i)}
              onMouseEnter={() => setSelected(i)}
            >
              <Thumbnail product={product} src={img} className="gallery__thumb-img" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
