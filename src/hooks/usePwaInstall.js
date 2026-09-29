import { useState, useEffect, useCallback } from 'react';
import {
  getPwaInstallDismissed,
  setPwaInstallDismissed,
  getPwaUsageCount,
} from '@/utils/clientStorage';

/**
 * Detects whether the app is already installed / running in standalone mode.
 * Works for both Android (matchMedia) and iOS (navigator.standalone).
 */
function isAlreadyInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

/**
 * Returns true when we're confident this is iOS Safari (where
 * beforeinstallprompt never fires and we have to show manual instructions).
 */
function isIosSafari() {
  const ua = window.navigator.userAgent;
  const isIos = /iphone|ipad|ipod/i.test(ua);
  // navigator.standalone is only defined on iOS Safari
  const isSafari = !!(window.navigator.standalone !== undefined);
  return isIos && isSafari;
}

/**
 * usePwaInstall — manages the whole install-prompt lifecycle.
 *
 * Returns:
 *   canShowBanner  – true when the banner should be displayed
 *   isIos          – true on iOS Safari (show manual instructions instead of native prompt)
 *   triggerInstall – call on Android to show the native install sheet
 *   dismissBanner  – call when user taps ✕ (or after install confirmed)
 */
export function usePwaInstall() {
  // The deferred beforeinstallprompt event (Android/Chrome only)
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => getPwaInstallDismissed());
  const [usageCount, setUsageCount] = useState(() => getPwaUsageCount());
  const [installed, setInstalled] = useState(() => isAlreadyInstalled());

  const ios = isIosSafari();

  // Capture the beforeinstallprompt event on Android/Chrome
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault(); // Stop the browser's mini-infobar from appearing
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Listen for the user actually installing the app — dismiss permanently
  useEffect(() => {
    const handler = () => {
      setPwaInstallDismissed();
      setInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handler);
    return () => window.removeEventListener('appinstalled', handler);
  }, []);

  // Re-read usage count from storage whenever it might have changed.
  // App.jsx increments it then calls this via a custom event.
  useEffect(() => {
    const handler = () => setUsageCount(getPwaUsageCount());
    window.addEventListener('pwa-usage-incremented', handler);
    return () => window.removeEventListener('pwa-usage-incremented', handler);
  }, []);

  /**
   * canShowBanner is true when ALL of:
   *  • The user hasn't dismissed the banner before
   *  • The app isn't already installed
   *  • The user has used the app at least once (created/joined a room)
   *  • The platform supports installation:
   *      - Android: we have a deferred prompt (Chrome fired beforeinstallprompt)
   *      - iOS: it's iOS Safari
   */
  const canShowBanner =
    !dismissed &&
    !installed &&
    usageCount >= 1 &&
    (deferredPrompt !== null || ios);

  /** Trigger the native Android install sheet. No-op on iOS. */
  const triggerInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setPwaInstallDismissed();
      setInstalled(true);
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  /** Permanently hide the banner. */
  const dismissBanner = useCallback(() => {
    setPwaInstallDismissed();
    setDismissed(true);
  }, []);

  return { canShowBanner, isIos: ios, triggerInstall, dismissBanner };
}
