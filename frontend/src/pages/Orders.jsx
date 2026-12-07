import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client.js';

function formatPrice(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/orders')
      .then(({ data }) => setOrders(data.orders))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page container"><p className="page-loading">Loading...</p></div>;

  return (
    <div className="page container">
      <h1>My orders</h1>
      {orders.length === 0 ? (
        <p>You haven't placed any orders yet. <Link to="/">Start shopping</Link>.</p>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <Link to={`/orders/${order.id}`} className="order-card" key={order.id}>
              <div>
                <p className="order-card-id">Order #{order.id.slice(0, 8)}</p>
                <p className="order-card-date">{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <span className={`badge badge-${order.status}`}>{order.status}</span>
                <p>{formatPrice(order.totalCents, order.currency)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
