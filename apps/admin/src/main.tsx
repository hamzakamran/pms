import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Toaster } from './components/toaster';
import { RequireRole, RequireUser } from './features/auth/guards';
import './index.css';
import { AppLayout } from './layout/app-layout';
import { queryClient } from './lib/query-client';
import { DashboardPage } from './pages/dashboard';
import { LeasePage } from './pages/lease';
import { MorePage } from './pages/more';
import { OwnerPage } from './pages/owner';
import { OwnersPage } from './pages/owners';
import { PeoplePage } from './pages/people';
import { PropertiesPage } from './pages/properties';
import { PropertyPage } from './pages/property';
import { PropertyDocuments } from './pages/property-documents';
import { PropertyInsurance } from './pages/property-insurance';
import { PropertyLeases } from './pages/property-leases';
import { PropertyOverview } from './pages/property-overview';
import { PropertyWorkOrders } from './pages/property-work-orders';
import { RentPage } from './pages/rent';
import { SettingsPage } from './pages/settings';
import { SignInPage } from './pages/sign-in';
import { TenantPage } from './pages/tenant';
import { TenantsPage } from './pages/tenants';
import { WorkOrderPage } from './pages/work-order';
import { WorkOrdersPage } from './pages/work-orders';

const router = createBrowserRouter([
  { path: '/sign-in', element: <SignInPage /> },
  {
    element: <RequireUser />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/properties', element: <PropertiesPage /> },
          {
            path: '/properties/:propertyId',
            element: <PropertyPage />,
            children: [
              { index: true, element: <PropertyOverview /> },
              { path: 'leases', element: <PropertyLeases /> },
              { path: 'documents', element: <PropertyDocuments /> },
              { path: 'insurance', element: <PropertyInsurance /> },
              { path: 'work-orders', element: <PropertyWorkOrders /> },
            ],
          },
          { path: '/leases/:leaseId', element: <LeasePage /> },
          { path: '/rent', element: <RentPage /> },
          { path: '/work-orders', element: <WorkOrdersPage /> },
          { path: '/work-orders/:workOrderId', element: <WorkOrderPage /> },
          { path: '/tenants', element: <TenantsPage /> },
          { path: '/tenants/:tenantId', element: <TenantPage /> },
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
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
