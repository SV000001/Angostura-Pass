import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

import Home          from './pages/Home';
import StationDetail from './pages/StationDetail';
import Passport      from './pages/Passport';
import Album         from './pages/Album';
import QrScan        from './pages/QrScan';
import Admin         from './pages/Admin';
import AdminRoute    from './components/AdminRoute';

import BottomNav      from './components/BottomNav';
import InstallBanner  from './components/InstallBanner';
import OfflineBanner  from './components/OfflineBanner';

import { setupInstallPrompt } from './services/installPrompt';
import { iniciarSincronizacionEstaciones } from './services/stationService';

function App() {
  const location = useLocation();
  const esAdmin = location.pathname.startsWith('/admin');

  // Configurar instalación PWA y escucha en tiempo real de estaciones (Firestore)
  useEffect(() => {
    setupInstallPrompt();
    const detenerSyncEstaciones = iniciarSincronizacionEstaciones();
    return () => {
      detenerSyncEstaciones();
    };
  }, []);

  return (
    <>
      {/* Banners fijos en la parte superior */}
      <OfflineBanner />
      {!esAdmin && <InstallBanner />}

      {/* Rutas de la aplicación */}
      <Routes>
        <Route path="/"             element={<Home />} />
        <Route path="/estacion/:id" element={<StationDetail />} />
        <Route path="/escanear"     element={<QrScan />} />
        <Route path="/pasaporte"    element={<Passport />} />
        <Route path="/album"        element={<Album />} />
        <Route path="/admin/*"     element={<AdminRoute><Admin /></AdminRoute>} />
      </Routes>

      {/* Barra de navegación inferior fija (oculta en vista /admin) */}
      {!esAdmin && <BottomNav />}
    </>
  );
}

export default App;
