import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiClient } from '../api/client.js';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => setError('Order not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page container"><p className="page-loading">Loading...</p></div>;
  if (error || !order) return <div className="page container"><p className="alert alert-error">{error}</p></div>;

  return (
    <div className="page container">
      <h1>Order #{order.id.slice(0, 8)}</h1>
      <p><span className={`badge badge-${order.status}`}>{order.status}</span></p>
      <p>Placed on {new Date(order.createdAt).toLocaleString()}</p>

      <h2>Shipping to</h2>
      <p>{order.shippingName}<br />{order.shippingAddress}</p>

      <h2>Items</h2>
      <div className="order-summary">
        {order.items.map((item, idx) => (
          <div className="order-summary-row" key={idx}>
            <span>{item.productName} × {item.quantity}</span>
            <span>{formatPrice(item.unitPriceCents * item.quantity, order.currency)}</span>
          </div>
        ))}
        <div className="order-summary-row order-summary-total">
          <span>Total</span>
          <span>{formatPrice(order.totalCents, order.currency)}</span>
        </div>
      </div>
    </div>
  );
}
