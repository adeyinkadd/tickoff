import { Suspense } from "react";
import { ResetForm } from "../ResetForms";

export const metadata = { title: "New password" };

export default function ResetPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
