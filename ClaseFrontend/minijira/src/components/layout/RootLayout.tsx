import { Outlet } from 'react-router-dom';
import { AppSidebar } from './AppSidebar';

export function RootLayout() {
  return (
    <div className="flex min-h-screen bg-brand-background">
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
