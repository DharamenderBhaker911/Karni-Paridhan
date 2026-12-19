import { Link } from "react-router-dom";
import StoreLayout from "../components/layout/StoreLayout";

export default function NotFoundPage() {
  return (
    <StoreLayout>
      <section
        className="section-pad"
        style={{ backgroundColor: "#FAF8F5", minHeight: "65vh" }}
      >
        <div className="container-narrow">
          <div className="mx-auto max-w-lg rounded-2xl border border-[#C59D5F]/40 bg-white p-10 text-center shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#C59D5F]">
              404 · Page Not Found
            </p>
            <h1 className="serif mt-2 text-3xl font-bold text-[#1F2937]">
              We Couldn&apos;t Find That Page
            </h1>
            <p className="mt-3 text-sm text-gray-600">
              The garment or page you&apos;re looking for may have moved or is no
              longer available. Explore our Royal Collection instead.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="btn-primary"
                style={{ textDecoration: "none" }}
              >
                Explore Collection
              </Link>
              <Link
                to="/contact"
                className="btn-ghost"
                style={{ textDecoration: "none" }}
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}
