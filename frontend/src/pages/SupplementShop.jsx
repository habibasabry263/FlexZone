import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Tag, Filter, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { productsApi } from '../api/api';

const CATEGORIES = [
  { id: 'all', label: 'All Products' },
  { id: 'supplements', label: 'Supplements' },
  { id: 'equipments', label: 'Equipments' }
];

const ProductCard = ({ product, onAdd, inStock }) => {
  const { id, name, category, price, quantity_in_stock } = product;
  const priceStr = Number(price) != null ? Number(price).toLocaleString('en-EG') : '0';
  const outOfStock = inStock === false || quantity_in_stock === 0;

  return (
    <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-5 hover:border-flex-blue transition-all group flex flex-col">
      <div className="w-full aspect-square bg-black rounded-[2rem] mb-6 flex items-center justify-center relative overflow-hidden">
        <div className="absolute top-4 right-4 bg-flex-blue/20 text-flex-blue p-2 rounded-xl">
          <Tag size={16} />
        </div>
        <span className="text-gray-800 font-black text-4xl group-hover:scale-110 transition-transform select-none">
          {category === 'equipments' ? '🏋️' : '💪'}
        </span>
      </div>

      <div className="flex-1">
        <span className="text-xs font-bold text-gray-400 uppercase">{category || 'Product'}</span>
        <h3 className="font-bold text-lg leading-tight mt-1 mb-1">{name}</h3>
        <p className="text-gray-500 text-xs">
          {outOfStock ? 'Out of stock' : `In stock: ${quantity_in_stock}`}
        </p>
      </div>

      <div className="flex justify-between items-center mt-6">
        <div>
          <span className="text-xs text-gray-500 block font-bold uppercase">Price</span>
          <span className="text-xl font-black">
            {priceStr} <span className="text-sm font-normal text-gray-500">EGP</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => !outOfStock && onAdd(product)}
          disabled={outOfStock}
          className="bg-white text-black p-3 rounded-2xl group-hover:bg-flex-blue group-hover:text-white transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={`Add ${name} to cart`}
        >
          <Plus size={24} />
        </button>
      </div>
    </div>
  );
};

const SupplementShop = () => {
  const { cartCount, addToCart } = useApp();
  const [category, setCategory] = useState('all');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const q = category === 'all' ? null : category;
    productsApi
      .list(q)
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch((err) => {
        setError(err.message || 'Failed to load products');
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [category]);

  const handleAddToCart = (product) => {
    addToCart({
      productId: product.id,
      quantity: 1,
      name: product.name,
      price: product.price
    });
  };

  const filtered = category === 'all' ? products : products.filter((p) => p.category === category);

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Shop Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
          <div>
            <Link to="/" className="inline-block mb-2">
              <h1 className="text-4xl font-black italic tracking-tighter hover:opacity-90">
                FLEX MARKET
              </h1>
            </Link>
            <p className="text-gray-500 font-medium">
              Fuel your performance with AI-recommended supplements.
            </p>
          </div>
          <div className="flex gap-4 w-full md:w-auto">
            <button
              type="button"
              className="bg-flex-card border border-gray-800 p-3 rounded-2xl cursor-pointer hover:border-flex-blue transition flex items-center gap-2"
              aria-label="Filter"
            >
              <Filter size={20} className="text-gray-400" />
            </button>
            <Link
              to="/checkout"
              className="bg-flex-blue p-3 rounded-2xl cursor-pointer shadow-[0_0_15px_rgba(0,71,255,0.4)] flex items-center gap-2 px-6 flex-1 md:flex-initial justify-center hover:opacity-90 transition"
              aria-label="View cart"
            >
              <ShoppingCart size={20} />
              <span className="font-bold">Cart ({cartCount})</span>
            </Link>
          </div>
        </header>

        {/* Categories Quick Filter */}
        <div className="flex gap-4 mb-10 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-6 py-2 rounded-full border text-sm font-bold whitespace-nowrap transition ${
                category === cat.id
                  ? 'bg-white text-black border-white'
                  : 'border-gray-800 text-gray-500 hover:border-gray-600'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Grid — from GET /api/products (PRODUCT table) */}
        {error && (
          <p className="text-amber-500 mb-6">Products unavailable — {error}. Ensure the backend and PostgreSQL are running and DATABASE_URL is set correctly.</p>
        )}
        {loading ? (
          <p className="text-gray-500">Loading products…</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={handleAddToCart}
                inStock={(product.quantity_in_stock ?? 0) > 0}
              />
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && !error && (
          <p className="text-gray-500">No products in this category.</p>
        )}
      </div>
    </div>
  );
};

export default SupplementShop;
