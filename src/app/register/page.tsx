import type { Metadata } from "next";
import { AuthView } from "@/components/views/auth-view";

export const metadata: Metadata = { title: "Регистрация" };

export default function RegisterPage() {
  return <AuthView mode="register" />;
}
