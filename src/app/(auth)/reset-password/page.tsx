import { ResetForm } from "@/components/auth/reset-form";

export const metadata = { title: "Choose a new password · Wishwreath" };

// Reached from the emailed link, which signs the person in just long enough to change the password.
export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="mb-6 text-[28px] font-semibold leading-[34px]">
        Choose a new password
      </h1>
      <ResetForm />
    </>
  );
}
