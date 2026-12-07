import React from 'react';
import { Link } from 'react-router-dom';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.slug}`} className="product-card">
      <div className="product-card-image">
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
      </div>
      <div className="product-card-body">
        {product.category && <span className="product-card-category">{product.category.name}</span>}
        <h3>{product.name}</h3>
        <p className="product-card-price">{formatPrice(product.priceCents, product.currency)}</p>
        {product.stock === 0 && <span className="badge badge-out">Out of stock</span>}
      </div>
    </Link>
  );
}
