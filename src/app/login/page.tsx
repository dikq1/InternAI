import type { Metadata } from "next";
import { AuthView } from "@/components/views/auth-view";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return <AuthView mode="login" />;
}
