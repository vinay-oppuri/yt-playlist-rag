import { AuthForm } from "../components/auth-form";

interface AuthViewProps {
  mode: "login" | "signup";
}

export function AuthView({ mode }: AuthViewProps) {
  return <AuthForm mode={mode} />;
}
