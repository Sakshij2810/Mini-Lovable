import { Outlet } from "react-router-dom";
import type { User } from "../types/user";
import Sidebar from "../views/Dashboard/components/Sidebar";
import WorkspaceHeader from "../views/Dashboard/components/workspace/WorkspaceHeader";

interface PageLayoutProps {
  user: User;
}

const PageLayout = ({ user }: PageLayoutProps) => {
  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-[#171719] font-sans text-[#f5f5f6]">
      <Sidebar user={user} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <WorkspaceHeader />
        <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PageLayout;
