import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="welcome">
      <h1>That route could not be found.</h1>
      <Link href="/">Return to SwiftRoute</Link>
    </main>
  );
}
