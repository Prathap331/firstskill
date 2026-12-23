import { Navigate, Route, BrowserRouter, Routes, useParams } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth/AuthContext.jsx';
import Layout, { ScrollManager } from './components/Layout.jsx';
import { referral } from './lib/storage.js';
import AuthCallback from './pages/AuthCallback.jsx';
import Book from './pages/Book.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Meeting from './pages/Meeting.jsx';
import NotFound from './pages/NotFound.jsx';
import PackageCheckout from './pages/PackageCheckout.jsx';
import Programs from './pages/Programs.jsx';
import Policy from './pages/Policy.jsx';
import Psychologists from './pages/Psychologists.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import AccountLayout, { NeedsChild } from './pages/account/AccountLayout.jsx';
import HomeTab from './pages/account/HomeTab.jsx';
import MessagesTab from './pages/account/MessagesTab.jsx';
import PaymentsTab from './pages/account/PaymentsTab.jsx';
import ProfileTab from './pages/account/ProfileTab.jsx';
import ProgressTab from './pages/account/ProgressTab.jsx';
import SessionsTab from './pages/account/SessionsTab.jsx';

/** firstskill.in/r/CODE: remember who referred this family, then show the site. */
function ReferralLink() {
  const { code } = useParams();
  referral.set(code);
  return <Navigate to="/" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollManager />
        <Routes>
          <Route element={<Layout promo />}>
            <Route index element={<Home />} />
            <Route path="programs" element={<Programs />} />
            <Route path="psychologists" element={<Psychologists />} />
            <Route path="book" element={<Book />} />
            <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          </Route>
          <Route element={<Layout />}>
            <Route path="checkout/confirmation" element={<Confirmation />} />
            <Route path="checkout/package/:id" element={<RequireAuth><PackageCheckout /></RequireAuth>} />
            <Route path="account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
              <Route element={<NeedsChild />}>
                <Route index element={<HomeTab />} />
                <Route path="sessions" element={<SessionsTab />} />
                <Route path="progress" element={<ProgressTab />} />
                <Route path="payments" element={<PaymentsTab />} />
              </Route>
              <Route path="messages" element={<MessagesTab />} />
              <Route path="profile" element={<ProfileTab />} />
            </Route>
            <Route path="terms" element={<Policy policy="terms" />} />
            <Route path="privacy-policy" element={<Policy policy="privacy" />} />
            <Route path="refund-policy" element={<Policy policy="refunds" />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="meeting/:room" element={<RequireAuth><Meeting /></RequireAuth>} />
          <Route path="login" element={<Login />} />
          <Route path="auth/callback" element={<AuthCallback />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="r/:code" element={<ReferralLink />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
