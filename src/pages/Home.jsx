import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import products from '../data/products.json'
import ProductCard from '../components/ProductCard.jsx'
import { BUSINESS } from '../utils/format.js'

const countBy = (fn) => products.filter(fn).length

const CATEGORY_CARDS = [
  {
    kicker: 'JDM',
    name: 'Engines',
    to: '/shop?category=Engines',
    className: 'catcard catcard--engines',
    count: countBy((p) => p.category === 'Engines'),
  },
  {
    kicker: 'JDM',
    name: 'Transmissions',
    to: '/shop?category=Transmissions',
    className: 'catcard catcard--trans',
    count: countBy((p) => p.category === 'Transmissions'),
  },
  {
    kicker: 'Shop',
    name: 'Parts',
    to: '/shop?category=Parts',
    className: 'catcard catcard--parts',
    count: countBy((p) => p.category === 'Parts'),
  },
  {
    kicker: 'By make',
    name: 'Nissan',
    to: '/shop?make=Nissan',
    className: 'catcard catcard--nissan',
    count: countBy((p) => p.brand === 'Nissan'),
  },
]

export default function Home() {
  const featured = products.filter((p) => p.featured).slice(0, 8)
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  const submitSearch = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop')
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content">
            <span className="hero__eyebrow">
              IMPORTED JDM ENGINES · TRANSMISSIONS · SHIPPED UK-WIDE
            </span>
            <h1 className="hero__title">
              Find the right{' '}
              <span className="hero__title-accent">JDM heart.</span>
            </h1>
            <p className="hero__sub">
              Imported engines and transmissions, inspected and tested before
              dispatch. Start with the part, then confirm the details that make
              it right for your vehicle.
            </p>

            <form className="hero__search" onSubmit={submitSearch} role="search">
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by model, engine code or SKU"
                aria-label="Search products"
              />
              <button type="submit" className="btn btn--primary btn--lg">
                Search
              </button>
            </form>

            <div className="hero__actions">
              <Link to="/shop" className="btn btn--primary btn--lg">
                Shop now
              </Link>
              <Link to="/shop" className="btn btn--ghost-light btn--lg">
                Browse categories
              </Link>
            </div>

            <ul className="hero__trust">
              <li>✓ 90-day warranty on every unit</li>
              <li>✓ Free delivery over £1,000</li>
              <li>✓ Fitment checked before you order</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="trustbar">
        <div className="container trustbar__grid">
          <div className="trustitem">
            <strong>Free UK delivery</strong>
            <span>On orders over £1,000</span>
          </div>
          <div className="trustitem">
            <strong>30-day returns</strong>
            <span>Defective and non-defective items</span>
          </div>
          <div className="trustitem">
            <strong>90-day warranty</strong>
            <span>On every engine and transmission</span>
          </div>
          <div className="trustitem">
            <strong>Fitment checks</strong>
            <span>Send your VIN before you order</span>
          </div>
        </div>
      </section>

      <section className="container section">
        <p className="sec-eyebrow">Explore the catalogue</p>
        <div className="section__head">
          <h2 className="section__title">Shop by category</h2>
          <Link to="/shop" className="section__link">
            All products ↗
          </Link>
        </div>
        <div className="cat-cards">
          {CATEGORY_CARDS.map((c) => (
            <Link key={c.name} to={c.to} className={c.className}>
              <span className="catcard__kicker">{c.kicker}</span>
              <span className="catcard__name">{c.name}</span>
              <span className="catcard__count">{c.count} products</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <p className="sec-eyebrow">New in</p>
        <div className="section__head">
          <h2 className="section__title">Recently added</h2>
          <Link to="/shop" className="section__link">
            View all ↗
          </Link>
        </div>
        <div className="product-grid">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="stats">
        <div className="container stats__grid">
          <div>
            <span className="stats__num">90 days</span>
            <span className="stats__label">Limited warranty from delivery</span>
          </div>
          <div>
            <span className="stats__num">30 days</span>
            <span className="stats__label">To return an item</span>
          </div>
          <div>
            <span className="stats__num">£1,000</span>
            <span className="stats__label">Free delivery over</span>
          </div>
          <div>
            <span className="stats__num">UK-wide</span>
            <span className="stats__label">Shipping across the UK</span>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="cta-band">
          <h2>Let’s get the fitment right</h2>
          <p>
            JDM and UK-market configurations can differ. Confirm compatibility
            using your VIN, model year and original engine or transmission code
            before placing an order — we’ll check the match with you first.
          </p>
          <div className="hero__actions" style={{ justifyContent: 'center' }}>
            <Link to="/contact" className="btn btn--primary btn--lg">
              Ask about fitment
            </Link>
            <a href={BUSINESS.phoneHref} className="btn btn--ghost-light btn--lg">
              Call {BUSINESS.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
