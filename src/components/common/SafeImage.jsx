import { useEffect, useState } from "react";
import { brandImages } from "../../utils/brandAssets";

export default function SafeImage({
  src,
  alt = "Karani Paridhan",
  fallbackSrc = brandImages.logo,
  loading = "lazy",
  className = "",
  style,
  onLoad,
  onError,
  ...rest
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = failed || !src ? fallbackSrc : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      className={className}
      style={
        failed || !src
          ? { objectFit: "contain", padding: "12px", backgroundColor: "#FAF8F5", ...style }
          : style
      }
      onLoad={onLoad}
      onError={(e) => {
        if (!failed) setFailed(true);
        if (onError) onError(e);
      }}
      {...rest}
    />
  );
}
