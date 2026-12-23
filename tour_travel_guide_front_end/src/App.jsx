import { Routes, Route, Navigate } from "react-router-dom";

import UserRegister from "./pages/auth/UserRegister";
import UserLogin from "./pages/auth/Login";

import FrontendLayout from "./components/layout/FrontendLayout";

import Home from "./pages/Home";
import HotelBooking from "./pages/hotels/HotelBooking";
import HotelDetail from "./pages/hotels/HotelDetail";
import Destination from "./pages/destinations/Destination";
import MyBookings from "./pages/booking/MyBookings";
import DestinationDetail from "./pages/destinations/DestinationDetail";
import Package from "./pages/package/Packages";
import PackageDetail from "./pages/package/PackageDetail";
import Favorites from "./pages/favorites/Favorites";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ChangePassword from "./pages/profile/ChangePassword";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/profile/Profile";
import ItineraryPlanner from "./components/itinerary/ItineraryPlanner";
import AdminGuard from "./admin/AdminGuard";
import AdminLayout from "./admin/AdminLayout";
import AdminDashboard from "./admin/AdminDashboard";
import AdminDestinations from "./admin/AdminDestinations";
import AdminDestinationForm from "./admin/AdminDestinationForm";
import AdminLocations from "./admin/AdminLocations";
import AdminLocationForm from "./admin/AdminLocationForm";
import AdminHotels from "./admin/AdminHotels";
import AdminHotelForm from "./admin/AdminHotelForm";
import AdminLogin from "./admin/AdminLogin";
import AdminRegions from "./admin/AdminRegions";
import AdminRegionForm from "./admin/AdminRegionForm";
import AdminBookings from "./admin/AdminBookings";

import AdminCategories from "./admin/AdminCategories";
import AdminEvents from "./admin/AdminEvents";
import AdminTransportation from "./admin/AdminTransportation";
const App = () => {
  return (
    <Routes>
      <Route element={<FrontendLayout />}>
        <Route path="/" element={<Home />} />

        <Route path="/destinations" element={<Destination />} />

        <Route path="/destinations/:id" element={<DestinationDetail />} />

        <Route path="/hotels" element={<HotelBooking />} />
        <Route path="/hotels/:id" element={<HotelDetail />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/packages" element={<Package />} />
        <Route path="/packages/:id" element={<PackageDetail />} />
        <Route path="/planner" element={<ItineraryPlanner />} />

        <Route path="/favorites" element={<Favorites></Favorites>}></Route>
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <AdminGuard>
            <AdminLayout />
          </AdminGuard>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="destinations" element={<AdminDestinations />} />
        <Route path="destinations/new" element={<AdminDestinationForm />} />
        <Route
          path="destinations/:id/edit"
          element={<AdminDestinationForm />}
        />
        <Route path="locations" element={<AdminLocations />} />
        <Route path="locations/new" element={<AdminLocationForm />} />
        <Route path="locations/:id/edit" element={<AdminLocationForm />} />

        <Route path="hotels" element={<AdminHotels />} />
        <Route path="hotels/new" element={<AdminHotelForm />} />
        <Route path="hotels/:id/edit" element={<AdminHotelForm />} />

        <Route path="bookings" element={<AdminBookings />} />
<Route path="categories" element={<AdminCategories />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="transportation" element={<AdminTransportation />} />

        <Route path="regions" element={<AdminRegions />} />
        <Route path="regions/new" element={<AdminRegionForm />} />
        <Route path="regions/:id/edit" element={<AdminRegionForm />} />

        <Route path="regions" element={<AdminRegions />} />
        <Route path="regions/new" element={<AdminRegionForm />} />
        <Route path="regions/:id/edit" element={<AdminRegionForm />} />
      </Route>
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route
        path="/change-password"
        element={
          <ProtectedRoute>
            <ChangePassword />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<UserLogin />} />
      <Route path="/register" element={<UserRegister />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
