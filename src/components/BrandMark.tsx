interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "w-6 h-6" }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{
        background:
          "radial-gradient(circle at 28% 28%, var(--h3), transparent 58%), radial-gradient(circle at 72% 72%, var(--h2), transparent 60%), var(--h1)",
        boxShadow: "0 0 14px color-mix(in srgb, var(--h1) 45%, transparent)",
      }}
    />
  );
}
