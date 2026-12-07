import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp, homeFor } from './context/AppContext';
import { AdminLayout, CustomerLayout, ProviderLayout } from './components/Layouts';
import { Login, Register } from './views/Auth';
import { Home, MyBookings, ProviderDetail, Services } from './views/customer';
import BookingDetail from './views/BookingDetail';
import { Notifications, WalletPage } from './views/Shared';
import { Earnings, Jobs, ProviderProfile } from './views/provider';
import AdminDashboard from './views/AdminDashboard';
import { AdminBookings, AdminPayments, AdminProviders, AdminServices, AdminSettings, AdminUsers } from './views/adminTables';
import Track from './views/Track';
import { Landing, About } from './views/Landing';
import CommunityCare from './views/CommunityCare';
import AdminCommunity from './views/AdminCommunity';
import Reviews from './views/Reviews';
import Saathi from './components/Saathi';
import Bazar from './views/Bazar';
import CustomerProfile from './views/Profile';
import BazarCheckout from './views/BazarCheckout';

function Guard({ role, children }) {
  const { user, ready } = useApp();
  if (!ready) return <div className="p-10 text-center text-muted">…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function Root() {
  const { user, ready } = useApp();
  if (!ready) return null;
  return <Navigate to={user ? homeFor(user.role) : '/'} replace />;
}

export default function App() {
  return (
    <><Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/about" element={<About />} />
      <Route path="/reviews" element={<Reviews />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/track/:tracking" element={<Track />} />

      <Route path="/app" element={<Guard role="customer"><CustomerLayout /></Guard>}>
        <Route index element={<Home />} />
        <Route path="services" element={<Services />} />
        <Route path="bazar" element={<Bazar />} />
        <Route path="bazar/checkout" element={<BazarCheckout />} />
        <Route path="provider/:id" element={<ProviderDetail />} />
        <Route path="bookings" element={<MyBookings />} />
        <Route path="bookings/:id" element={<BookingDetail />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="community" element={<CommunityCare />} />
        <Route path="profile" element={<CustomerProfile />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      <Route path="/provider" element={<Guard role="provider"><ProviderLayout /></Guard>}>
        <Route index element={<Jobs mode="alerts" />} />
        <Route path="jobs" element={<Jobs mode="active" />} />
        <Route path="jobs/:id" element={<BookingDetail />} />
        <Route path="profile" element={<ProviderProfile />} />
        <Route path="earnings" element={<Earnings />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      <Route path="/admin" element={<Guard role="admin"><AdminLayout /></Guard>}>
        <Route index element={<AdminDashboard />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="providers" element={<AdminProviders />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="services" element={<AdminServices />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="community" element={<AdminCommunity />} />
        <Route path="notifications" element={<Notifications />} />
      </Route>

      <Route path="*" element={<Root />} />
    </Routes><Saathi /></>
  );
}
