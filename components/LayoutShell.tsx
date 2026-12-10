import React, { useEffect } from 'react';

interface LayoutShellProps {
  header: React.ReactNode;
  children: React.ReactNode;
  overlays?: React.ReactNode;
  isGameActive: boolean;
}

const DEFAULT_SITE_HEADER_HEIGHT = 73;

export function LayoutShell({
  header,
  children,
  overlays,
  isGameActive,
}: LayoutShellProps) {
  useEffect(() => {
    const root = document.documentElement;
    if (isGameActive) {
      root.classList.add('f1-sticky-dock-active');
    } else {
      root.classList.remove('f1-sticky-dock-active');
    }
    return () => {
      root.classList.remove('f1-sticky-dock-active');
    };
  }, [isGameActive]);

  useEffect(() => {
    const root = document.documentElement;
    let resizeObserver: ResizeObserver | null = null;
    let observedHeader: HTMLElement | null = null;

    const syncHeaderHeight = () => {
      const siteHeader = document.querySelector<HTMLElement>('.site-header');
      if (!siteHeader) {
        root.style.setProperty('--site-header-height', `${DEFAULT_SITE_HEADER_HEIGHT}px`);
        return;
      }

      if (observedHeader !== siteHeader) {
        resizeObserver?.disconnect();
        observedHeader = siteHeader;
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            const h = Math.round(siteHeader.getBoundingClientRect().height);
            root.style.setProperty('--site-header-height', `${h}px`);
          });
          resizeObserver.observe(siteHeader);
        }
      }

      const h = Math.round(siteHeader.getBoundingClientRect().height);
      root.style.setProperty('--site-header-height', `${h}px`);
    };

    syncHeaderHeight();

    const bodyObserver = new MutationObserver(syncHeaderHeight);
    bodyObserver.observe(document.body, {
      childList: true,
      attributes: true,
      attributeFilter: ['class'],
    });

    const htmlObserver = new MutationObserver(syncHeaderHeight);
    htmlObserver.observe(root, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('resize', syncHeaderHeight);
    document.addEventListener('fullscreenchange', syncHeaderHeight);

    return () => {
      resizeObserver?.disconnect();
      bodyObserver.disconnect();
      htmlObserver.disconnect();
      window.removeEventListener('resize', syncHeaderHeight);
      document.removeEventListener('fullscreenchange', syncHeaderHeight);
    };
  }, []);

  return (
    <div
      className={`f1-layout-shell ${isGameActive ? 'f1-layout-shell--game' : ''} transition-colors duration-300 bg-graph-paper font-sans`}
    >
      {overlays}
      <header className="flex-none p-2 z-10">{header}</header>
      <main className="f1-main-stage p-2 pt-0">{children}</main>
    </div>
  );
}
