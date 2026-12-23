import { Alert, AlertDescription } from "./alert";

export function FormMessage({
  result,
}: {
  result: { ok: boolean; error?: string; message?: string } | null;
}) {
  if (!result) return null;
  if (!result.ok) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    );
  }
  return result.message ? (
    <Alert role="status">
      <AlertDescription>{result.message}</AlertDescription>
    </Alert>
  ) : null;
}
