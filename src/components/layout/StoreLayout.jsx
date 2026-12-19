import CartDrawer from "../store/CartDrawer";
import Footer from "./Footer";
import MobileBottomNav from "./MobileBottomNav";
import Navbar from "./Navbar";

export default function StoreLayout({ children, onCategorySelect }) {
  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden pb-20 md:pb-0">
      <Navbar onCategorySelect={onCategorySelect} />
      <CartDrawer />
      <div className="flex-1 min-w-0">{children}</div>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
