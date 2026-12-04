import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DocsLayout from './components/DocsLayout';
import ScrollToTop from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import DocPage from './pages/DocPage';

function AnimatedRoutes() {
  const location = useLocation();
  // Key only the non-docs animated wrappers, not <Routes> itself.
  // Keying <Routes> caused the entire route tree (including DocsLayout's
  // Outlet) to unmount/remount on every navigation, so /docs children had
  // no matched route on first client-side entry and appeared blank until a
  // hard refresh re-ran the full match from scratch.
  const isHome = location.pathname === '/' || !location.pathname.startsWith('/docs');
  return (
    <AnimatePresence mode="wait">
      {isHome ? (
        <motion.div
          key="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Routes location={location}>
            <Route path="/" element={<><HomePage /><Footer /></>} />
            <Route path="*" element={<><HomePage /><Footer /></>} />
          </Routes>
        </motion.div>
      ) : (
        <Routes location={location}>
          <Route path="/docs" element={<DocsLayout />}>
            <Route index element={<DocPage />} />
            <Route path="*" element={<DocPage />} />
          </Route>
          <Route path="*" element={<><HomePage /><Footer /></>} />
        </Routes>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/Patronus/vyanadb-docs">
      <ScrollToTop />
      <Navbar />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}
