import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setLoading(true);
    apiClient
      .get(`/products/${slug}`)
      .then(({ data }) => setProduct(data.product))
      .catch(() => setError('Product not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setMessage('');
    const result = await addToCart(product.id, quantity);
    setMessage(result.success ? 'Added to cart!' : result.message);
  };

  if (loading) return <div className="page container"><p className="page-loading">Loading...</p></div>;
  if (error || !product) return <div className="page container"><p className="alert alert-error">{error || 'Not found.'}</p></div>;

  return (
    <div className="page container product-detail">
      <div className="product-detail-image">
        <img src={product.imageUrl} alt={product.name} />
      </div>
      <div className="product-detail-info">
        {product.category && <span className="product-card-category">{product.category.name}</span>}
        <h1>{product.name}</h1>
        <p className="product-detail-price">{formatPrice(product.priceCents, product.currency)}</p>
        <p className="product-detail-description">{product.description}</p>
        <p className="product-detail-stock">
          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
        </p>

        {product.stock > 0 && (
          <div className="add-to-cart-row">
            <input
              type="number"
              min="1"
              max={product.stock}
              value={quantity}
              onChange={(e) => setQuantity(Math.min(product.stock, Math.max(1, Number(e.target.value))))}
            />
            <button className="btn btn-primary" onClick={handleAddToCart}>Add to cart</button>
          </div>
        )}
        {message && <p className="alert alert-info">{message}</p>}
      </div>
    </div>
  );
}
