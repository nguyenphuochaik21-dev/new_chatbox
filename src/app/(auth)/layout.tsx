// Auth route group layout - no html/body wrapper needed
// Root layout (src/app/layout.tsx) handles those globally
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
