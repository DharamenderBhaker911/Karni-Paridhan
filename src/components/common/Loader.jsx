export default function Loader({ message = "Loading our Royal Collection…" }) {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
      }}
    >
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#eee] border-t-[#7b1c3a]" />
      {message && (
        <p className="serif text-sm text-[#7a5c66]">{message}</p>
      )}
    </div>
  );
}
