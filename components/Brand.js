import Link from "next/link";
import Logo from "./Logo";

export default function Brand({ className = "" }) {
  return (
    <Link href="/" className={`brand ${className}`} aria-label="Hajira home">
      <Logo />
      <span className="wordmark"><b lang="bn">হাজিরা</b><small>Hajira attendance</small></span>
    </Link>
  );
}
