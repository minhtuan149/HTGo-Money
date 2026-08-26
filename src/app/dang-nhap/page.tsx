import LoginPage from "@/components/pages/auth/LoginPage";
import { isAuthenticated } from "@/lib/auth";
import { redirect } from "next/navigation";

type LoginPageSearchParams = {
  google_error?: string;
};

function getGoogleErrorMessage(error?: string) {
  if (!error) return undefined;

  const messages: Record<string, string> = {
    missing_config: "Chưa cấu hình GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET cho đăng nhập Google.",
    missing_auth_secret:
      "Máy chủ chưa cấu hình AUTH_SECRET.",
    invalid_state: "Phiên đăng nhập Google đã hết hạn. Vui lòng thử lại.",
    token_exchange_failed: "Không thể xác thực với Google. Vui lòng thử lại.",
    unverified_email: "Email Google của bạn chưa được xác minh.",
  };

  return messages[error] || "Không thể đăng nhập với Google. Vui lòng thử lại.";
}

export default async function DangNhap({
  searchParams,
}: {
  searchParams?: Promise<LoginPageSearchParams>;
}) {
  if (await isAuthenticated()) {
    redirect("/");
  }

  const params = await searchParams;
  const googleMessage = getGoogleErrorMessage(params?.google_error);

  return <LoginPage initialMessage={googleMessage ? { type: "error", text: googleMessage } : undefined} />;
}
