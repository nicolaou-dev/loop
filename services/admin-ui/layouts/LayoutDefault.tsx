import "./tailwind.css";
import { AuthProvider } from "../lib/auth-context";

export default function LayoutDefault({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
    </AuthProvider>
  );
}
