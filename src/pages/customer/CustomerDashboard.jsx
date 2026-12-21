import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, MapPin, Compass, ClipboardList, Heart,
  Bell, Calendar, User, HelpCircle, LogOut, Menu, X, Navigation
} from 'lucide-react';
import '../../styles/customer-dashboard.css';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { subscribeDestinations } from '../../services/destinationService';
import { subscribeTrips, subscribeAllAccommodations } from '../../services/tripService';
import { subscribeGroups } from '../../services/groupService';
import { subscribeCustomerBookings, customerCancelBooking } from '../../services/bookingService';
import { subscribeCustomerPayments, submitPaymentRecord } from '../../services/paymentService';
import { subscribeNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notificationService';
import { subscribeWishlist, addToWishlist, removeFromWishlist } from '../../services/wishlistService';
import { subscribeCustomerTickets } from '../../services/supportService';
import { subscribeSavedPassengers } from '../../services/passengerService';
import { subscribeSelectedTrips, addSelectedTrip } from '../../services/tripCartService';
import { subscribeCustomerAssignments } from '../../services/driverService';
import NotificationBell from '../../components/travel/NotificationBell';
import BookingRequestModal from '../../components/travel/BookingRequestModal';
import CustomerAvatar from '../../components/customer/CustomerAvatar';
import CustomerOverview from '../../components/customer/CustomerOverview';
import CustomerExplore from '../../components/customer/CustomerExplore';
import CustomerTrips from '../../components/customer/CustomerTrips';
import CustomerDestinationDetails from '../../components/customer/CustomerDestinationDetails';
import CustomerBookingStatus from '../../components/customer/CustomerBookingStatus';
import CustomerTravelDetails from '../../components/customer/CustomerTravelDetails';
import CustomerWishlist from '../../components/customer/CustomerWishlist';
import CustomerNotifications from '../../components/customer/CustomerNotifications';
import CustomerCalendar from '../../components/customer/CustomerCalendar';
import CustomerProfile from '../../components/customer/CustomerProfile';
import CustomerSupport from '../../components/customer/CustomerSupport';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'destinations', label: 'Explore Destinations', icon: MapPin },
  { id: 'trips', label: 'Available Trips', icon: Compass },
  { id: 'bookingStatus', label: 'My Booking Status', icon: ClipboardList },
  { id: 'travelDetails', label: 'My Travel Details', icon: Navigation },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'calendar', label: 'Travel Calendar', icon: Calendar },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'support', label: 'Help & Support', icon: HelpCircle }
];

const VALID_SUB_TABS = new Set(['requests', 'approved', 'payment', 'confirmed', 'history']);

export default function CustomerDashboard() {
  const { currentUser, userProfile, logout, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Extract nested route: /customer/destinations/:destinationId
  const destRouteMatch = location.pathname.match(/^\/customer\/destinations\/([^/]+)$/);
  const detailDestinationId = destRouteMatch ? destRouteMatch[1] : null;

  const rawTab = searchParams.get('tab');
  const tab = detailDestinationId
    ? 'destinations'
    : NAV_ITEMS.some((i) => i.id === rawTab)
      ? rawTab
      : 'overview';

  const rawSub = searchParams.get('sub');
  const bookingSubTab = VALID_SUB_TABS.has(rawSub) ? rawSub : 'requests';
  const focusBookingId = searchParams.get('focus') || '';

  const goToTab = (nextTab, extraParams = {}) => {
    setSidebarOpen(false);
    const params = new URLSearchParams({ tab: nextTab, ...extraParams });
    navigate(`/customer?${params.toString()}`);
  };

  const goToBookingSub = (sub) => {
    setSidebarOpen(false);
    navigate(`/customer?tab=bookingStatus&sub=${sub}`);
  };

  const goToDestination = (destId) => {
    setSidebarOpen(false);
    navigate(`/customer/destinations/${destId}`);
  };

  // Real Supabase data state
  const [destinations, setDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [accommodationsMap, setAccommodationsMap] = useState({});
  const [groups, setGroups] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Wishlist (Supabase table)
  const [wishlistRows, setWishlistRows] = useState([]);
  const [wishlistStatus, setWishlistStatus] = useState({ loading: true, tableMissing: false, error: null });

  // Support Tickets (Supabase table)
  const [tickets, setTickets] = useState([]);
  const [ticketsStatus, setTicketsStatus] = useState({ loading: true, tableMissing: false, error: null });

  // Saved Passengers (Supabase table)
  const [savedPassengers, setSavedPassengers] = useState([]);
  const [passengersStatus, setPassengersStatus] = useState({ loading: true, tableMissing: false, error: null });

  // Multi-Trip Selection Cart (Supabase table — persists across refresh & logout)
  const [selectedTripRows, setSelectedTripRows] = useState([]);
  const [selectedTripsStatus, setSelectedTripsStatus] = useState({ loading: true, tableMissing: false, error: null });

  // Driver Assignments (Supabase table — private per customer)
  const [driverAssignments, setDriverAssignments] = useState([]);
  const [assignmentsStatus, setAssignmentsStatus] = useState({ loading: true, tableMissing: false, error: null });

  // Booking Modal State
  const [bookingModalState, setBookingModalState] = useState({
    trip: null,
    availableTrips: [],
    destination: null
  });

  useEffect(() => {
    if (!currentUser) return;
    let destReady = false;
    let tripsReady = false;
    const checkReady = () => {
      if (destReady && tripsReady) setCatalogLoading(false);
    };

    const u1 = subscribeDestinations((rows) => {
      setDestinations(rows || []);
      destReady = true;
      checkReady();
    }, true);
    const u2 = subscribeTrips((rows) => {
      setTrips(rows || []);
      tripsReady = true;
      checkReady();
    });
    const u3 = subscribeAllAccommodations(setAccommodationsMap);
    const u4 = subscribeGroups(setGroups);
    const u5 = subscribeCustomerBookings(currentUser.uid, setBookings);
    const u6 = subscribeCustomerPayments(currentUser.uid, setPayments);
    const u7 = subscribeNotifications(currentUser.uid, setNotifications);
    const u8 = subscribeWishlist(currentUser.uid, setWishlistRows, setWishlistStatus);
    const u9 = subscribeCustomerTickets(currentUser.uid, setTickets, setTicketsStatus);
    const u10 = subscribeSavedPassengers(currentUser.uid, setSavedPassengers, setPassengersStatus);
    const u11 = subscribeSelectedTrips(currentUser.uid, setSelectedTripRows, setSelectedTripsStatus);
    const u12 = subscribeCustomerAssignments(currentUser.uid, setDriverAssignments, setAssignmentsStatus);

    return () => {
      u1(); u2(); u3(); u4(); u5(); u6(); u7(); u8(); u9(); u10(); u11(); u12();
    };
  }, [currentUser]);

  const wishlistIds = useMemo(() => wishlistRows.map((w) => w.destinationId), [wishlistRows]);

  const destMap = useMemo(
    () => Object.fromEntries(destinations.map((d) => [d.id, d.name])),
    [destinations]
  );

  const destStats = useMemo(() => {
    const map = {};
    for (const d of destinations) {
      const dt = trips.filter((t) => t.destinationId === d.id);
      const prices = dt.map((t) => Number(t.basePrice || 0)).filter((p) => p > 0);
      map[d.id] = {
        count: dt.length,
        minPrice: prices.length > 0 ? Math.min(...prices) : null
      };
    }
    return map;
  }, [destinations, trips]);

  // Booking status buckets (zero duplicates!)
  const verifiedBookingIds = useMemo(
    () => new Set(payments.filter((p) => p.status === 'Verified').map((p) => p.bookingId)),
    [payments]
  );

  const approvedBookings = useMemo(
    () => bookings.filter((b) => ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed'].includes(b.status)),
    [bookings]
  );

  const paymentEligibleBookings = useMemo(() => {
    const paidIds = new Set(payments.map((p) => p.bookingId));
    return bookings.filter(
      (b) =>
        ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed'].includes(b.status) ||
        (paidIds.has(b.id) && !['Cancelled', 'Rejected'].includes(b.status))
    );
  }, [bookings, payments]);

  // STRICT dual condition: Admin approved/confirmed AND Payment verified in payments table
  const confirmedBookings = useMemo(
    () => bookings.filter((b) => ['Confirmed', 'Completed'].includes(b.status) && verifiedBookingIds.has(b.id)),
    [bookings, verifiedBookingIds]
  );

  const upcomingConfirmedTrips = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return confirmedBookings.filter((b) => !b.endDate || b.endDate >= today);
  }, [confirmedBookings]);

  const historyBookings = useMemo(
    () => bookings.filter((b) => ['Completed', 'Rejected', 'Cancelled'].includes(b.status)),
    [bookings]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Handlers
  const handleToggleWishlist = async (dest) => {
    if (!currentUser || !dest?.id) return;
    const isSaved = wishlistIds.includes(dest.id);
    try {
      if (isSaved) {
        await removeFromWishlist(currentUser.uid, dest.id);
        addToast(`Removed ${dest.name} from wishlist.`, 'info');
      } else {
        await addToWishlist(currentUser.uid, dest.id);
        addToast(`Saved ${dest.name} to wishlist!`, 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCancelBooking = async (booking) => {
    try {
      await customerCancelBooking(booking);
      addToast(`Booking ${booking.bookingCode} cancelled.`, 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSubmitPayment = async (booking, transactionRef) => {
    try {
      await submitPaymentRecord({ booking, transactionRef });
      addToast('Payment reference submitted! Status: Pending Verification by Admin.', 'info');
      return true;
    } catch (err) {
      addToast(err.message, 'error');
      return false;
    }
  };

  const handleAddToMyTrips = async (trip) => {
    if (!currentUser || !trip) return;
    try {
      await addSelectedTrip(currentUser.uid, trip);
      addToast(`Added "${destMap[trip.destinationId] || trip.title}" to My Selected Trips!`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const selectedTripIdSet = useMemo(() => new Set(selectedTripRows.map((i) => i.tripId)), [selectedTripRows]);

  const openBookingModal = (trip, availableTrips = [], destination = null) => {
    setBookingModalState({ trip, availableTrips, destination });
  };

  const handleCalendarTripClick = (booking) => {
    setSidebarOpen(false);
    navigate(`/customer?tab=bookingStatus&sub=confirmed&focus=${encodeURIComponent(booking.id)}`);
  };

  const activeNavLabel = detailDestinationId
    ? `Destination Details${destMap[detailDestinationId] ? ` · ${destMap[detailDestinationId]}` : ''}`
    : NAV_ITEMS.find((i) => i.id === tab)?.label || 'Dashboard';

  const displayName = userProfile?.name || currentUser?.displayName || currentUser?.email || 'Traveller';

  return (
    <div className="cd-shell">
      {/* Mobile Backdrop */}
      <div
        className={`cd-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Forest Green Sidebar */}
      <aside className={`cd-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="cd-brand" onClick={() => navigate('/')}>
          <div className="cd-brand-mark">
            <Compass size={21} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="cd-brand-title">TripMate</div>
            <div className="cd-brand-sub">Customer Portal</div>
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

        {/* Customer Mini Profile Card */}
        <div className="cd-sidebar-profile" onClick={() => goToTab('profile')}>
          <CustomerAvatar src={userProfile?.photoUrl} name={displayName} size={40} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {displayName}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#b7c8bc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser?.email}
            </div>
          </div>
        </div>

        {/* 10 Navigation Options (9 views + Logout) */}
        <nav className="cd-nav" aria-label="Customer Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToTab(item.id)}
                className={`cd-nav-item ${isActive ? 'active' : ''}`}
              >
                <item.icon size={17} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span className="cd-nav-badge">{unreadCount}</span>
                )}
                {item.id === 'trips' && selectedTripRows.length > 0 && (
                  <span className="cd-nav-badge">{selectedTripRows.length}</span>
                )}
                {item.id === 'wishlist' && wishlistIds.length > 0 && (
                  <span className="cd-nav-badge-soft">{wishlistIds.length}</span>
                )}
                {item.id === 'bookingStatus' && bookings.length > 0 && (
                  <span className="cd-nav-badge-soft">{bookings.length}</span>
                )}
                {item.id === 'travelDetails' && driverAssignments.length > 0 && (
                  <span className="cd-nav-badge">{driverAssignments.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="cd-logout-btn">
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/', { replace: true });
            }}
            className="cd-nav-item"
            style={{ color: '#f3c1c1' }}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="cd-main">
        <header className="cd-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="cd-menu-btn"
              aria-label="Toggle navigation menu"
            >
              <Menu size={19} />
            </button>
            <h2 style={{ fontSize: '1.18rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeNavLabel}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationBell onViewAll={() => goToTab('notifications')} />
            <div className="cd-topbar-user" onClick={() => goToTab('profile')}>
              <CustomerAvatar src={userProfile?.photoUrl} name={displayName} size={30} border="none" />
              <span className="cd-topbar-name" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--cd-forest-900)' }}>
                {displayName}
              </span>
            </div>
          </div>
        </header>

        <main className="cd-content page-fade-in">
          {/* Destination Details Nested View */}
          {detailDestinationId && (
            <CustomerDestinationDetails
              destinationId={detailDestinationId}
              groups={groups}
              wishlistIds={wishlistIds}
              selectedTripIds={selectedTripIdSet}
              onAddToMyTrips={handleAddToMyTrips}
              onGoToMyTrips={() => goToTab('trips')}
              onToggleWishlist={handleToggleWishlist}
              onBack={() => goToTab('destinations')}
              onBookTrip={(trip, availableTrips, dest) => openBookingModal(trip, availableTrips, dest)}
            />
          )}

          {/* 1. DASHBOARD HOME */}
          {!detailDestinationId && tab === 'overview' && (
            <CustomerOverview
              userProfile={userProfile}
              currentUser={currentUser}
              destinations={destinations}
              trips={trips}
              bookings={bookings}
              approvedBookings={approvedBookings}
              confirmedBookings={confirmedBookings}
              upcomingConfirmedTrips={upcomingConfirmedTrips}
              destMap={destMap}
              destStats={destStats}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onNavigateTab={goToTab}
              onNavigateBookingSub={goToBookingSub}
              onViewDestination={goToDestination}
              onBookTrip={(trip) => openBookingModal(trip)}
            />
          )}

          {/* 2. EXPLORE DESTINATIONS */}
          {!detailDestinationId && tab === 'destinations' && (
            <CustomerExplore
              destinations={destinations}
              destStats={destStats}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onViewDestination={goToDestination}
              loading={catalogLoading}
            />
          )}

          {/* 3. AVAILABLE TRIPS */}
          {!detailDestinationId && tab === 'trips' && (
            <CustomerTrips
              currentUser={currentUser}
              userProfile={userProfile}
              trips={trips}
              destinations={destinations}
              destMap={destMap}
              accommodationsMap={accommodationsMap}
              groups={groups}
              loading={catalogLoading}
              selectedItems={selectedTripRows}
              selectedTripsTableMissing={selectedTripsStatus.tableMissing}
              onAddToMyTrips={handleAddToMyTrips}
              onMultiTripSubmitted={() => goToBookingSub('requests')}
              onBookTrip={(trip) => openBookingModal(trip)}
              onViewDestination={goToDestination}
            />
          )}

          {/* 4. MY BOOKING STATUS (Combined 5-tab view) */}
          {!detailDestinationId && tab === 'bookingStatus' && (
            <CustomerBookingStatus
              subTab={bookingSubTab}
              focusBookingId={focusBookingId}
              onChangeSubTab={(sub) => {
                setSearchParams({ tab: 'bookingStatus', sub });
              }}
              bookings={bookings}
              payments={payments}
              trips={trips}
              groups={groups}
              destMap={destMap}
              approvedBookings={approvedBookings}
              paymentEligibleBookings={paymentEligibleBookings}
              confirmedBookings={confirmedBookings}
              historyBookings={historyBookings}
              onCancelBooking={handleCancelBooking}
              onSubmitPayment={handleSubmitPayment}
              onExploreTrips={() => goToTab('trips')}
              onViewDestination={goToDestination}
              onGoToTravelDetails={() => goToTab('travelDetails')}
            />
          )}

          {/* 4B. MY TRAVEL DETAILS (3 Connected Stages: Bookings, Contact Driver, Pickup Navigation) */}
          {!detailDestinationId && tab === 'travelDetails' && (
            <CustomerTravelDetails
              bookings={bookings}
              payments={payments}
              assignments={driverAssignments}
              destMap={destMap}
              tableMissing={assignmentsStatus.tableMissing}
              onGoToBookings={() => goToBookingSub('requests')}
              onExploreTrips={() => goToTab('trips')}
            />
          )}

          {/* 5. WISHLIST */}
          {!detailDestinationId && tab === 'wishlist' && (
            <CustomerWishlist
              destinations={destinations}
              wishlistIds={wishlistIds}
              destStats={destStats}
              tableMissing={wishlistStatus.tableMissing}
              loading={wishlistStatus.loading || catalogLoading}
              error={wishlistStatus.error}
              onToggleWishlist={handleToggleWishlist}
              onViewDestination={goToDestination}
              onExplore={() => goToTab('destinations')}
            />
          )}

          {/* 6. NOTIFICATIONS */}
          {!detailDestinationId && tab === 'notifications' && (
            <CustomerNotifications
              notifications={notifications}
              upcomingConfirmedTrips={upcomingConfirmedTrips}
              destMap={destMap}
              onMarkRead={(id) => markNotificationRead(currentUser.uid, id)}
              onMarkAllRead={() => markAllNotificationsRead(currentUser.uid)}
            />
          )}

          {/* 7. TRAVEL CALENDAR */}
          {!detailDestinationId && tab === 'calendar' && (
            <CustomerCalendar
              confirmedBookings={confirmedBookings}
              destMap={destMap}
              onViewTripDetails={handleCalendarTripClick}
              onExploreTrips={() => goToTab('trips')}
            />
          )}

          {/* 8. MY PROFILE */}
          {!detailDestinationId && tab === 'profile' && (
            <CustomerProfile
              currentUser={currentUser}
              userProfile={userProfile}
              onRefreshProfile={refreshProfile}
              savedPassengers={savedPassengers}
              passengersTableMissing={passengersStatus.tableMissing}
            />
          )}

          {/* 9. HELP & SUPPORT */}
          {!detailDestinationId && tab === 'support' && (
            <CustomerSupport
              currentUser={currentUser}
              userProfile={userProfile}
              bookings={bookings}
              tickets={tickets}
              ticketsTableMissing={ticketsStatus.tableMissing}
              ticketsLoading={ticketsStatus.loading}
            />
          )}
        </main>
      </div>

      {/* Unified Booking Request Modal */}
      <BookingRequestModal
        isOpen={Boolean(bookingModalState.trip)}
        onClose={() => setBookingModalState({ trip: null, availableTrips: [], destination: null })}
        trip={bookingModalState.trip}
        availableTrips={bookingModalState.availableTrips}
        destinationName={
          bookingModalState.destination?.name ||
          (bookingModalState.trip ? destMap[bookingModalState.trip.destinationId] : '')
        }
        defaultCategory={
          bookingModalState.destination?.category ||
          (bookingModalState.trip
            ? destinations.find((d) => d.id === bookingModalState.trip.destinationId)?.category || ''
            : '')
        }
        savedPassengers={savedPassengers}
        onViewBookings={() => goToBookingSub('requests')}
      />
    </div>
  );
}
