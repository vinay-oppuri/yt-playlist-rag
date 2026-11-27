import { AuthForm } from "../components/AuthForm";

interface AuthViewProps {
  mode: "login" | "signup";
}

export function AuthView({ mode }: AuthViewProps) {
  return <AuthForm mode={mode} />;
}
