import type { User } from "../../types/user";
import ConversationPanel from "./components/workspace/ConversationPanel";
import PreviewPanel from "./components/workspace/PreviewPanel";
import { useState } from "react";

interface DashboardProps {
  user: User;
}

const Dashboard = ({ user }: DashboardProps) => {
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [previewError, setPreviewError] = useState<string>();
  const [previewPending, setPreviewPending] = useState(false);
  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-y-auto md:flex-row md:overflow-hidden">
      <ConversationPanel userName={user.display_name ?? "there"} onPreviewUrl={setPreviewUrl} onPreviewError={setPreviewError} onPreviewPending={setPreviewPending} />
      <PreviewPanel previewUrl={previewUrl} previewError={previewError} isGenerating={previewPending} />
    </div>
  );
};

export default Dashboard;
