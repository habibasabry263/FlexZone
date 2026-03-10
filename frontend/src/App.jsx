import { Routes, Route } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import Dashboard from './pages/Dashboard';
import CoachReview from './pages/CoachReview';
import CoachProfilePage from './pages/CoachProfilePage';
import CoachClientProgressPage from './pages/CoachClientProgressPage';
import ChooseCoachPage from './pages/ChooseCoachPage';
import GymDashboard from './pages/GymDashboard';
import SupplementShop from './pages/SupplementShop';
import OnboardingPage from './pages/OnboardingPage';
import ChatPage from './pages/ChatPage';
import AdminDashboard from './pages/AdminDashboard';
import ShopDashboard from './pages/ShopDashboard';
import CheckoutPage from './pages/CheckoutPage';
import CheckoutSubscriptionPage from './pages/CheckoutSubscriptionPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import MyProfile from './pages/MyProfile';
import PrivacyPolicy from './pages/PrivacyPolicy';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth><MyProfile /></RequireAuth>} />
      <Route path="/chat" element={<RequireAuth><ChatPage /></RequireAuth>} />
      <Route path="/coach" element={<RequireAuth><CoachReview /></RequireAuth>} />
      <Route path="/coach/profile" element={<RequireAuth><CoachProfilePage /></RequireAuth>} />
      <Route path="/coach/analytics" element={<RequireAuth><CoachClientProgressPage /></RequireAuth>} />
      <Route path="/choose-coach" element={<RequireAuth><ChooseCoachPage /></RequireAuth>} />
      <Route path="/gym" element={<RequireAuth><GymDashboard /></RequireAuth>} />
      <Route path="/admin" element={<RequireAuth><AdminDashboard /></RequireAuth>} />
      <Route path="/shop-dashboard" element={<RequireAuth><ShopDashboard /></RequireAuth>} />
      <Route path="/shop" element={<SupplementShop />} />
      <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
      <Route path="/checkout-subscription" element={<RequireAuth><CheckoutSubscriptionPage /></RequireAuth>} />
      <Route path="/payment-success" element={<RequireAuth><PaymentSuccessPage /></RequireAuth>} />
    </Routes>
  );
}
