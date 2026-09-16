export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface PasswordRule {
  key: string;
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    key: "length",
    label: "At least 8 characters",
    test: (p) => p.length >= 8,
  },
  {
    key: "uppercase",
    label: "One uppercase letter (A-Z)",
    test: (p) => /[A-Z]/.test(p),
  },
  {
    key: "lowercase",
    label: "One lowercase letter (a-z)",
    test: (p) => /[a-z]/.test(p),
  },
  {
    key: "number",
    label: "One number (0-9)",
    test: (p) => /\d/.test(p),
  },
];

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Email is required.";
  if (value.length > 254) return "Email must be under 254 characters.";
  if (!EMAIL_RE.test(value)) return "Enter a valid email address.";
  return null;
}

export function passwordValidation(
  password: string
): { ok: boolean; failed: PasswordRule[] } {
  const failed = PASSWORD_RULES.filter((rule) => !rule.test(password));
  return { ok: failed.length === 0, failed };
}

export function validatePassword(password: string): string | null {
  const { ok, failed } = passwordValidation(password);
  if (ok) return null;
  if (!password) return "Password is required.";
  return `Password must include: ${failed.map((r) => r.label).join(", ")}.`;
}

export function validateConfirmPassword(
  password: string,
  confirm: string
): string | null {
  if (password !== confirm) return "Passwords do not match.";
  return null;
}