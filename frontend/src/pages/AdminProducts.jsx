import React, { useEffect, useState } from 'react';
import { apiClient, extractErrorMessage } from '../api/client.js';

const emptyForm = {
  name: '', slug: '', description: '', priceCents: '', stock: '', imageUrl: '', categoryId: '',
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = () => {
    apiClient.get('/products', { params: { limit: 50 } }).then(({ data }) => setProducts(data.products));
  };

  useEffect(() => {
    loadProducts();
    apiClient.get('/categories').then(({ data }) => setCategories(data.categories));
  }, []);

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiClient.post('/products', {
        name: form.name,
        slug: form.slug,
        description: form.description,
        priceCents: Number(form.priceCents),
        stock: Number(form.stock),
        imageUrl: form.imageUrl || undefined,
        categoryId: form.categoryId ? Number(form.categoryId) : undefined,
      });
      setSuccess('Product created.');
      setForm(emptyForm);
      loadProducts();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create product.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await apiClient.delete(`/products/${id}`);
    loadProducts();
  };

  return (
    <div className="page container">
      <h1>Admin · Products</h1>

      <h2>Add a product</h2>
      <form className="auth-form admin-form" onSubmit={handleSubmit}>
        <label>Name<input required value={form.name} onChange={handleChange('name')} /></label>
        <label>Slug<input required pattern="[a-z0-9-]+" value={form.slug} onChange={handleChange('slug')} /></label>
        <label>Description<textarea rows={3} value={form.description} onChange={handleChange('description')} /></label>
        <label>Price (cents)<input type="number" required min="0" value={form.priceCents} onChange={handleChange('priceCents')} /></label>
        <label>Stock<input type="number" required min="0" value={form.stock} onChange={handleChange('stock')} /></label>
        <label>Image URL<input value={form.imageUrl} onChange={handleChange('imageUrl')} /></label>
        <label>
          Category
          <select value={form.categoryId} onChange={handleChange('categoryId')}>
            <option value="">None</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {error && <p className="alert alert-error">{error}</p>}
        {success && <p className="alert alert-info">{success}</p>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : 'Create product'}
        </button>
      </form>

      <h2>Existing products</h2>
      <table className="admin-table">
        <thead>
          <tr><th>Name</th><th>Price</th><th>Stock</th><th></th></tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>${(p.priceCents / 100).toFixed(2)}</td>
              <td>{p.stock}</td>
              <td><button className="btn btn-ghost" onClick={() => handleDelete(p.id)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
