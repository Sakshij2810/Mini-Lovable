import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  FiChevronDown,
  FiClock,
  FiEdit2,
  FiGitBranch,
  FiGrid,
  FiLogOut,
  FiSearch,
  FiSidebar,
} from "react-icons/fi";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useLogout } from "../../../hooks/useAuth";
import type { User } from "../../../types/user";
import icon from "../../../assets/icon.png";

export interface SidebarProps {
  user: User;
}

const menuItems = [
  { label: "New", icon: FiEdit2 },
  { label: "Search", icon: FiSearch },
  { label: "Projects", icon: FiGrid },
  { label: "Connectors", icon: FiGitBranch },
  { label: "Automations", icon: FiClock },
];

const projects = [
  { name: "SwarajRise Construction", initial: "S" },
  { name: "Vaishnavi’s Dream Weaver", initial: "V" },
];

const Sidebar = ({ user }: SidebarProps) => {
  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState("SwarajRise Construction");
  const avatar = user?.display_name
    ? user.display_name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: (data) => {
        if (data?.success) navigate("/");
        else toast.error("Unable to logout. Please try again.");
      },
      onError: (error) => {
        toast.error(
          axios.isAxiosError(error)
            ? error.response?.data?.message || "Error while logout."
            : "Something went wrong.",
        );
      },
    });
  };

  const expanded = mobileOpen || sidebarOpen;
  const inner = (
    <div className="flex h-full flex-col bg-[#171717] text-white">
      <div
        className={`flex h-12 shrink-0 items-center ${expanded ? "justify-between px-4" : "justify-center"}`}
      >
        <img
          src={icon}
          alt="Evolent personal memory dashboard preview"
          width={70}
          height={70}
        />
        {expanded && (
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation" : "Collapse navigation"}
            onClick={() =>
              mobileOpen ? setMobileOpen(false) : setSidebarOpen(false)
            }
            className="hidden rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white md:block"
          >
            <FiSidebar size={15} />
          </button>
        )}
      </div>

      {/* {expanded && (
        <div className="px-3 pb-1">
          <button type="button" className="flex h-10 w-full items-center gap-2.5 rounded-xl border border-white/20 px-2.5 text-left transition hover:bg-white/[0.06]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-base">S</span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">Sakshi’s Lovable</span>
            <FiChevronDown className="shrink-0 text-white/60" size={18} />
          </button>
        </div>
      )} */}

      <nav aria-label="Workspace" className="flex flex-col gap-0 px-2.5 mt-4">
        {menuItems.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            title={!expanded ? label : undefined}
            onClick={() => {
              setSelectedItem(label);
              setMobileOpen(false);
            }}
            className={`flex h-9 items-center gap-3 rounded-lg px-2.5 text-left text-sm transition ${selectedItem === label ? "bg-white/[0.09] text-white" : "text-white/80 hover:bg-white/[0.07] hover:text-white"} ${!expanded ? "justify-center" : ""}`}
          >
            <Icon
              className="shrink-0 text-white/65"
              size={15}
              strokeWidth={1.8}
            />
            {expanded && <span className="truncate">{label}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-2.5">
        {expanded && (
          <p className="mb-1 px-2 text-[13px] text-white/60">Projects</p>
        )}
        <div className="flex flex-col gap-0">
          {projects.map((project) => (
            <button
              key={project.name}
              type="button"
              title={!expanded ? project.name : undefined}
              onClick={() => {
                setSelectedItem(project.name);
                setMobileOpen(false);
              }}
              className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-left transition ${selectedItem === project.name ? "bg-[#292929] text-white" : "text-white/80 hover:bg-white/[0.07]"} ${!expanded ? "justify-center" : ""}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/35 text-xs">
                {project.initial}
              </span>
              {expanded && (
                <span className="min-w-0 flex-1 truncate text-sm">
                  {project.name}
                </span>
              )}
              {expanded && selectedItem === project.name && (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`flex shrink-0 items-center gap-3 border-t border-white/10 p-3 ${!expanded ? "justify-center" : ""}`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-600 text-sm font-medium">
          {avatar}
        </span>
        {expanded && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {user?.display_name ?? "User"}
              </p>
              <p className="truncate text-xs text-white/45">
                {user?.email ?? ""}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label="Log out"
              className="rounded-lg p-2 text-white/45 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <FiLogOut size={17} />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <motion.aside
        animate={{ width: sidebarOpen ? 260 : 72 }}
        transition={{ duration: 0.22, ease: "easeInOut" }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-white/10 md:flex"
      >
        {inner}
      </motion.aside>
      {!sidebarOpen && (
        <button
          type="button"
          aria-label="Expand navigation"
          onClick={() => setSidebarOpen(true)}
          className="fixed left-4 top-5 z-30 hidden rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white md:block"
        >
          <FiSidebar size={17} />
        </button>
      )}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.22 }}
              className="fixed left-0 top-0 z-50 h-screen w-[280px] max-w-[85vw] overflow-hidden shadow-2xl md:hidden"
            >
              {inner}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      {!mobileOpen && (
        <button
          type="button"
          aria-label="Open workspace navigation"
          onClick={() => setMobileOpen(true)}
          className="fixed left-3 top-3 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#202023] text-white shadow-lg md:hidden"
        >
          <FiSidebar size={17} />
        </button>
      )}
    </>
  );
};

export default Sidebar;
