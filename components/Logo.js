export default function Logo({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs><linearGradient id="hz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6a8bff" /><stop offset="1" stopColor="#2243d1" /></linearGradient></defs>
      <rect width="40" height="40" rx="12" fill="url(#hz)" />
      <rect x="8.5" y="10" width="23" height="21" rx="5.5" fill="#fff" />
      <path d="M8.5 15.5a5.5 5.5 0 015.5-5.5h12a5.5 5.5 0 015.5 5.5V17h-23z" fill="#dbe4ff" />
      <circle cx="14.5" cy="13.5" r="1.7" fill="#16a05c" /><circle cx="20" cy="13.5" r="1.7" fill="#e04646" /><circle cx="25.5" cy="13.5" r="1.7" fill="#e8a800" />
      <path d="M14 24.5l4 4 8-8.5" fill="none" stroke="#2f5bea" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
