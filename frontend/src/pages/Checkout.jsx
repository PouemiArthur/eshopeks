import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient, extractErrorMessage } from '../api/client.js';
import { useCart } from '../context/CartContext.jsx';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function Checkout() {
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();
  const [shippingName, setShippingName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/orders/checkout', { shippingName, shippingAddress });
      await refreshCart();
      navigate(`/orders/${data.order.id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Checkout failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="page container">
        <h1>Checkout</h1>
        <p>Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1>Checkout</h1>
      <div className="checkout-layout">
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Full name
            <input type="text" required value={shippingName} onChange={(e) => setShippingName(e.target.value)} />
          </label>
          <label>
            Shipping address
            <textarea
              required
              rows={4}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
            />
          </label>
          {error && <p className="alert alert-error">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Placing order...' : `Place order (${formatPrice(cart.totalCents)})`}
          </button>
        </form>

        <div className="order-summary">
          <h2>Order summary</h2>
          {cart.items.map((item) => (
            <div className="order-summary-row" key={item.id}>
              <span>{item.product.name} × {item.quantity}</span>
              <span>{formatPrice(item.subtotalCents, item.product.currency)}</span>
            </div>
          ))}
          <div className="order-summary-row order-summary-total">
            <span>Total</span>
            <span>{formatPrice(cart.totalCents)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
