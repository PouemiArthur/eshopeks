import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function Cart() {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  if (cart.items.length === 0) {
    return (
      <div className="page container">
        <h1>Your cart</h1>
        <p>Your cart is empty. <Link to="/">Continue shopping</Link>.</p>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1>Your cart</h1>
      <div className="cart-list">
        {cart.items.map((item) => (
          <div className="cart-row" key={item.id}>
            <img src={item.product.imageUrl} alt={item.product.name} />
            <div className="cart-row-info">
              <Link to={`/products/${item.product.slug}`}>{item.product.name}</Link>
              <p>{formatPrice(item.product.priceCents, item.product.currency)} each</p>
            </div>
            <input
              type="number"
              min="1"
              max={item.product.stock}
              value={item.quantity}
              onChange={(e) => updateQuantity(item.id, Math.max(1, Number(e.target.value)))}
            />
            <p className="cart-row-subtotal">{formatPrice(item.subtotalCents, item.product.currency)}</p>
            <button className="btn btn-ghost" onClick={() => removeFromCart(item.id)}>Remove</button>
          </div>
        ))}
      </div>
      <div className="cart-summary">
        <p>Total: <strong>{formatPrice(cart.totalCents)}</strong></p>
        <button className="btn btn-primary" onClick={() => navigate('/checkout')}>Checkout</button>
      </div>
    </div>
  );
}
