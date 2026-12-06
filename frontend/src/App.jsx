import { useEffect, useState } from "react";
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { DEMO } from "./api";
import { AuthProvider } from "./auth";
import { I18nProvider } from "./i18n";
import { ToastProvider, ease } from "./ui/kit";
import { Assistant, CommandPalette, Footer, Nav, ScrollProgress } from "./ui/Layout";
import Home from "./pages/Home";
import { Opportunities, Skills, Tourism } from "./pages/Catalogue";
import Places from "./pages/Places";
import District from "./pages/District";
import { Cursor, Curtain, IntroLoader, SmoothScroll, scrollTop } from "./ui/motion";
import { DestinationDetail, OppDetail, SkillDetail } from "./pages/Details";
import { About, Login, NotFound, Register } from "./pages/Static";
import Dashboard, { RequireAuth } from "./pages/Dashboards";
import Admin from "./pages/Admin";
import { Applications, Notifications, Profile, Settings } from "./pages/Account";

// The preview runs inside a hosted frame that controls the URL, so it keeps routes in memory.
const Router = DEMO ? MemoryRouter : BrowserRouter;

function Page({ children }) {
  const loc = useLocation();
  return (
    <motion.main initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: 0.25 } }}
      exit={{ opacity: 0, y: -12, transition: { duration: 0.35, ease } }}>
      {children}
      <Curtain id={loc.pathname} />
    </motion.main>
  );
}

function AnimatedRoutes() {
  const loc = useLocation();
  useEffect(() => { scrollTop(); }, [loc.pathname]);
  const P = (el) => <Page>{el}</Page>;
  const A = (el, role) => <Page><RequireAuth role={role}>{el}</RequireAuth></Page>;
  return (
    <AnimatePresence mode="wait">
      <Routes location={loc} key={loc.pathname}>
        <Route path="/" element={P(<Home />)} />
        <Route path="/about" element={P(<About />)} />
        <Route path="/places" element={P(<Places />)} />
        <Route path="/regions" element={<Navigate to="/places" replace />} />
        <Route path="/regions/:slug" element={P(<District />)} />
        <Route path="/skills" element={P(<Skills />)} />
        <Route path="/skills/:slug" element={P(<SkillDetail />)} />
        <Route path="/training" element={P(<Opportunities kind="training" />)} />
        <Route path="/training/:id" element={P(<OppDetail kind="training" />)} />
        <Route path="/apprenticeships" element={P(<Opportunities kind="apprenticeship" />)} />
        <Route path="/apprenticeships/:id" element={P(<OppDetail kind="apprenticeship" />)} />
        <Route path="/jobs" element={P(<Opportunities kind="job" />)} />
        <Route path="/jobs/:id" element={P(<OppDetail kind="job" />)} />
        <Route path="/tourism" element={P(<Tourism />)} />
        <Route path="/tourism/:slug" element={P(<DestinationDetail />)} />
        <Route path="/login" element={P(<Login />)} />
        <Route path="/register" element={P(<Register />)} />
        <Route path="/dashboard" element={A(<Dashboard />)} />
        <Route path="/admin" element={A(<Admin />, "admin")} />
        <Route path="/profile" element={A(<Profile />)} />
        <Route path="/notifications" element={A(<Notifications />)} />
        <Route path="/applications" element={A(<Applications />)} />
        <Route path="/settings" element={A(<Settings />)} />
        <Route path="*" element={P(<NotFound />)} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  const [search, setSearch] = useState(false);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch((s) => !s); } };
    // ripple on every .btn click
    const rip = (e) => {
      const b = e.target.closest?.(".btn"); if (!b) return;
      const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), sp = document.createElement("span");
      sp.className = "ripple"; sp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      b.appendChild(sp); setTimeout(() => sp.remove(), 700);
    };
    window.addEventListener("keydown", k); window.addEventListener("pointerdown", rip);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("pointerdown", rip); };
  }, []);
  return (
    <Router>
      <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <IntroLoader />
          <SmoothScroll />
          <Cursor />
          <ScrollProgress />
          <Nav onSearch={() => setSearch(true)} />
          <AnimatedRoutes />
          <Footer />
          <CommandPalette open={search} onClose={() => setSearch(false)} />
          <Assistant />
        </AuthProvider>
      </ToastProvider>
      </I18nProvider>
    </Router>
  );
}
