import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DocsLayout from './components/DocsLayout';
import ScrollToTop from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import DocPage from './pages/DocPage';

function AnimatedRoutes() {
  const location = useLocation();
  // Do NOT wrap these in <AnimatePresence mode="wait">. The docs branch is a
  // bare <Routes> with no exit animation, so AnimatePresence kept the stale
  // docs element (frozen at the old location) on screen when navigating to
  // home: the URL changed but the page never did.
  // Likewise, don't key <Routes> itself — that remounts the whole route tree
  // (including DocsLayout's Outlet) on every navigation.
  const isHome = location.pathname === '/' || !location.pathname.startsWith('/docs');
  return isHome ? (
    <motion.div
      key="home"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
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
  );
}

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export default function App() {
  return (
    <BrowserRouter basename={basename === '/' ? undefined : basename}>
      <ScrollToTop />
      <Navbar />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}
