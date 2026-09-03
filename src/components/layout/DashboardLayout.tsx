"use client"

import { useState } from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { MobileBottomNavigation } from './MobileBottomNavigation';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell flex h-[100dvh] overflow-hidden bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar />
        <main
          id="main-content"
          className="app-scroll-surface flex-1 overflow-y-auto overscroll-y-contain"
        >
          <div className="mx-auto flex min-h-full w-full max-w-[1600px] flex-col px-4 pb-[calc(8.75rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pb-6">
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
        </main>
        <MobileBottomNavigation
          menuOpen={sidebarOpen}
          onMenuClick={() => setSidebarOpen(true)}
        />
      </div>
    </div>
  );
}
