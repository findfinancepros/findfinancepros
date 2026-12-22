import { redirect } from 'next/navigation';

export const metadata = { robots: { index: false, follow: false } };

// Firms sign in on the dashboard page itself.
export default function LoginPage() {
  redirect('/dashboard');
}
