import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, MapPin, Compass, Bus, Car, Building2, CalendarDays, Sparkles,
  ShieldAlert, ClipboardList, CreditCard, Users, Megaphone, Bell, BarChart3,
  Calendar, User, LogOut, Menu, X, Shield
} from 'lucide-react';
import '../../styles/admin-dashboard.css';
import { useAuth } from '../../context/AuthContext';
import { subscribeDestinations } from '../../services/destinationService';
import { subscribeTrips, subscribeAllAccommodations } from '../../services/tripService';
import { subscribeAllBookings } from '../../services/bookingService';
import { subscribeAllPayments } from '../../services/paymentService';
import { subscribeNotifications } from '../../services/notificationService';
import { subscribeActivities } from '../../services/activityService';
import { subscribeAnnouncements } from '../../services/announcementService';
import { subscribeAllTickets } from '../../services/supportService';
import { subscribeDrivers, subscribeVehicles, subscribePickupLocations, subscribeAllAssignments } from '../../services/driverService';
import { getAllCustomers } from '../../services/authService';
import NotificationBell from '../../components/travel/NotificationBell';
import CustomerAvatar from '../../components/customer/CustomerAvatar';
import AdminOverview from '../../components/admin/AdminOverview';
import AdminDestinations from '../../components/admin/AdminDestinations';
import AdminTrips from '../../components/admin/AdminTrips';
import AdminTransport from '../../components/admin/AdminTransport';
import AdminDrivers from '../../components/admin/AdminDrivers';
import AdminAccommodations from '../../components/admin/AdminAccommodations';
import AdminItinerary from '../../components/admin/AdminItinerary';
import AdminActivities from '../../components/admin/AdminActivities';
import AdminGuidelines from '../../components/admin/AdminGuidelines';
import AdminBookings from '../../components/admin/AdminBookings';
import AdminPayments from '../../components/admin/AdminPayments';
import AdminCustomers from '../../components/admin/AdminCustomers';
import AdminAnnouncements from '../../components/admin/AdminAnnouncements';
import AdminNotifications from '../../components/admin/AdminNotifications';
import AdminReports from '../../components/admin/AdminReports';
import AdminCalendar from '../../components/admin/AdminCalendar';
import AdminProfile from '../../components/admin/AdminProfile';

const ADMIN_NAV = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'destinations', label: 'Manage Destinations', icon: MapPin },
  { id: 'trips', label: 'Manage Trip Packages', icon: Compass },
  { id: 'transport', label: 'Manage Transport', icon: Bus },
  { id: 'drivers', label: 'Driver Management', icon: Car },
  { id: 'accommodation', label: 'Manage Accommodations', icon: Building2 },
  { id: 'itinerary', label: 'Manage Itinerary', icon: CalendarDays },
  { id: 'activities', label: 'Manage Activities', icon: Sparkles },
  { id: 'safety', label: 'Travel Guidelines', icon: ShieldAlert },
  { id: 'bookings', label: 'Booking Requests', icon: ClipboardList },
  { id: 'payments', label: 'Payment Verification', icon: CreditCard },
  { id: 'customers', label: 'Manage Customers', icon: Users },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'calendar', label: 'Travel Calendar', icon: Calendar },
  { id: 'profile', label: 'Admin Profile', icon: User }
];

export default function AdminDashboard() {
  const { currentUser, userProfile, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab = ADMIN_NAV.some((i) => i.id === rawTab) ? rawTab : 'overview';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [externalReviewBooking, setExternalReviewBooking] = useState(null);

  const goToTab = (nextTab) => {
    setSidebarOpen(false);
    setSearchParams({ tab: nextTab });
  };

  // Live Supabase data
  const [destinations, setDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [accommodationsMap, setAccommodationsMap] = useState({});
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activitiesStatus, setActivitiesStatus] = useState({ loading: true, tableMissing: false });
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsStatus, setAnnouncementsStatus] = useState({ loading: true, tableMissing: false });
  const [drivers, setDrivers] = useState([]);
  const [driversStatus, setDriversStatus] = useState({ loading: true, tableMissing: false });
  const [vehicles, setVehicles] = useState([]);
  const [pickupLocations, setPickupLocations] = useState([]);
  const [assignments, setAssignments] = useState([]);

  useEffect(() => {
    const u1 = subscribeDestinations(setDestinations, false);
    const u2 = subscribeTrips(setTrips);
    const u3 = subscribeAllAccommodations(setAccommodationsMap);
    const u4 = subscribeAllBookings(setBookings);
    const u5 = subscribeAllPayments(setPayments);
    const u6 = subscribeActivities(setActivities, setActivitiesStatus);
    const u7 = subscribeAnnouncements(setAnnouncements, setAnnouncementsStatus, false);
    const u8 = subscribeAllTickets(setSupportTickets);
    const u9 = currentUser ? subscribeNotifications(currentUser.uid, setNotifications) : () => {};
    const u10 = subscribeDrivers(setDrivers, setDriversStatus);
    const u11 = subscribeVehicles(setVehicles);
    const u12 = subscribePickupLocations(setPickupLocations);
    const u13 = subscribeAllAssignments(setAssignments);
    getAllCustomers().then(setCustomers).catch(() => {});

    return () => {
      u1(); u2(); u3(); u4(); u5(); u6(); u7(); u8(); u9(); u10(); u11(); u12(); u13();
    };
  }, [currentUser]);

  const destMap = useMemo(
    () => Object.fromEntries(destinations.map((d) => [d.id, d.name])),
    [destinations]
  );

  const pendingBookingsCount = bookings.filter((b) => b.status === 'Pending').length;
  const pendingPaymentsCount = payments.filter((p) => p.status === 'Pending Verification').length;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const openTicketsCount = supportTickets.filter((t) => t.status === 'Open').length;

  const activeLabel = ADMIN_NAV.find((i) => i.id === tab)?.label || 'Dashboard';
  const adminName = userProfile?.name || currentUser?.displayName || 'Administrator';

  const handleReviewFromOverview = (booking) => {
    setExternalReviewBooking(booking);
    goToTab('bookings');
  };

  return (
    <div className="ad-shell">
      <div className={`ad-backdrop ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* Forest Green Admin Sidebar (17 Options: 16 Views + Logout) */}
      <aside className={`ad-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="ad-brand" onClick={() => navigate('/')}>
          <div className="ad-brand-mark">
            <Shield size={19} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="ad-brand-title">TripMate</div>
            <div className="ad-brand-sub">Admin Console</div>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setSidebarOpen(false); }}
              style={{ background: 'none', border: 'none', color: '#e9efe9', cursor: 'pointer', display: 'flex' }}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="ad-nav" aria-label="Admin Navigation">
          {ADMIN_NAV.map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                className={`ad-nav-item ${isActive ? 'active' : ''}`}
              >
                <item.icon size={16} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === 'bookings' && pendingBookingsCount > 0 && (
                  <span className="ad-badge">{pendingBookingsCount}</span>
                )}
                {item.id === 'payments' && pendingPaymentsCount > 0 && (
                  <span className="ad-badge">{pendingPaymentsCount}</span>
                )}
                {item.id === 'notifications' && (unreadNotifCount + openTicketsCount) > 0 && (
                  <span className="ad-badge">{unreadNotifCount + openTicketsCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="ad-logout-wrap">
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/', { replace: true });
            }}
            className="ad-nav-item"
            style={{ color: '#f3c1c1' }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="ad-main">
        <header className="ad-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="ad-menu-btn"
              aria-label="Toggle admin menu"
            >
              <Menu size={19} />
            </button>
            <h2 style={{ fontSize: '1.16rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeLabel}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationBell onViewAll={() => goToTab('notifications')} />
            <div className="ad-topbar-user" onClick={() => goToTab('profile')}>
              <CustomerAvatar src={userProfile?.photoUrl} name={adminName} size={30} border="none" />
              <span className="ad-topbar-name" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ad-forest-900)' }}>
                {adminName}
              </span>
            </div>
          </div>
        </header>

        <main className="ad-content page-fade-in">
          {tab === 'overview' && (
            <AdminOverview
              userProfile={userProfile}
              customers={customers}
              destinations={destinations}
              trips={trips}
              bookings={bookings}
              payments={payments}
              destMap={destMap}
              onNavigate={goToTab}
              onReviewBooking={handleReviewFromOverview}
            />
          )}

          {tab === 'destinations' && (
            <AdminDestinations destinations={destinations} trips={trips} />
          )}

          {tab === 'trips' && (
            <AdminTrips trips={trips} destinations={destinations} destMap={destMap} />
          )}

          {tab === 'transport' && (
            <AdminTransport trips={trips} destMap={destMap} />
          )}

          {tab === 'drivers' && (
            <AdminDrivers
              drivers={drivers}
              vehicles={vehicles}
              pickupLocations={pickupLocations}
              assignments={assignments}
              bookings={bookings}
              payments={payments}
              trips={trips}
              destinations={destinations}
              destMap={destMap}
              tableMissing={driversStatus.tableMissing}
            />
          )}

          {tab === 'accommodation' && (
            <AdminAccommodations
              trips={trips}
              destinations={destinations}
              destMap={destMap}
              accommodationsMap={accommodationsMap}
            />
          )}

          {tab === 'itinerary' && (
            <AdminItinerary trips={trips} destinations={destinations} destMap={destMap} />
          )}

          {tab === 'activities' && (
            <AdminActivities
              activities={activities}
              destinations={destinations}
              destMap={destMap}
              tableMissing={activitiesStatus.tableMissing}
            />
          )}

          {tab === 'safety' && (
            <AdminGuidelines trips={trips} destMap={destMap} />
          )}

          {tab === 'bookings' && (
            <AdminBookings
              bookings={bookings}
              destMap={destMap}
              externalReviewBooking={externalReviewBooking}
              onClearExternalReview={() => setExternalReviewBooking(null)}
            />
          )}

          {tab === 'payments' && (
            <AdminPayments payments={payments} bookings={bookings} destMap={destMap} />
          )}

          {tab === 'customers' && (
            <AdminCustomers customers={customers} bookings={bookings} destMap={destMap} />
          )}

          {tab === 'announcements' && (
            <AdminAnnouncements
              currentUser={currentUser}
              announcements={announcements}
              trips={trips}
              destinations={destinations}
              customers={customers}
              bookings={bookings}
              destMap={destMap}
              tableMissing={announcementsStatus.tableMissing}
            />
          )}

          {tab === 'notifications' && (
            <AdminNotifications
              currentUser={currentUser}
              notifications={notifications}
              customers={customers}
              trips={trips}
              bookings={bookings}
              supportTickets={supportTickets}
            />
          )}

          {tab === 'reports' && (
            <AdminReports
              bookings={bookings}
              payments={payments}
              customers={customers}
              destMap={destMap}
            />
          )}

          {tab === 'calendar' && (
            <AdminCalendar
              trips={trips}
              bookings={bookings}
              payments={payments}
              destMap={destMap}
            />
          )}

          {tab === 'profile' && (
            <AdminProfile
              currentUser={currentUser}
              userProfile={userProfile}
              onRefreshProfile={refreshProfile}
            />
          )}
        </main>
      </div>
    </div>
  );
}
