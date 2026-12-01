import React, { useEffect, lazy, Suspense } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";

// Eagerly loaded — tiny, always needed on first paint
import Landing from "./components/Landing/Landing";
const Login = lazy(() => import("./components/Login/Login"));
const Onboarding = lazy(() => import('./components/Onboarding/Onboarding'));
const Family = lazy(() => import("./components/Today/Family"));
const Today = lazy(() => import("./components/Today/Today"));
const Copilot = lazy(() => import("./components/Copilot/Copilot"));
const CareBrief = lazy(() => import("./components/Today/CareBrief"));
const CareHome = lazy(() => import("./components/Today/CareHome"));
const CareWorkspace = lazy(() => import('./components/Today/CareWorkspace'));
const Reminders = lazy(() => import('./components/Today/Reminders'));
const Community = lazy(() => import('./components/Community/Community'));
const PetActivities = lazy(() => import('./components/Today/PetActivities'));
const Learn = lazy(() => import('./components/Today/Learn'));
const MapsBootstrap = lazy(() => import('./components/Resources/MapsBootstrap'));
const Saved = lazy(() => import('./components/Today/Saved'));
const RecordImport = lazy(() => import('./features/growth/RecordImport'));
const SafetyCard = lazy(() => import('./features/growth/SafetyCard'));
const WeeklyCard = lazy(() => import('./features/growth/WeeklyCard'));
const StarterPlan = lazy(() => import('./features/growth/StarterPlan'));
const Handover = lazy(() => import('./features/growth/Handover'));
const PublicSharedPage = lazy(() => import('./features/growth/PublicSharedPage'));
const InvitationPreview = lazy(() => import('./features/growth/InvitationPreview'));
const Discover = lazy(() => import("./components/Today/Discover"));
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
import NotFound from "./components/NotFound/NotFound";
import PR from "./components/PR/PR";
import ScrollToTop from "./UI/ScrollToTop";
import UpdateNotification from "./components/PWA/UpdateNotification";
import ConnectionStatus from "./components/PWA/ConnectionStatus";
import { PWAUpdateProvider } from "./hooks/usePWAUpdate";
import RouteLoadBoundary from "./components/Errors/RouteLoadBoundary";
import GlobalSearch from "./components/Search/GlobalSearch";
import PawLoader from "./components/Loaders/PawLoader";
import LaunchSplash from "./components/Loaders/LaunchSplash";
import CopilotShortcut from "./components/Copilot/CopilotShortcut";

// Lazy-loaded route chunks — only downloaded when the route is visited
const Home              = lazy(() => import("./components/Home/Home"));
const loadProfile       = () => import("./components/Profile/Profile");
const Profile           = lazy(loadProfile);
const NearbyMates       = lazy(() => import("./components/NearbyMates/NearbyMates"));
const AdoptPet          = lazy(() => import("./components/AdoptPet/AdoptPet"));
const PetDetail         = lazy(() => import("./components/NearbyMates/PetDetail"));
const PetProfile        = lazy(() => import("./components/PetProfile/PetProfile"));
const PetDetailsPage    = lazy(() => import("./components/PetDetails/PetDetailsPage"));
const AboutUs           = lazy(() => import("./components/AboutUs/AboutUs"));
const ContactUs         = lazy(() => import("./components/ContactUs/ContactUs"));
const OurTeam           = lazy(() => import("./components/OurTeam/OurTeam"));
const PrivacyPolicy     = lazy(() => import("./components/PrivacyPolicy/PrivacyPolicy"));
const TermsAndConditions= lazy(() => import("./components/TermsAndConditions/TermsAndConditions"));
const CookiePolicy      = lazy(() => import("./components/CookiePolicy/CookiePolicy"));
const ResourcesPage     = lazy(() => import("./components/Resources/Resources"));
const ResourceDetail    = lazy(() => import("./components/Resources/ResourceDetail"));
const FAQ               = lazy(() => import("./components/FAQ/FAQ"));
const TestNotifications = lazy(() => import("./components/TestNotifications/TestNotifications"));
const LostAndFound      = lazy(() => import("./components/LostAndFound/LostAndFound"));
const PetSelector       = lazy(() => import("./components/MyPets/PetSelector"));
const PetDashboard      = lazy(() => import("./components/MyPets/PetDashboard"));
const PlaceTaggingPage  = lazy(() => import("./components/PlaceTagging/PlaceTaggingPage"));
const NotificationsInbox = lazy(() => import("./components/Notifications/NotificationsInbox"));
const Storefront = lazy(() => import("./features/ecommerce/components/Storefront"));
const CommerceMarketplace = lazy(() => import("./features/commerce/shop/CommerceMarketplace"));
const ProductDetail = lazy(() => import("./features/commerce/shop/ProductDetail"));
const StorePage = lazy(() => import("./features/commerce/shop/StorePage"));
const CartPage = lazy(() => import("./features/commerce/shop/CartPage"));
const CheckoutPage = lazy(() => import("./features/commerce/shop/CheckoutPage"));
const OrdersPage = lazy(() => import("./features/commerce/shop/OrdersPage"));
const OrderDetail = lazy(() => import("./features/commerce/shop/OrdersPage").then((module) => ({ default: module.OrderDetail })));
const VendorRegister = lazy(() => import("./features/commerce/vendor/VendorRegister"));
const VendorOnboarding = lazy(() => import("./features/commerce/vendor/VendorOnboarding"));
const VendorStatus = lazy(() => import("./features/commerce/vendor/VendorStatus"));
const AdminVendors = lazy(() => import("./features/commerce/admin/AdminVendors"));
const AdminVendorDetail = lazy(() => import("./features/commerce/admin/AdminVendorDetail"));
const SellerDashboard = lazy(() => import("./features/commerce/vendor/SellerDashboard"));
const VendorProducts = lazy(() => import("./features/commerce/vendor/VendorProducts"));
const ProductEditor = lazy(() => import("./features/commerce/vendor/ProductEditor"));
const VendorOrders = lazy(() => import("./features/commerce/vendor/VendorOrders"));
const StoreProfileEditor = lazy(() => import("./features/commerce/vendor/StoreProfileEditor"));
const AdminOrders = lazy(() => import("./features/commerce/admin/AdminOrders"));
const AdminCarts = lazy(() => import("./features/commerce/admin/AdminCarts"));
const AdminProducts = lazy(() => import("./features/commerce/admin/AdminProducts"));
const AdminCommerceDashboard = lazy(() => import("./features/commerce/admin/AdminCommerceDashboard"));
const AdminCoupons = lazy(() => import("./features/commerce/admin/AdminCoupons"));
const AdminUsers = lazy(() => import("./features/commerce/admin/AdminUsers"));

// Challenge feature
const ChallengeHomeBanner   = lazy(() => import("./features/challenge/components/ChallengeHomeBanner"));
const ChallengeSubmitScreen = lazy(() => import("./features/challenge/components/ChallengeSubmitScreen"));
const ChallengeFeed         = lazy(() => import("./features/challenge/components/ChallengeFeed"));
const ChallengeLeaderboard  = lazy(() => import("./features/challenge/components/ChallengeLeaderboard"));

// Quiz feature
const QuizScreen      = lazy(() => import("./features/quiz/components/QuizScreen"));
const QuizResults     = lazy(() => import("./features/quiz/components/QuizResults"));
const QuizLeaderboard = lazy(() => import("./features/quiz/components/QuizLeaderboard"));

// Activity page
const ActivityPage = lazy(() => import("./features/activity/ActivityPage"));


import { initializeBadgeManagement } from "./services/badgeService";
import { createPushRegistrationSync } from "./services/pushRegistration.mjs";
import { initializeForegroundNotifications, requestNotificationPermission } from "./services/notificationService";
import { auth } from "./firebase";
import { recordEngagementOpen } from "./services/engagementService";
import { initializeProductAnalytics, trackProductEvent } from "./services/productAnalytics";
const NotificationSettings = lazy(() => import("./components/Notifications/NotificationSettings"));
import { getStoreSlugFromHost } from "./features/ecommerce/services/ecommerceService";
import { RequireApprovedVendor, RequireAuth, RequireRole } from "./features/commerce/auth/commerceGuards";

function AppContent() {
  // Scheduled care notifications are owned by the backend.
  const location = useLocation();
  const subdomainStoreSlug = getStoreSlugFromHost();
  useEffect(() => initializeProductAnalytics(), []);
  useEffect(() => { trackProductEvent('feature_opened'); }, [location.pathname]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (['push', 'email'].includes(params.get('notificationSource'))) {
      if (params.get('notificationId')) recordEngagementOpen(params.get('notificationId'));
      params.delete('notificationId');
      sessionStorage.setItem('pawppy_notification_open_pending', 'true');
      trackProductEvent('notification_opened').then((recorded) => { if (recorded) sessionStorage.removeItem('pawppy_notification_open_pending'); });
      params.delete('notificationSource');
      const query = params.toString();
      window.history.replaceState(window.history.state, '', `${location.pathname}${query ? '?' + query : ''}${location.hash}`);
    }
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    // Initialize badge management for PWA
    initializeBadgeManagement();
    initializeForegroundNotifications();

    const syncPush = createPushRegistrationSync({ getUser: () => auth.currentUser, register: requestNotificationPermission });
    const unsubscribeAuth = auth.onAuthStateChanged(() => { syncPush(); });
    const reconnectPush = () => { syncPush({ forceRetry: true }); };
    const resumePush = () => { if (document.visibilityState === 'visible') syncPush(); };
    window.addEventListener('online', reconnectPush);
    window.addEventListener('focus', resumePush);
    document.addEventListener('visibilitychange', resumePush);

    return () => {
      unsubscribeAuth();
      window.removeEventListener('online', reconnectPush);
      window.removeEventListener('focus', resumePush);
      document.removeEventListener('visibilitychange', resumePush);
    };
  }, []);

  useEffect(() => {
    if (["/", "/login", "/onboarding"].includes(location.pathname) || !auth.currentUser) return;
    // Profile is a primary bottom-navigation destination. Warm its route chunk
    // after the first paint so the first tap does not wait for a network fetch.
    const preload = () => { loadProfile().catch(() => {}); };
    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(preload, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(preload, 800);
    return () => window.clearTimeout(timerId);
  }, [location.pathname]);

  return (
    <div>
      <LaunchSplash />
      <ScrollToTop />
      {/^\/(resource|resources|services|place-tagging|lost-and-found)(\/|$)/.test(location.pathname) && <Suspense fallback={null}><MapsBootstrap /></Suspense>}
      <UpdateNotification />
      {location.pathname !== "/" && <GlobalSearch />}
      <div className="app-frame flex flex-col">
        <Header />
        <ConnectionStatus />
        <main id="app-content" className={`flex-grow ${["/", "/login", "/onboarding"].includes(location.pathname) ? "" : "app-main"}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={location.pathname === "/" ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.18,
                ease: [0.25, 0.46, 0.45, 0.94],
              }}
              className={`app-route ${["/", "/login", "/onboarding"].includes(location.pathname) ? "" : "app-feature-theme"}`}
            >
              <Suspense fallback={<PawLoader fullScreen />}>
                {subdomainStoreSlug ? (
                  <Storefront subdomainSlug={subdomainStoreSlug} />
                ) : (
                <Routes location={location}>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/onboarding" element={<PR><Onboarding /></PR>} />
                <Route path="/today" element={<PR><Today /></PR>} />
                <Route path="/copilot" element={<PR><Copilot /></PR>} />
                <Route path="/family" element={<PR><Family /></PR>} />
                <Route path="/care/:petId/visit" element={<PR><CareBrief /></PR>} />
                <Route path="/care" element={<PR><CareHome /></PR>} />
                <Route path="/care/:petId" element={<PR><CareWorkspace /></PR>} />
                <Route path="/reminders" element={<PR><Reminders /></PR>} />
                <Route path="/community" element={<PR><Community /></PR>} />
                <Route path="/learn/activities" element={<PR><PetActivities /></PR>} />
                <Route path="/learn/activities/:activityId" element={<PR><PetActivities /></PR>} />
                <Route path="/learn" element={<PR><Learn /></PR>} />
                <Route path="/saved" element={<PR><Saved /></PR>} />
                <Route path="/DogResources" element={<Navigate to="/resource" replace />} />
                <Route path="/CatResources" element={<Navigate to="/resource" replace />} />
                <Route path="/resources" element={<Navigate to="/resource" replace />} />
                <Route path="/services" element={<PR><ResourcesPage /></PR>} />
                <Route path="/adopt-pets/:petId" element={<PR><AdoptPet /></PR>} />
                <Route path="/care/:petId/import" element={<PR><RecordImport /></PR>} />
                <Route path="/care/:petId/safety" element={<PR><SafetyCard /></PR>} />
                <Route path="/care/:petId/week" element={<PR><WeeklyCard /></PR>} />
                <Route path="/care/:petId/start" element={<PR><StarterPlan /></PR>} />
                <Route path="/family/handover" element={<PR><Handover /></PR>} />
                <Route path="/found/:token" element={<PublicSharedPage kind="safety" />} />
                <Route path="/week/:token" element={<PublicSharedPage kind="week" />} />
                <Route path="/invite/:ownerId/:token" element={<InvitationPreview />} />
                <Route path="/discover" element={<PR><Discover /></PR>} />
                <Route path="/settings" element={<PR><NotificationSettings /></PR>} />

            {/* Pet-first landing — replaces /dashboard */}
            <Route
              path="/my-pets"
              element={
                <PR>
                  <PetSelector />
                </PR>
              }
            />
            <Route
              path="/my-pets/:petId"
              element={
                <PR>
                  <PetDashboard />
                </PR>
              }
            />

            {/* Legacy redirect so old bookmarks/links still work */}
            <Route path="/dashboard" element={<Navigate to="/today" replace />} />

            <Route
              path="/faq"
              element={
                <PR>
                  <FAQ />
                </PR>
              }
            />
            <Route
              path="/profile"
              element={
                <PR>
                  <Profile />
                </PR>
              }
            />
            <Route
              path="/notifications"
              element={
                <PR>
                  <NotificationsInbox />
                </PR>
              }
            />
            <Route
              path="/nearby-mates"
              element={
                <PR>
                  <NearbyMates />
                </PR>
              }
            />
            <Route
              path="/pet-detail/:petId"
              element={
                <PR>
                  <PetDetail />
                </PR>
              }
            />
            <Route
              path="/pet-details/:petId"
              element={
                <PR>
                  <PetDetailsPage />
                </PR>
              }
            />
            <Route
              path="/pet/:slug"
              element={<PetProfile />}
            />
            <Route
              path="/resource"
              element={
                <PR>
                  <ResourcesPage />
                </PR>
              }
            />
            <Route
              path="/shop"
              element={
                <PR>
                  <CommerceMarketplace />
                </PR>
              }
            />
            <Route path="/products/:slug" element={<PR><ProductDetail /></PR>} />
            <Route path="/store/:slug" element={<PR><StorePage /></PR>} />
            <Route
              path="/shop/seller"
              element={
                <Navigate to="/vendor/register" replace />
              }
            />
            <Route path="/cart" element={<RequireAuth><CartPage /></RequireAuth>} />
            <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
            <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
            <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
            <Route path="/shop/store/:storeSlug" element={<PR><Storefront /></PR>} />
            <Route path="/shop/:storeSlug/:productId" element={<PR><Storefront /></PR>} />
            <Route path="/pawppy-admin/vendors" element={<Navigate to="/admin/vendors" replace />} />
            <Route path="/vendor/register" element={<VendorRegister />} />
            <Route path="/vendor/onboarding" element={<RequireRole role="vendor"><VendorOnboarding /></RequireRole>} />
            <Route path="/vendor/status" element={<RequireAuth><VendorStatus /></RequireAuth>} />
            <Route path="/vendor/dashboard" element={<RequireApprovedVendor><SellerDashboard /></RequireApprovedVendor>} />
            <Route path="/vendor/products" element={<RequireApprovedVendor><VendorProducts /></RequireApprovedVendor>} />
            <Route path="/vendor/products/new" element={<RequireApprovedVendor><ProductEditor /></RequireApprovedVendor>} />
            <Route path="/vendor/products/:id/edit" element={<RequireApprovedVendor><ProductEditor /></RequireApprovedVendor>} />
            <Route path="/vendor/orders" element={<RequireApprovedVendor><VendorOrders /></RequireApprovedVendor>} />
            <Route path="/vendor/store" element={<RequireApprovedVendor><StoreProfileEditor /></RequireApprovedVendor>} />
            <Route path="/admin/vendors" element={<RequireRole role="admin"><AdminVendors /></RequireRole>} />
            <Route path="/admin/vendors/:id" element={<RequireRole role="admin"><AdminVendorDetail /></RequireRole>} />
            <Route path="/admin/commerce" element={<RequireRole role="admin"><AdminCommerceDashboard /></RequireRole>} />
            <Route path="/admin/orders" element={<RequireRole role="admin"><AdminOrders /></RequireRole>} />
            <Route path="/admin/carts" element={<RequireRole role="admin"><AdminCarts /></RequireRole>} />
            <Route path="/admin/products" element={<RequireRole role="admin"><AdminProducts /></RequireRole>} />
            <Route path="/admin/coupons" element={<RequireRole role="admin"><AdminCoupons /></RequireRole>} />
            <Route path="/admin/users" element={<RequireRole role="admin"><AdminUsers /></RequireRole>} />
            <Route
              path="/resources/:id"
              element={
                <PR>
                  <ResourceDetail />
                </PR>
              }
            />
            <Route
              path="/adopt-pets"
              element={
                <PR>
                  <AdoptPet />
                </PR>
              }
            />
            <Route
              path="/about-us"
              element={
                <PR>
                  <AboutUs />
                </PR>
              }
            />
            <Route
              path="/contact-us"
              element={<ContactUs />}
            />
            <Route
              path="/our-team"
              element={
                <PR>
                  <OurTeam />
                </PR>
              }
            />
            <Route
              path="/privacy-policy"
              element={<PrivacyPolicy />}
            />
            <Route
              path="/terms-and-conditions"
              element={<TermsAndConditions />}
            />
            <Route
              path="/cookie-policy"
              element={<CookiePolicy />}
            />
            <Route
              path="/test-notifications"
              element={
                <PR>
                  <TestNotifications />
                </PR>
              }
            />
            <Route
              path="/lost-and-found"
              element={
                <PR>
                  <LostAndFound />
                </PR>
              }
            />
            <Route
              path="/place-tagging"
              element={
                <PR>
                  <PlaceTaggingPage />
                </PR>
              }
            />
            {/* Challenge routes */}
            <Route path="/challenge" element={<PR><ChallengeHomeBanner /></PR>} />
            <Route path="/challenge/submit" element={<PR><ChallengeSubmitScreen /></PR>} />
            <Route path="/challenge/feed" element={<PR><ChallengeFeed /></PR>} />
            <Route path="/challenge/leaderboard" element={<PR><ChallengeLeaderboard /></PR>} />

            {/* Quiz routes */}
            <Route path="/quiz" element={<PR><QuizScreen /></PR>} />
            <Route path="/quiz/play" element={<PR><QuizScreen /></PR>} />
            <Route path="/quiz/results" element={<PR><QuizResults /></PR>} />
            <Route path="/quiz/leaderboard" element={<PR><QuizLeaderboard /></PR>} />

            {/* Activity history */}
            <Route path="/activity" element={<PR><ActivityPage /></PR>} />

            <Route path="*" element={<NotFound />} />
              </Routes>
                )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <CopilotShortcut />
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return <MotionConfig reducedMotion="user"><PWAUpdateProvider><RouteLoadBoundary><AppContent /></RouteLoadBoundary></PWAUpdateProvider></MotionConfig>;
}
