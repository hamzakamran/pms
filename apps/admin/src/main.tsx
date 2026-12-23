import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { RequireRole, RequireUser } from './features/auth/guards';
import './index.css';
import { AppLayout } from './layout/app-layout';
import { queryClient } from './lib/query-client';
import { MorePage } from './pages/more';
import { NotBuiltYetPage } from './pages/not-built-yet';
import { OwnerPage } from './pages/owner';
import { OwnersPage } from './pages/owners';
import { PeoplePage } from './pages/people';
import { PropertiesPage } from './pages/properties';
import { PropertyPage } from './pages/property';
import { PropertyDocuments } from './pages/property-documents';
import { PropertyOverview } from './pages/property-overview';
import { SettingsPage } from './pages/settings';
import { SignInPage } from './pages/sign-in';

const router = createBrowserRouter([
  { path: '/sign-in', element: <SignInPage /> },
  {
    element: <RequireUser />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <NotBuiltYetPage title="Dashboard" /> },
          { path: '/properties', element: <PropertiesPage /> },
          {
            path: '/properties/:propertyId',
            element: <PropertyPage />,
            children: [
              { index: true, element: <PropertyOverview /> },
              { path: 'documents', element: <PropertyDocuments /> },
            ],
          },
          { path: '/rent', element: <NotBuiltYetPage title="Rent" /> },
          { path: '/work-orders', element: <NotBuiltYetPage title="Work orders" /> },
          { path: '/tenants', element: <NotBuiltYetPage title="Tenants" /> },
          { path: '/owners', element: <OwnersPage /> },
          { path: '/owners/:ownerId', element: <OwnerPage /> },
          { path: '/more', element: <MorePage /> },
          { path: '/settings', element: <SettingsPage /> },
          {
            element: <RequireRole minimum="admin" />,
            children: [{ path: '/settings/people', element: <PeoplePage /> }],
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]);

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
