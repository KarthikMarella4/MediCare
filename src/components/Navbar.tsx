import { Link, useLocation } from 'react-router-dom';
import { FiHome, FiUpload, FiFileText, FiCalendar } from 'react-icons/fi';
import styles from './Navbar.module.css';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: FiHome },
  { to: '/upload', label: 'Analyze', icon: FiUpload },
  { to: '/compare', label: 'Results', icon: FiFileText },
  { to: '/schedule', label: 'Schedule', icon: FiCalendar },
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <>
      <nav className={styles.navbar}>
        <div className={styles.container}>
          <Link to="/" className={styles.logo}>
            <img src="/logo.png" alt="MediCare logo" className={styles.logoImg} />
            <span className={styles.logoText}>
              <span style={{ color: '#1e3884' }}>Medi</span>
              <span style={{ color: '#00a292' }}>Care</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <div className={styles.links}>
            {NAV_ITEMS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`${styles.link} ${pathname === to ? styles.active : ''}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Tab Bar */}
      <nav className={styles.bottomNav} aria-label="Primary">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const isActive = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`${styles.tabItem} ${isActive ? styles.tabActive : ''}`}
            >
              <Icon className={styles.tabIcon} />
              <span className={styles.tabLabel}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
