import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">Shopfront</Link>
        <nav className="nav-links">
          <Link to="/">Catalog</Link>
          <Link to="/cart">Cart{itemCount > 0 ? ` (${itemCount})` : ''}</Link>
          {user && <Link to="/orders">My Orders</Link>}
          {isAdmin && <Link to="/admin/products">Admin</Link>}
        </nav>
        <div className="nav-auth">
          {user ? (
            <>
              <span className="nav-user">Hi, {user.fullName.split(' ')[0]}</span>
              <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-primary">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
