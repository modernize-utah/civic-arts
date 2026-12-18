import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@mc/ui";
import { PageLoader } from "@/components/skeletons";

export function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="relative gap-6 overflow-hidden pt-8 pb-0 [--card-spacing:--spacing(6)]">
      <div className="absolute inset-x-0 top-0 h-0.5 bg-highlight" />
      <CardHeader className="gap-2">
        <CardTitle className="font-heading text-[2rem] leading-tight font-bold tracking-[-0.01em]">{title}</CardTitle>
        {description ? <CardDescription className="leading-relaxed">{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="pb-2">{children}</CardContent>
      {footer ? (
        <CardFooter className="justify-center gap-1.5 py-4 text-sm text-muted-foreground">{footer}</CardFooter>
      ) : null}
    </Card>
  );
}

export function AuthFormSkeleton({}: { fields?: number }) {
  return <PageLoader className="min-h-48 py-6" />;
}
