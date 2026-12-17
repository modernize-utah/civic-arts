import Link from "next/link";

export const metadata = { title: "Access ended" };

export default function AccessEndedPage() {
  return (
    <div className="max-w-[440px]">
      <h1>Your access has ended or is paused</h1>
      <p>You have been signed out. If you think this is a mistake, contact CASWJ.</p>
      <p>
        <Link href="/sign-in">Back to sign in</Link>
      </p>
    </div>
  );
}
