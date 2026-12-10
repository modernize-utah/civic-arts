import { buttonVariants } from "@mc/ui";
import { adminOrigin } from "@/lib/origins";

export default function HomePage() {
  const admin = adminOrigin();
  return (
    <main className="mx-auto grid max-w-3xl gap-8 px-6 py-16">
      <p className="text-sm font-semibold tracking-wide text-muted-foreground">Arts IS</p>
      <p className="text-lg text-muted-foreground">Information Systems for the Arts</p>
      <h1 className="font-heading text-5xl leading-tight">Give an arts organization its own home.</h1>
      <p className="text-lg text-muted-foreground">
        A tenant is one organization on Arts IS. You name it, describe it, and choose how it looks. Volunteers and staff then open it at its own address.
      </p>
      <ul className="grid gap-3 text-base">
        <li>A name, a public description, and a website.</li>
        <li>A mark and wordmarks for dark and light surfaces.</li>
        <li>Colors and fonts from the shared design system.</li>
        <li>An address at your-name.voluntime.artsis.org.</li>
      </ul>
      <div className="flex flex-wrap gap-3">
        <a className={buttonVariants()} href={`${admin}/auth/start?intent=signup`}>Get started</a>
        <a className={buttonVariants({ variant: "outline" })} href={`${admin}/auth/start`}>Log in</a>
      </div>
    </main>
  );
}
