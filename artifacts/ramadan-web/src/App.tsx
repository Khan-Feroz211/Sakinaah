import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AccessibilityProvider } from '@/lib/accessibility';
import { ToastProvider } from '@/hooks/use-toast';
import { I18nProvider } from '@/lib/i18n';
import { LocationProvider } from '@/lib/location';
import { PrayerThemeProvider } from '@/lib/prayer-theme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LocationSync } from '@/components/location-sync';
import AuthPage from '@/pages/auth';
import NotFound from '@/pages/not-found';
import Today from '@/pages/today';
import Prayers from '@/pages/prayers';
import Masjids from '@/pages/masjids';
import Library from '@/pages/library';
import Ramadan from '@/pages/ramadan';
import Portal from '@/pages/portal';
import Settings from '@/pages/settings';
import { Crescent, Shell } from '@/components/shell';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Today} />
          <Route path="/prayers" component={Prayers} />
          <Route path="/masjids" component={Masjids} />
          <Route path="/library" component={Library} />
          <Route path="/ramadan" component={Ramadan} />
          <Route path="/portal" component={Portal} />
          <Route path="/settings" component={Settings} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function AuthGate() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Crescent className="h-10 w-10 text-accent animate-pulse" />
        <div className="font-display text-2xl">Sakinah</div>
        <p className="text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <>
      <LocationSync />
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Router />
      </WouterRouter>
    </>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ToastProvider>
            <PrayerThemeProvider>
              <I18nProvider>
                <LocationProvider>
                  <AccessibilityProvider>
                    <AuthProvider>
                      <AuthGate />
                    </AuthProvider>
                  </AccessibilityProvider>
                </LocationProvider>
              </I18nProvider>
            </PrayerThemeProvider>
            <Toaster />
          </ToastProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
