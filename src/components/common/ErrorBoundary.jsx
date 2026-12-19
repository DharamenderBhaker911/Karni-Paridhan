import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error("Storefront ErrorBoundary caught error:", error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            backgroundColor: "#FAF8F5",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#C59D5F]/40 bg-white p-8 text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#7A1C24]/10 text-2xl">
              🪷
            </div>
            <h1 className="serif text-2xl font-bold text-[#1F2937]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              We hit an unexpected issue while rendering this page. Please
              refresh or return to the homepage.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl bg-[#7A1C24] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5f141a]"
              >
                Reload Page
              </button>
              <a
                href="/#/"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="rounded-xl border border-[#C59D5F] px-5 py-2.5 text-sm font-semibold text-[#7A1C24] transition hover:bg-[#FAF8F5]"
                style={{ textDecoration: "none" }}
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
