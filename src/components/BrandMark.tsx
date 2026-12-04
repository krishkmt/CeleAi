interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "w-6 h-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        className="fill-[#111318] stroke-[#B4690E]/40 dark:fill-[#0B0C0E] dark:stroke-[#E8B059]/45"
        strokeWidth="1.25"
      />
      <path
        d="M14 5.5L15.9 11.4L21.8 13.3L15.9 15.2L14 21.1L12.1 15.2L6.2 13.3L12.1 11.4L14 5.5Z"
        fill="#E8B059"
      />
      <circle cx="20.2" cy="7.8" r="1.35" fill="#F5D08A" />
    </svg>
  );
}
