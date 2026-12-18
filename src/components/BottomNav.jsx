import { NavLink } from 'react-router-dom';
import useAlbumEstado from '../hooks/useAlbumEstado';

const NAV = [
  { to: '/',          end: true,  icon: '🏕️', label: 'Recorrido'  },
  { to: '/escanear',  end: false, icon: '📷', label: 'Escanear'   },
  { to: '/pasaporte', end: false, icon: '📖', label: 'Pasaporte'  },
  { to: '/album',     end: false, icon: '🦋', label: 'Álbum'      },
];

export default function BottomNav() {
  const { estado } = useAlbumEstado();
  const nuevas = estado?.nuevas.length ?? 0;

  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {NAV.map(({ to, end, icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}
          aria-label={to === '/album' && nuevas > 0 ? `${label}, ${nuevas} especies nuevas` : label}
        >
          <span className="bottom-nav-icon" aria-hidden="true">{icon}</span>
          {to === '/album' && nuevas > 0 && (
            <span className="bottom-nav-badge" aria-hidden="true">{nuevas > 99 ? '99+' : nuevas}</span>
          )}
          <span className="bottom-nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
