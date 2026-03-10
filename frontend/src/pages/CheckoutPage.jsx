import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ordersApi } from '../api/api';

const PaymentOption = ({ name, active, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition ${
      active
        ? 'border-flex-blue bg-flex-blue/10'
        : 'border-gray-800 bg-flex-card hover:border-gray-600'
    }`}
  >
    <span className="text-2xl">{icon}</span>
    <span className="font-bold">{name}</span>
  </button>
);

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, clearCart } = useApp();
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [promoCode, setPromoCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const subtotal = cart.reduce((sum, c) => sum + (Number(c.price) || 0) * c.quantity, 0);
  const total = subtotal;

  const processPayment = async () => {
    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (!localStorage.getItem('token')) {
      setError('Please log in to complete your order.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const cartItems = cart.map(({ productId, quantity }) => ({ productId, quantity }));
      const res = await ordersApi.checkout({
        cartItems,
        promoCode: promoCode.trim() || undefined
      });
      clearCart();
      setSuccess(res.orderId != null ? `Purchase successful! Order ID: ${res.orderId}` : 'Purchase successful!');
      setTimeout(() => {
        setSuccess(null);
        navigate('/shop');
      }, 4000);
    } catch (err) {
      setError(err.message || 'There was an issue processing your order.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8 flex flex-col items-center justify-center">
        <div className="bg-flex-card border border-flex-blue/30 rounded-[2.5rem] p-10 max-w-md text-center">
          <h2 className="text-2xl font-bold text-flex-blue mb-4">Order Confirmed</h2>
          <p className="text-gray-300">{success}</p>
          <p className="text-sm text-gray-500 mt-4">Stock has been updated. You will receive a confirmation notification.</p>
          <Link to="/shop" className="inline-block mt-6 text-flex-blue font-bold hover:underline">
            Continue shopping →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link
          to="/shop"
          className="inline-block text-flex-blue font-bold hover:underline mb-8"
        >
          ← Back to Shop
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Payment Methods & Digital Contract */}
          <div>
            <h2 className="text-2xl font-bold mb-8 italic uppercase">Payment Details</h2>
            <div className="space-y-4 mb-6">
              <PaymentOption
                name="Credit Card"
                active={paymentMethod === 'card'}
                icon="💳"
                onClick={() => setPaymentMethod('card')}
              />
              <PaymentOption
                name="PayPal"
                active={paymentMethod === 'paypal'}
                icon="🅿️"
                onClick={() => setPaymentMethod('paypal')}
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-400 mb-2">Promo code</label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Optional"
                className="w-full bg-black border border-gray-800 rounded-2xl py-3 px-4 text-white placeholder-gray-600 focus:border-flex-blue outline-none transition"
              />
            </div>

            <div className="p-6 bg-flex-card rounded-3xl border border-gray-800">
              <h3 className="font-bold mb-2">Digital Fitness Contract</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                By clicking &quot;Pay Now&quot;, you agree to the terms of the FlexZone ecosystem
                and professional coaching standards.
              </p>
              <div className="h-20 bg-black rounded-xl border border-gray-700 flex items-center justify-center text-gray-600 italic">
                Sign here...
              </div>
            </div>
          </div>

          {/* Order Summary — ORDER / ORDER_ITEM */}
          <div className="bg-flex-card p-8 rounded-[2.5rem] border border-flex-blue/30 h-fit shadow-2xl shadow-blue-900/10">
            <h2 className="text-xl font-bold mb-6">Order Summary</h2>
            {cart.length === 0 ? (
              <p className="text-gray-500 mb-6">Your cart is empty. <Link to="/shop" className="text-flex-blue hover:underline">Add products</Link>.</p>
            ) : (
              <>
                <div className="space-y-4 mb-8">
                  {cart.map((item) => (
                    <div key={item.productId} className="flex justify-between text-sm">
                      <span>
                        {item.name || `Product #${item.productId}`} × {item.quantity}
                      </span>
                      <span className="font-bold">
                        {(Number(item.price) || 0) * item.quantity} EGP
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-gray-800 pt-4 flex justify-between text-xl font-black italic">
                    <span>TOTAL</span>
                    <span className="text-flex-blue">{total.toLocaleString('en-EG')} EGP</span>
                  </div>
                </div>
                {error && <p className="text-amber-500 text-sm mb-4">{error}</p>}
                <button
                  type="button"
                  onClick={processPayment}
                  disabled={loading}
                  className="w-full bg-white text-black py-5 rounded-2xl font-black text-xl hover:bg-flex-blue hover:text-white transition-all transform hover:scale-[1.02] shadow-xl disabled:opacity-70 disabled:hover:scale-100"
                >
                  {loading ? 'Processing…' : 'PAY NOW'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
