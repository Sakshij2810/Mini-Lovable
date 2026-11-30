import type { User } from "../../types/user";
import ConversationPanel from "./components/workspace/ConversationPanel";
import PreviewPanel from "./components/workspace/PreviewPanel";

interface DashboardProps {
  user: User;
}

const Dashboard = ({ user }: DashboardProps) => {
  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto md:flex-row md:overflow-hidden">
      <ConversationPanel userName={user.display_name ?? "there"} />
      <PreviewPanel />
    </div>
  );
};

export default Dashboard;
