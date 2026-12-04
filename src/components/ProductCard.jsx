import { Link } from 'react-router-dom'
import Thumbnail from './Thumbnail.jsx'
import StarRating from './StarRating.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { formatPrice } from '../utils/format.js'

export default function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const onSale = product.oldPrice && product.oldPrice > product.price
  const outOfStock = product.stock <= 0

  const handleAdd = () => {
    addToCart(product, 1)
    showToast({
      title: 'Added to basket',
      description: product.name,
      actionLabel: 'View basket →',
      actionTo: '/cart',
    })
  }

  return (
    <article className="card">
      <Link to={`/product/${product.id}`} className="card__media">
        <Thumbnail product={product} className="card__image" />
        {onSale && <span className="badge badge--sale">Sale</span>}
      </Link>

      <div className="card__body">
        <span className="card__sku">SKU {product.sku}</span>
        <h3 className="card__title">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="card__rating">
          <StarRating rating={product.rating || 0} showValue={false} />
          <span>
            {product.rating > 0 ? product.rating.toFixed(1) : 'No reviews yet'}
          </span>
        </div>

        <span className={`card__stock ${outOfStock ? 'card__stock--out' : ''}`}>
          {outOfStock ? 'Out of stock' : 'In stock'}
        </span>

        <div className="price">
          <span className="price__now">{formatPrice(product.price)}</span>
          {onSale && (
            <span className="price__old">{formatPrice(product.oldPrice)}</span>
          )}
        </div>

        <div className="card__actions">
          <button
            className="btn btn--dark"
            onClick={handleAdd}
            disabled={outOfStock}
          >
            {outOfStock ? 'Sold out' : 'Add to cart'}
          </button>
          <Link to={`/product/${product.id}`} className="btn btn--soft">
            View
          </Link>
        </div>
      </div>
    </article>
  )
}
