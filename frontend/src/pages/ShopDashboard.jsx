import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { productsApi } from '../api/api';

const ShopDashboard = () => {
  const { user } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    image_url: '',
    price: '',
    category: 'supplements',
    quantity_in_stock: '0'
  });

  const fetchProducts = () => {
    setLoading(true);
    productsApi
      .list()
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      image_url: '',
      price: '',
      category: 'supplements',
      quantity_in_stock: '0'
    });
    setEditingId(null);
    setFormOpen(false);
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name || '',
      description: p.description || '',
      image_url: p.image_url || '',
      price: String(p.price ?? ''),
      category: p.category || 'supplements',
      quantity_in_stock: String(p.quantity_in_stock ?? 0)
    });
    setFormOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      image_url: form.image_url.trim() || undefined,
      price: Number(form.price),
      category: form.category || undefined,
      quantity_in_stock: parseInt(form.quantity_in_stock, 10) || 0
    };
    if (!payload.name || payload.price < 0) {
      setMessage('Name and price are required.');
      return;
    }
    setMessage(null);
    if (editingId) {
      productsApi
        .update(editingId, payload)
        .then(() => {
          setMessage('Product updated.');
          resetForm();
          fetchProducts();
        })
        .catch((err) => setMessage(err.message || 'Update failed'))
        .finally(() => {});
    } else {
      productsApi
        .create(payload)
        .then(() => {
          setMessage('Product created.');
          resetForm();
          fetchProducts();
        })
        .catch((err) => setMessage(err.message || 'Create failed'))
        .finally(() => {});
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this product?')) return;
    productsApi
      .delete(id)
      .then(() => {
        setMessage('Product deleted.');
        fetchProducts();
        setFormOpen(false);
        setEditingId(null);
      })
      .catch((err) => setMessage(err.message || 'Delete failed'));
  };

  if (user?.role !== 'shop_manager') {
    return (
      <div className="min-h-screen bg-flex-dark text-white flex flex-col items-center justify-center px-4">
        <p className="text-gray-500">Shop manager access only.</p>
        <Link to="/" className="text-flex-blue font-bold hover:underline mt-4">← Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
          <Link to="/" className="text-2xl font-black text-flex-blue italic hover:opacity-90">
            SHOP DASHBOARD
          </Link>
          <button
            type="button"
            onClick={() => { resetForm(); setFormOpen(true); }}
            className="inline-flex items-center gap-2 bg-flex-blue px-6 py-3 rounded-2xl font-bold hover:opacity-90"
          >
            <Plus size={20} /> Add product
          </button>
        </div>

        {message && (
          <div className="mb-6 p-4 rounded-2xl bg-flex-blue/20 border border-flex-blue text-flex-blue">
            {message}
          </div>
        )}

        {formOpen && (
          <form onSubmit={handleSubmit} className="bg-flex-card border border-gray-800 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">{editingId ? 'Edit product' : 'New product'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Price (EGP) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Image URL</label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                  placeholder="https://..."
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                >
                  <option value="supplements">Supplements</option>
                  <option value="equipments">Equipments</option>
                  <option value="merchandise">Merchandise</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Quantity in stock</label>
                <input
                  type="number"
                  min="0"
                  value={form.quantity_in_stock}
                  onChange={(e) => setForm((f) => ({ ...f, quantity_in_stock: e.target.value }))}
                  className="w-full bg-black border border-gray-700 rounded-xl py-2 px-4"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button type="submit" className="bg-flex-blue px-6 py-2 rounded-xl font-bold hover:opacity-90">
                {editingId ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="border border-gray-600 px-6 py-2 rounded-xl font-bold hover:bg-gray-800">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="bg-flex-card border border-gray-800 rounded-2xl overflow-hidden">
          <h2 className="text-xl font-bold p-6 border-b border-gray-800">Product catalog</h2>
          {loading ? (
            <p className="p-6 text-gray-500">Loading…</p>
          ) : products.length === 0 ? (
            <p className="p-6 text-gray-500">No products yet. Add one above.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="p-4 font-bold">Name</th>
                    <th className="p-4 font-bold">Category</th>
                    <th className="p-4 font-bold">Price</th>
                    <th className="p-4 font-bold">Stock</th>
                    <th className="p-4 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-b border-gray-800 hover:bg-black/20">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {p.image_url ? (
                            <img src={p.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center">
                              <Package size={18} className="text-gray-500" />
                            </div>
                          )}
                          <div>
                            <p className="font-bold">{p.name}</p>
                            {p.description && <p className="text-xs text-gray-500 truncate max-w-[200px]">{p.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-gray-400">{p.category || '—'}</td>
                      <td className="p-4 font-bold">{Number(p.price).toLocaleString('en-EG')} EGP</td>
                      <td className="p-4">{p.quantity_in_stock ?? 0}</td>
                      <td className="p-4 flex gap-2">
                        <button type="button" onClick={() => handleEdit(p)} className="p-2 text-flex-blue hover:bg-flex-blue/20 rounded-lg">
                          <Pencil size={18} />
                        </button>
                        <button type="button" onClick={() => handleDelete(p.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg">
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopDashboard;
