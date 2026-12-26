import { Link, useLocation, useRouter } from "@tanstack/react-router";
import {
  ShoppingCart,
  Bell,
  ChevronDown,
  ChevronLeft,
  Home,
  User,
  Wrench,
  Heart,
  Menu,
  List,
  Plus,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDemo } from "./store";
import { activeUserId, canOperate } from "./operations";
import { switchDemoRole } from "./enhancements";
import { workspaceNavigation } from "./navigation";
import { Onboarding } from "./welcome-auth";
export function Shell({ children }: { children: ReactNode }) {
  const { state, setState, ready } = useDemo();
  const path = useLocation().pathname;
  const [roles, setRoles] = useState(false);
  const [menu, setMenu] = useState(false);
  const router = useRouter();
  const search = useLocation().search as { saved?: string };
  const savedView = path === "/search" && search.saved === "yes";
  const isHome = path === "/";
  const isProduct = path.startsWith("/product/");
  const titles: Record<string, string> = {
    "/search": savedView ? "Saved parts" : "Spare parts",
    "/cart": "Your cart",
    "/checkout": "Checkout",
    "/categories": "Categories",
    "/sellers": "Dealers",
    "/requests": "Part requests",
    "/orders": "Your orders",
    "/account": "Your account",
    "/notifications": "Notifications",
    "/vehicles": "My vehicles",
    "/settings": "Settings",
    "/sell-part": "Sell Part",
    "/my-listings": "My listings",
    "/book-mechanic": "Book a mechanic",
    "/bookings": "My bookings",
    "/auth": "Join DEPANEH",
  };
  const title = titles[path] ?? (path.startsWith("/workspace/") ? "Workspace" : undefined);
  const deliveryRole = state.role === "Delivery";
  const workspaceRole = state.role.toLowerCase();
  const inWorkspace = path.startsWith("/workspace/");
  const roleNav = deliveryRole || inWorkspace || ["Dealer", "Mechanic"].includes(state.role);
  const bottomItems =
    workspaceRole === "dealer"
      ? ([
          ["Home", "dashboard", Home],
          ["Inventory", "inventory", List],
          ["Add Part", "add-part", Plus],
          ["Orders", "orders", ShoppingCart],
          ["Account", "profile", User],
        ] as const)
      : workspaceRole === "mechanic"
        ? ([
            ["Home", "dashboard", Home],
            ["Spare Parts", "requests", List],
            ["Sell Part", "sell-part", Plus],
            ["Services", "bookings", Wrench],
            ["Account", "profile", User],
          ] as const)
        : workspaceRole === "delivery"
          ? ([
              ["Home", "dashboard", Home],
              ["Assigned Deliveries", "assigned", List],
              ["Delivery History", "history", Wrench],
              ["Notifications", "notifications", Bell],
              ["Account", "profile", User],
            ] as const)
          : ([
              ["Home", "dashboard", Home],
              ["Moderation", "moderation", List],
              ["Dealers", "dealers", Wrench],
              ["Notifications", "notifications", Bell],
              ["Account", "settings", User],
            ] as const);
  const count = Object.values(state.cart).reduce((a, b) => a + b, 0);
  const unread = state.notifications.filter(
    (n) => n.userId === activeUserId(state) && !n.read,
  ).length;
  const initials = state.profile.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className={`app ${isHome ? "is-home" : ""} ${isProduct ? "is-product" : ""} ${titles[path] ? "has-title" : ""}`}
    >
      <header className="site-header">
        <div className="wrap appbar">
          {isHome ? (
            <>
              <button className="round-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
                <Menu size={20} />
              </button>
              <Link to="/account" className="hello">
                <span className="avatar">{initials}</span>
                <span>Hi, {state.profile.name.split(" ")[0]}</span>
              </Link>
              <Link className="round-btn end" to="/notifications" aria-label="Notifications">
                <Bell size={20} />
                {unread > 0 && <span className="count">{unread}</span>}
              </Link>
            </>
          ) : (
            <>
              <button
                className="round-btn"
                aria-label="Go back"
                onClick={() => router.history.back()}
              >
                <ChevronLeft size={22} />
              </button>
              <strong className="appbar-title">{title ?? "DEPANEH"}</strong>
              <button className="round-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
                <Menu size={20} />
              </button>
              {!deliveryRole && (
                <Link className="round-btn end" to="/cart" aria-label={`Cart, ${count} items`}>
                  <ShoppingCart size={19} />
                  {count > 0 && <span className="count">{count}</span>}
                </Link>
              )}
            </>
          )}
        </div>
        <div className="wrap topbar">
          <Link to="/" className="brand" aria-label="DEPANEH home">
            <span className="brand-mark">D</span>DEPANEH
          </Link>
          <button
            className="icon-btn desktop-menu"
            aria-label="Open menu"
            onClick={() => setMenu(true)}
          >
            <Menu size={21} />
          </button>
          {!roleNav && (
            <nav className="desktop-nav">
              <Link to="/search" activeProps={{ className: "active" }}>
                Spare parts
              </Link>
              <Link to="/categories" activeProps={{ className: "active" }}>
                Categories
              </Link>
              <Link to="/sellers" activeProps={{ className: "active" }}>
                Dealers
              </Link>
              <Link to="/requests" activeProps={{ className: "active" }}>
                Request a part
              </Link>
            </nav>
          )}
          <div className="header-tools">
            {!deliveryRole && (
              <Link
                className="icon-btn"
                to="/search"
                search={{ saved: "yes" }}
                aria-label="Saved parts"
              >
                <Heart size={20} />
              </Link>
            )}
            <Link className="icon-btn" to="/notifications" aria-label="Notifications">
              <Bell size={20} />
              {unread > 0 && <span className="count">{unread}</span>}
            </Link>
            {!deliveryRole && (
              <Link className="icon-btn" to="/cart" aria-label={`Cart, ${count} items`}>
                <ShoppingCart size={20} />
                {count > 0 && <span className="count">{count}</span>}
              </Link>
            )}
            <button
              className="role-switch"
              aria-label="Switch demo role"
              onClick={() => setRoles(true)}
            >
              <span className="avatar">{initials}</span>
              <span className="role-name">{state.role}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap page" data-testid={ready ? "demo-ready" : "demo-loading"}>
        {!canOperate(state) && !path.startsWith("/workspace/") && (
          <div role="alert" className="toast-demo mb-6">
            This demo account is suspended. Shopping and operational actions are disabled.
          </div>
        )}
        {deliveryRole &&
        !inWorkspace &&
        !["/notifications", "/account", "/settings", "/vehicles"].includes(path) ? (
          <div className="empty">
            <h2>Delivery workspace</h2>
            <p>Shopping actions are not available to delivery personnel.</p>
            <Link
              className="btn mt-5"
              to="/workspace/$role/$section"
              params={{ role: "delivery", section: "dashboard" }}
            >
              Open delivery Home
            </Link>
          </div>
        ) : (
          children
        )}
      </main>
      <footer className="wrap">
        <div className="footer">
          <span>© 2026 DEPANEH, The Gambia</span>
          <span>Demo version. Products, orders and contacts are sample data.</span>
        </div>
      </footer>
      {roleNav && (!isProduct || deliveryRole) ? (
        <nav className="mobile-nav role-mobile-nav" aria-label="Main">
          {bottomItems.map(([label, section, Icon]) => {
            const active =
              section === "sell-part"
                ? path === "/sell-part"
                : path === `/workspace/${workspaceRole}/${section}`;
            return section === "sell-part" ? (
              <Link
                key={label}
                to="/sell-part"
                className={active ? "on" : ""}
                aria-current={active ? "page" : undefined}
              >
                <Icon />
                <span className="nav-label">{label}</span>
              </Link>
            ) : (
              <Link
                key={label}
                to="/workspace/$role/$section"
                params={{ role: workspaceRole, section }}
                className={active ? "on" : ""}
                aria-current={active ? "page" : undefined}
              >
                <Icon />
                <span className="nav-label">{label}</span>
              </Link>
            );
          })}
        </nav>
      ) : (
        !isProduct && (
          <nav className="mobile-nav" aria-label="Main">
            {(
              [
                { label: "Home", to: "/", Icon: Home, on: isHome },
                {
                  label: "Spare parts",
                  to: "/search",
                  Icon: List,
                  on: path === "/search" && !savedView,
                },
                { label: "Sell Part", to: "/sell-part", Icon: Plus, on: path === "/sell-part" },
                { label: "Cart", to: "/cart", Icon: ShoppingCart, on: path === "/cart" },
                { label: "Account", to: "/account", Icon: User, on: path === "/account" },
              ] as const
            ).map((item) => (
              <Link
                key={item.label}
                to={item.to}
                search={{}}
                className={`${item.on ? "on" : ""} ${item.label === "Sell Part" ? "sell-action" : ""}`}
                aria-label={item.label}
                aria-current={item.on ? "page" : undefined}
              >
                <item.Icon />
                {item.label === "Cart" && count > 0 && <span className="count">{count}</span>}
                <span className="nav-label">{item.label}</span>
              </Link>
            ))}
          </nav>
        )
      )}
      <Onboarding />
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Menu</DialogTitle>
            <DialogDescription>Go to any part of DEPANEH.</DialogDescription>
          </DialogHeader>
          <nav className="menu-list">
            {roleNav &&
              workspaceNavigation[workspaceRole]?.map((item) => (
                <Link
                  key={item.section}
                  to="/workspace/$role/$section"
                  params={{ role: workspaceRole, section: item.section }}
                  aria-current={
                    path === `/workspace/${workspaceRole}/${item.section}` ? "page" : undefined
                  }
                  onClick={() => setMenu(false)}
                >
                  {item.label}
                </Link>
              ))}
            {workspaceRole === "mechanic" && (
              <>
                <Link to="/search" onClick={() => setMenu(false)}>
                  Find available spare parts
                </Link>
                <Link to="/sell-part" onClick={() => setMenu(false)}>
                  Sell Part
                </Link>
              </>
            )}
            {!deliveryRole &&
              (
                [
                  ["/requests", "Request a part"],
                  ["/categories", "Categories"],
                  ["/sellers", "Dealers"],
                  ["/orders", "My orders"],
                  ["/vehicles", "My vehicles"],
                  ["/my-listings", "My listings"],
                  ["/book-mechanic", "Book a mechanic"],
                  ["/bookings", "My bookings"],
                  ["/auth", "Sign in / Register"],
                ] as const
              ).filter(([to]) => !(workspaceRole === "mechanic" && ["/vehicles", "/my-listings", "/bookings", "/orders"].includes(to))).map(([to, label]) => (
                <Link key={to} to={to} onClick={() => setMenu(false)}>
                  {label}
                </Link>
              ))}
            {!deliveryRole && (
              <Link to="/search" search={{ saved: "yes" }} onClick={() => setMenu(false)}>
                Saved parts
              </Link>
            )}
            <button
              onClick={() => {
                setMenu(false);
                setRoles(true);
              }}
            >
              Switch demo role ({state.role})
            </button>
          </nav>
        </DialogContent>
      </Dialog>
      <Dialog open={roles} onOpenChange={setRoles}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Explore DEPANEH</DialogTitle>
            <DialogDescription>
              Choose a simulated account. No real sign-in is required.
            </DialogDescription>
          </DialogHeader>
          <div className="role-grid">
            {["Customer", "Mechanic", "Dealer", "Delivery", "Admin"].map((role) => (
              <Link
                key={role}
                to={role === "Customer" ? "/account" : "/workspace/$role/$section"}
                {...(role === "Customer"
                  ? {}
                  : { params: { role: role.toLowerCase(), section: "dashboard" } })}
                className="role-card"
                onClick={() => {
                  setState((s) => switchDemoRole(s, role));
                  setRoles(false);
                }}
              >
                <User size={22} />
                <strong>
                  {role === "Admin"
                    ? "Administrator"
                    : role === "Customer"
                      ? "Vehicle Owner"
                      : role}
                </strong>
                <span className="muted text-xs">
                  {role === "Customer"
                    ? "Shop parts & manage orders"
                    : role === "Mechanic"
                      ? "Source parts & compare offers"
                      : role === "Dealer"
                        ? "Manage inventory & respond to requests"
                        : role === "Delivery"
                          ? "Manage your delivery assignments"
                          : "Oversee the marketplace"}
                </span>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
