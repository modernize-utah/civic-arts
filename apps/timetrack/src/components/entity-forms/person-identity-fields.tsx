import { Field } from "@/components/field";
import { Input } from "@mc/ui";

/** Name, email, and username for a new account. Pair with readPersonIdentity. */
export function PersonIdentityFields({ idPrefix }: { idPrefix: string }) {
  return (
    <>
      <Field label="First name" htmlFor={`${idPrefix}-firstName`}>
        <Input id={`${idPrefix}-firstName`} name="firstName" required maxLength={100} />
      </Field>
      <Field label="Last name" htmlFor={`${idPrefix}-lastName`}>
        <Input id={`${idPrefix}-lastName`} name="lastName" required maxLength={100} />
      </Field>
      <Field label="Email" htmlFor={`${idPrefix}-email`}>
        <Input id={`${idPrefix}-email`} name="email" type="email" required />
      </Field>
      <Field label="Username" htmlFor={`${idPrefix}-username`}>
        <Input id={`${idPrefix}-username`} name="username" required minLength={3} maxLength={50} />
      </Field>
    </>
  );
}

export function readPersonIdentity(data: FormData) {
  const text = (key: string) => String(data.get(key) ?? "");
  return {
    email: text("email"),
    username: text("username"),
    firstName: text("firstName"),
    lastName: text("lastName"),
  };
}
