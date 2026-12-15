import CartDrawer from "../store/CartDrawer";
import Footer from "./Footer";
import Navbar from "./Navbar";

export default function StoreLayout({ children, onCategorySelect }) {
  return (
    <>
      <Navbar onCategorySelect={onCategorySelect} />
      <CartDrawer />
      {children}
      <Footer />
    </>
  );
}
