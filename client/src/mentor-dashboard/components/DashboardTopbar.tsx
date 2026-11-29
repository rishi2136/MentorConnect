import { useState } from "react";
import { ThemeToggle } from "../../components/ThemeToggle";

type DashboardTopbarProps = {
  isDark: boolean;
  onThemeToggle: () => void;
  activeItem: string;
  onHomeClick: () => void;
  userName?: string;
  onLogout?: () => Promise<void>;
};

export const DashboardTopbar = ({
  isDark,
  onThemeToggle,
  activeItem,
  onHomeClick,
  userName = "Taylor",
  onLogout,
}: DashboardTopbarProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  return (
    <header className="dashboard-topbar">
      <div className="dashboard-greeting">
        <h1>{activeItem}</h1>
      </div>
      <div className="dashboard-tools">
        <button
          className="icon-button dashboard-home-button"
          type="button"
          onClick={onHomeClick}
          aria-label="Home"
          title="Home"
        >
          <span aria-hidden="true">⌂</span>
        </button>
        {onLogout && (
          <button
            className="dashboard-badge-button dashboard-badge-secondary"
            type="button"
            disabled={isLoggingOut}
            onClick={async () => {
              setLogoutError("");
              setIsLoggingOut(true);
              try {
                await onLogout();
              } catch (error) {
                setLogoutError(
                  error instanceof Error ? error.message : "Could not log out.",
                );
              } finally {
                setIsLoggingOut(false);
              }
            }}
          >
            {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
        )}
        <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
        <button
          className="notification-button"
          type="button"
          aria-label="View notifications"
          onClick={() => setShowNotifications((current) => !current)}
        >
          ♧<i />
        </button>
        <div className="mentor-avatar">{userName.charAt(0).toUpperCase()}</div>
        {showNotifications && (
          <div className="notification-popover">
            <strong>Notifications</strong>
            <p>You have 2 new messages.</p>
            <p>Your next class starts tomorrow.</p>
          </div>
        )}
      </div>
      {logoutError && (
        <p className="notification-popover" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
};
