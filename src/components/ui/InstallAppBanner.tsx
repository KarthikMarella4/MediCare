import { useEffect, useState } from 'react';
import { FiDownload, FiX } from 'react-icons/fi';
import styles from './InstallAppBanner.module.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'medicare_install_dismissed';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY) === 'true') return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, 'true');
  };

  if (!visible) return null;

  return (
    <div className={styles.banner} role="dialog" aria-label="Install MediCare app">
      <img src="/logo.png" alt="MediCare" className={styles.logo} />
      <div className={styles.text}>
        <div className={styles.title}>
          Install <span style={{ color: '#1e3884' }}>Medi</span>
          <span style={{ color: '#00a292' }}>Care</span>
        </div>
        <div className={styles.subtitle}>Add to your home screen for quick access</div>
      </div>
      <button type="button" className={styles.installBtn} onClick={handleInstall}>
        <FiDownload /> Install
      </button>
      <button type="button" className={styles.closeBtn} onClick={handleDismiss} aria-label="Dismiss">
        <FiX />
      </button>
    </div>
  );
}
