import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import products from '../data/products.json'
import ProductGallery from '../components/ProductGallery.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import {
  formatPrice,
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
  BUSINESS,
} from '../utils/format.js'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [tab, setTab] = useState('details')

  const product = products.find((p) => p.id === id)

  if (!product) {
    return (
      <div className="container section empty">
        <h1 className="page-title">Product not found</h1>
        <p>The product you’re looking for isn’t available.</p>
        <Link to="/shop" className="btn btn--primary">
          Back to shop
        </Link>
      </div>
    )
  }

  const onSale = product.oldPrice && product.oldPrice > product.price
  const outOfStock = product.stock <= 0
  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4)
  const descParagraphs = String(product.description || product.shortDescription || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

  const handleAdd = () => {
    addToCart(product, quantity)
    showToast({
      title: 'Added to basket',
      description: quantity > 1 ? `${quantity} × ${product.name}` : product.name,
      actionLabel: 'View basket →',
      actionTo: '/cart',
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="container section">
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="breadcrumb__current">{product.name}</span>
      </nav>

      <div className="detail">
        <ProductGallery product={product} onSale={onSale} />

        <div className="detail__info">
          <h1 className="detail__title">{product.name}</h1>

          <div className="detail__badges">
            <span className="pill pill--sku">SKU {product.sku}</span>
            <span className={`pill ${outOfStock ? 'pill--out' : 'pill--in'}`}>
              {outOfStock ? 'Out of stock' : 'In stock'}
            </span>
          </div>

          <div className="price price--lg">
            <span className="price__now">{formatPrice(product.price)}</span>
            {onSale && (
              <span className="price__old">{formatPrice(product.oldPrice)}</span>
            )}
          </div>

          {product.shortDescription && (
            <p className="detail__desc">{product.shortDescription}</p>
          )}

          {!outOfStock && product.stock <= 5 && (
            <p className="detail__lowstock">Only {product.stock} left in stock</p>
          )}

          <div className="detail__buy">
            <label className="qty">
              <span className="qty__label">Qty</span>
              <select
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={outOfStock}
              >
                {Array.from({ length: Math.min(product.stock, 10) || 1 }, (_, i) => i + 1).map(
                  (n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ),
                )}
              </select>
            </label>
            <button
              className="btn btn--primary btn--lg detail__add"
              onClick={handleAdd}
              disabled={outOfStock}
            >
              {added ? '✓ Added to basket' : outOfStock ? 'Out of stock' : 'Add to basket'}
            </button>
          </div>

          {!outOfStock && (
            <button
              className="btn btn--soft btn--lg btn--block detail__buynow"
              onClick={() => {
                addToCart(product, quantity)
                navigate('/cart')
              }}
            >
              Buy now
            </button>
          )}

          <div className="secure-box">
            <span className="secure-box__head">🔒 Secure checkout · We accept</span>
            <span className="pay-cards">
              <span className="pay-card">VISA</span>
              <span className="pay-card">Mastercard</span>
              <span className="pay-card">Amex</span>
            </span>
          </div>

          <div className="fitment-box">
            <h3 className="fitment-box__title">⚙️ Confirm fitment before ordering</h3>
            <p>
              JDM and UK-market configurations can differ in ECU, wiring, sensors
              and mounts. Compare the code stamped on your original unit before
              ordering.
            </p>
            <Link to="/contact" className="fitment-box__link">
              Send us your VIN for a fitment check →
            </Link>
          </div>

          <div className="ship-note">
            🚚 Free UK delivery on orders over {formatPrice(FREE_DELIVERY_THRESHOLD)}{' '}
            — otherwise a flat {formatPrice(DELIVERY_FEE)}.{' '}
            <Link to="/delivery">Shipping policy</Link>.
          </div>
          <div className="ship-note">
            ↩️ Returns accepted within {BUSINESS.returnsWindowDays} days, and a
            90-day warranty on every engine and transmission.{' '}
            <Link to="/returns">Returns policy</Link>.
          </div>
        </div>
      </div>

      <div className="ptabs">
        <div className="ptabs__nav" role="tablist" aria-label="Product information">
          {[
            ['details', 'Details'],
            ['specs', 'Specification'],
            ['shipping', 'Shipping & returns'],
            ['fitment', 'Fitment'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`ptabs__tab ${tab === key ? 'is-active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="ptabs__panel">
          {tab === 'details' && (
            <div className="legal">
              {descParagraphs.length > 0 ? (
                descParagraphs.map((t, i) => <p key={i}>{t}</p>)
              ) : (
                <p>{product.name}.</p>
              )}
            </div>
          )}

          {tab === 'specs' && (
            <dl className="specs__list">
              {Object.entries(product.specs || {}).map(([key, value]) => (
                <div key={key} className="specs__row">
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {tab === 'shipping' && (
            <div className="legal">
              <p>
                We deliver across mainland UK. Delivery is{' '}
                <strong>free on orders over {formatPrice(FREE_DELIVERY_THRESHOLD)}</strong>,
                otherwise a flat {formatPrice(DELIVERY_FEE)} per order. You can also
                collect in person — see our{' '}
                <Link to="/delivery">Shipping &amp; delivery</Link> policy.
              </p>
              <p>
                Returns are accepted within{' '}
                <strong>{BUSINESS.returnsWindowDays} days</strong> of delivery. Every
                engine and transmission carries a <strong>90-day warranty</strong>.
                See our <Link to="/returns">Returns &amp; refunds</Link> and{' '}
                <Link to="/warranty">Warranty</Link> policies.
              </p>
            </div>
          )}

          {tab === 'fitment' && (
            <div className="legal">
              <p>
                JDM and UK-market configurations can differ in ECU, wiring, sensors,
                mounts and final-drive ratios. Before ordering, compare the code
                stamped on your original engine or transmission with this unit.
              </p>
              <p>
                Send us your 17-character VIN and the original unit code and we’ll
                confirm the match with you before you order.{' '}
                <Link to="/contact">Ask about fitment</Link> or call{' '}
                <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>.
              </p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <h2 className="section__title">Related products</h2>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
