import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <Link
          href="/"
          className="block text-center text-2xl font-semibold tracking-tight"
        >
          PnL Trak
        </Link>
        {children}
      </div>
    </main>
  );
}
