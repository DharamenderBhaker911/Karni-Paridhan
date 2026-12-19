import { Home, Package, ShoppingBag, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleShopClick = () => {
    const collectionEl = document.getElementById("collection");
    if (collectionEl && (location.pathname === "/" || location.pathname === "/shop")) {
      collectionEl.scrollIntoView({ behavior: "smooth" });
      return;
    }
    navigate("/shop");
    setTimeout(() => {
      document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
    }, 150);
  };

  const handleHomeClick = () => {
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate("/");
  };

  const items = [
    {
      key: "home",
      label: "Home",
      icon: Home,
      active: location.pathname === "/",
      onClick: handleHomeClick,
    },
    {
      key: "shop",
      label: "Shop",
      icon: ShoppingBag,
      active: location.pathname === "/shop" || location.pathname.startsWith("/product/"),
      onClick: handleShopClick,
    },
    {
      key: "orders",
      label: "Orders",
      icon: Package,
      active: location.pathname.startsWith("/orders") || location.pathname.startsWith("/my-orders"),
      onClick: () => navigate("/orders"),
    },
    {
      key: "profile",
      label: "Profile",
      icon: User,
      active: location.pathname.startsWith("/profile"),
      onClick: () => navigate("/profile"),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-stone-200 z-40"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition ${
                item.active
                  ? "text-[#7A1C24] font-semibold"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.active ? "text-[#7A1C24]" : "text-stone-500"
                }`}
                strokeWidth={item.active ? 2.25 : 1.75}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
