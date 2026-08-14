import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import ProductLayout from './components/ProductLayout';
import CategoryPage from './pages/CategoryPage';
import Founders from './pages/Founders';
import Careers from './pages/Careers';
import About from './pages/About';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMedia from './pages/admin/AdminMedia';
import AdminSettings from './pages/admin/AdminSettings';
import AdminCategories from './pages/admin/AdminCategories';
import AdminProducts from './pages/admin/AdminProducts';
import AdminInquiries from './pages/admin/AdminInquiries';
import AdminSocial from './pages/admin/AdminSocial';
import AdminLayout from './components/admin/AdminLayout';
import ProtectedRoute from './components/admin/ProtectedRoute';
import './index.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<ProductLayout />}>
        <Route path="/founders" element={<Founders />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/about" element={<About />} />
        {/* Dynamic Category Page */}
        <Route path="/:slug" element={<CategoryPage />} />
      </Route>
      
      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="media" element={<AdminMedia />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="inquiries" element={<AdminInquiries />} />
          <Route path="social" element={<AdminSocial />} />
          {/* Add more admin routes here */}
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
