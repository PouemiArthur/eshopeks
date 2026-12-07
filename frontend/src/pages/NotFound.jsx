import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page container">
      <h1>404</h1>
      <p>That page doesn't exist. <Link to="/">Go back home</Link>.</p>
    </div>
  );
}
