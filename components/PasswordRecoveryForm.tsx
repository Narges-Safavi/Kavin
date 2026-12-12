"use client";

import { FormEvent, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function PasswordRecoveryForm({
  confirm = false,
}: {
  confirm?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    if (confirm && form.get("password") !== form.get("confirmPassword")) {
      setError("رمزها یکسان نیستند.");
      return;
    }
    const params = new URLSearchParams(location.hash.slice(1));
    const uid = params.get("uid");
    const token = params.get("token");
    if (confirm && (!uid || !token)) {
      setError("لینک بازیابی کامل نیست. دوباره درخواست لینک بده.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest<{ detail: string }>(
        confirm ? "/password-reset/confirm" : "/password-reset",
        {
          method: "POST",
          baseUrl: "/api/auth",
          body: confirm
            ? { uid, token, password: form.get("password") }
            : { email: form.get("email") },
        },
      );
      setMessage(result.detail);
      setComplete(true);
      if (confirm) history.replaceState(null, "", location.pathname);
    } catch (reason) {
      setError(
        reason instanceof ApiError
          ? (Object.values(reason.errors).flat()[0] ?? reason.message)
          : "درخواست انجام نشد. دوباره تلاش کنید.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (complete) return <p role="status">{message}</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {confirm ? (
        <>
          <Input
            id="new-password"
            name="password"
            label="رمز عبور تازه"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />
          <Input
            id="confirm-password"
            name="confirmPassword"
            label="تکرار رمز عبور"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />
        </>
      ) : (
        <Input
          id="recovery-email"
          name="email"
          label="ایمیل حساب"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy
          ? "در حال ارسال…"
          : confirm
            ? "ذخیرهٔ رمز تازه"
            : "ارسال لینک بازیابی"}
      </Button>
    </form>
  );
}
