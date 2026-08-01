import { loadClientEnv } from "@school-os/config";

export default function VerificationPage() {
  const env = loadClientEnv();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">School OS</h1>
      <p className="text-sm text-neutral-500">Project foundation initialized successfully.</p>
      <p className="text-xs text-neutral-400">
        Environment configuration loaded and validated ({env.NEXT_PUBLIC_APP_URL})
      </p>
    </main>
  );
}
