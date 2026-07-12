"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { loginUser, registerUser, requestPasswordReset } from "@/app/actions";
import { 
  Eye, 
  EyeOff, 
  LockKeyhole, 
  Mail, 
  Loader2, 
  Check,
  AlertCircle,
  UserRound
} from "lucide-react";

interface LoginPageProps {
  initialMessage?: {
    type: "error" | "info";
    text: string;
  };
}

export default function LoginPage({ initialMessage }: LoginPageProps) {
  const router = useRouter();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<"name" | "email" | "password" | "confirmPassword" | "">("");
  const [formMessage, setFormMessage] = useState<{ type: "error" | "info"; text: string } | null>(initialMessage || null);
  
  // Validation state
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; confirmPassword?: string }>({});

  const validateForm = () => {
    const newErrors: { name?: string; email?: string; password?: string; confirmPassword?: string } = {};

    if (isRegisterMode && name.trim().length < 2) {
      newErrors.name = "Vui lòng nhập họ tên từ 2 ký tự";
    }

    if (!email.trim()) {
      newErrors.email = "Vui lòng nhập email";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(email)) {
        newErrors.email = "Email không hợp lệ";
      }
    }

    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 6) {
      newErrors.password = "Mật khẩu phải từ 6 ký tự";
    }

    if (isRegisterMode && confirmPassword !== password) {
      newErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMessage(null);
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const result = isRegisterMode
        ? await registerUser(name, email, password)
        : await loginUser(email, password, rememberMe);

      if (!result.ok) {
        setFormMessage({
          type: "error",
          text: result.message || (isRegisterMode ? "Không thể đăng ký. Vui lòng thử lại." : "Không thể đăng nhập. Vui lòng thử lại."),
        });
        return;
      }

      setIsSuccess(true);
      window.setTimeout(() => router.replace("/"), 700);
    } catch (error) {
      console.error(isRegisterMode ? "Registration failed:" : "Login failed:", error);
      setFormMessage({
        type: "error",
        text: isRegisterMode ? "Có lỗi xảy ra khi đăng ký. Vui lòng thử lại." : "Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setFormMessage(null);

    try {
      const result = await requestPasswordReset(email);
      setFormMessage({
        type: result.ok ? "info" : "error",
        text: result.message || "Không thể xử lý yêu cầu khôi phục mật khẩu.",
      });
    } catch (error) {
      console.error("Password reset request failed:", error);
      setFormMessage({
        type: "error",
        text: "Có lỗi xảy ra khi yêu cầu khôi phục mật khẩu.",
      });
    }
  };

  const toggleAuthMode = () => {
    setIsRegisterMode(prev => !prev);
    setErrors({});
    setFormMessage(null);
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#F7FBF4] text-main-text flex items-center justify-center p-4">
      <Image
        src="/login_bg_mobi.png"
        alt=""
        fill
        sizes="(max-width: 767px) 100vw, 0px"
        className="absolute inset-0 object-cover object-left-bottom md:hidden"
        priority
        aria-hidden="true"
      />
      <Image
        src="/login_bg_main.png"
        alt=""
        fill
        sizes="(min-width: 768px) 100vw, 0px"
        className="absolute inset-0 hidden object-cover object-left-bottom md:block"
        priority
        aria-hidden="true"
      />
      {/* Lớp phủ gradient nền nhẹ */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#4CAF7D]/5 via-transparent to-[#4CAF7D]/10 pointer-events-none" />
      <div className="absolute inset-0 bg-white/10 pointer-events-none" />

      <section className="relative z-10 w-full max-w-[420px] animate-fade-in">
        <div className="w-full rounded-[28px] border border-white/90 bg-white/85 px-5 py-7 shadow-[0_24px_64px_rgba(23,53,42,0.12)] backdrop-blur-2xl sm:px-8 sm:py-9">
          
          {isSuccess ? (
            /* Màn hình thông báo Đăng nhập thành công cực kỳ đẹp */
            <div className="flex flex-col items-center justify-center py-8 text-center animate-fade-in">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF7EE] text-[#28A66A] shadow-[0_12px_24px_rgba(40,166,106,0.18)] mb-5 animate-bounce">
                <Check className="h-8 w-8" strokeWidth={3} />
              </div>
              <h3 className="text-xl font-extrabold text-[#112F22] tracking-tight">
                {isRegisterMode ? "Đăng ký thành công!" : "Đăng nhập thành công!"}
              </h3>
              <p className="mt-2.5 text-xs text-[#4F6356] font-medium max-w-[240px] leading-relaxed">
                {isRegisterMode ? "Tài khoản của bạn đã sẵn sàng. Đang chuyển hướng đến trang chủ..." : "Chào mừng bạn quay lại với HTGo Money. Đang chuyển hướng đến trang chủ..."}
              </p>
              <div className="mt-6 flex items-center gap-2 bg-[#EAF7EE] text-[#28A66A] px-3.5 py-1.5 rounded-full text-[11px] font-bold shadow-sm">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Đang tải dữ liệu</span>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center">
              
              {/* Logo và Header */}
              <div className="mb-6 text-center">
                <div className="mb-4 flex justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-md border border-white/80 overflow-hidden transform hover:scale-105 transition-transform duration-300">
                    <Image
                      src="/logo.svg"
                      alt="HTGo Money Logo"
                      width={56}
                      height={56}
                      className="h-full w-full object-cover"
                      priority
                    />
                  </span>
                </div>
                
                <h2 className="text-2xl font-extrabold tracking-tight text-[#112F22]">
                  {isRegisterMode ? "Đăng ký" : "Đăng nhập"}
                </h2>
                <p className="mt-1 text-xs font-medium text-secondary-text">
                  {isRegisterMode ? "Tạo tài khoản HTGo Money mới" : "Chào mừng bạn quay trở lại!"}
                </p>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                {isRegisterMode && (
                  <div>
                    <label className="block">
                      <span className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                        focusedField === "name" ? "text-primary-dark" : "text-[#2A3E34]"
                      }`}>
                        Họ tên
                      </span>
                      <span className="relative block">
                        <UserRound className={`pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 transition-colors duration-300 ${
                          errors.name
                            ? "text-[#E75A5A]"
                            : focusedField === "name"
                              ? "text-primary"
                              : "text-[#7D8B86]"
                        }`} />
                        <input
                          type="text"
                          autoComplete="name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) {
                              setErrors(prev => ({ ...prev, name: undefined }));
                            }
                          }}
                          onFocus={() => setFocusedField("name")}
                          onBlur={() => setFocusedField("")}
                          placeholder="Nhập họ tên"
                          className={`h-11 w-full rounded-xl border bg-white/70 pl-11 pr-4 text-xs text-main-text outline-none transition-all duration-300 placeholder:text-[#A8B1AF] ${
                            errors.name
                              ? "border-[#E75A5A] focus:border-[#E75A5A] focus:ring-4 focus:ring-[#E75A5A]/10 bg-white"
                              : "border-[#DCE5DF] hover:border-[#BFCFDE] focus:border-primary focus:ring-4 focus:ring-primary/10 focus:bg-white"
                          }`}
                        />
                      </span>
                    </label>
                    {errors.name && (
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-[#E75A5A] font-semibold animate-fade-in">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {errors.name}
                      </span>
                    )}
                  </div>
                )}
                
                {/* Trường nhập Email */}
                <div>
                  <label className="block">
                    <span className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                      focusedField === "email" ? "text-primary-dark" : "text-[#2A3E34]"
                    }`}>
                      Email
                    </span>
                    <span className="relative block">
                      <Mail className={`pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 transition-colors duration-300 ${
                        errors.email 
                          ? "text-[#E75A5A]" 
                          : focusedField === "email" 
                            ? "text-primary" 
                            : "text-[#7D8B86]"
                      }`} />
                      <input
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) {
                            setErrors(prev => ({ ...prev, email: undefined }));
                          }
                        }}
                        onFocus={() => setFocusedField("email")}
                        onBlur={() => setFocusedField("")}
                        placeholder="Nhập email"
                        className={`h-11 w-full rounded-xl border bg-white/70 pl-11 pr-4 text-xs text-main-text outline-none transition-all duration-300 placeholder:text-[#A8B1AF] ${
                          errors.email
                            ? "border-[#E75A5A] focus:border-[#E75A5A] focus:ring-4 focus:ring-[#E75A5A]/10 bg-white"
                            : "border-[#DCE5DF] hover:border-[#BFCFDE] focus:border-primary focus:ring-4 focus:ring-primary/10 focus:bg-white"
                        }`}
                      />
                    </span>
                  </label>
                  {errors.email && (
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-[#E75A5A] font-semibold animate-fade-in">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.email}
                    </span>
                  )}
                </div>

                {/* Trường nhập Mật khẩu */}
                <div>
                  <label className="block">
                    <span className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                      focusedField === "password" ? "text-primary-dark" : "text-[#2A3E34]"
                    }`}>
                      Mật khẩu
                    </span>
                    <span className="relative block">
                      <LockKeyhole className={`pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 transition-colors duration-300 ${
                        errors.password 
                          ? "text-[#E75A5A]" 
                          : focusedField === "password" 
                            ? "text-primary" 
                            : "text-[#7D8B86]"
                      }`} />
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete={isRegisterMode ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) {
                            setErrors(prev => ({ ...prev, password: undefined }));
                          }
                        }}
                        onFocus={() => setFocusedField("password")}
                        onBlur={() => setFocusedField("")}
                        placeholder="Nhập mật khẩu"
                        className={`h-11 w-full rounded-xl border bg-white/70 pl-11 pr-11 text-xs text-main-text outline-none transition-all duration-300 placeholder:text-[#A8B1AF] ${
                          errors.password
                            ? "border-[#E75A5A] focus:border-[#E75A5A] focus:ring-4 focus:ring-[#E75A5A]/10 bg-white"
                            : "border-[#DCE5DF] hover:border-[#BFCFDE] focus:border-primary focus:ring-4 focus:ring-primary/10 focus:bg-white"
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        onClick={() => setShowPassword(prev => !prev)}
                        className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#7D8B86] transition hover:bg-primary-light hover:text-primary-dark"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4.5 w-4.5" />
                        ) : (
                          <Eye className="h-4.5 w-4.5" />
                        )}
                      </button>
                    </span>
                  </label>
                  {errors.password && (
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-[#E75A5A] font-semibold animate-fade-in">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.password}
                    </span>
                  )}
                </div>

                {isRegisterMode && (
                  <div>
                    <label className="block">
                      <span className={`mb-1.5 block text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                        focusedField === "confirmPassword" ? "text-primary-dark" : "text-[#2A3E34]"
                      }`}>
                        Xác nhận mật khẩu
                      </span>
                      <span className="relative block">
                        <LockKeyhole className={`pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 transition-colors duration-300 ${
                          errors.confirmPassword
                            ? "text-[#E75A5A]"
                            : focusedField === "confirmPassword"
                              ? "text-primary"
                              : "text-[#7D8B86]"
                        }`} />
                        <input
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (errors.confirmPassword) {
                              setErrors(prev => ({ ...prev, confirmPassword: undefined }));
                            }
                          }}
                          onFocus={() => setFocusedField("confirmPassword")}
                          onBlur={() => setFocusedField("")}
                          placeholder="Nhập lại mật khẩu"
                          className={`h-11 w-full rounded-xl border bg-white/70 pl-11 pr-4 text-xs text-main-text outline-none transition-all duration-300 placeholder:text-[#A8B1AF] ${
                            errors.confirmPassword
                              ? "border-[#E75A5A] focus:border-[#E75A5A] focus:ring-4 focus:ring-[#E75A5A]/10 bg-white"
                              : "border-[#DCE5DF] hover:border-[#BFCFDE] focus:border-primary focus:ring-4 focus:ring-primary/10 focus:bg-white"
                          }`}
                        />
                      </span>
                    </label>
                    {errors.confirmPassword && (
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-[#E75A5A] font-semibold animate-fade-in">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {errors.confirmPassword}
                      </span>
                    )}
                  </div>
                )}

                {formMessage && (
                  <div
                    className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[11px] font-semibold leading-relaxed animate-fade-in ${
                      formMessage.type === "error"
                        ? "border-[#F2B7B7] bg-[#FFF4F4] text-[#C93F3F]"
                        : "border-[#CDEAD5] bg-[#F4FBF6] text-[#278A57]"
                    }`}
                    role={formMessage.type === "error" ? "alert" : "status"}
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{formMessage.text}</span>
                  </div>
                )}

                {/* Nhớ mật khẩu & Quên mật khẩu */}
                <div className={`items-center justify-between pt-0.5 ${isRegisterMode ? "hidden" : "flex"}`}>
                  <button
                    type="button"
                    onClick={() => setRememberMe(prev => !prev)}
                    className="flex items-center gap-2 cursor-pointer select-none group text-left"
                  >
                    <span className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-all duration-200 ${
                      rememberMe
                        ? "bg-primary border-primary text-white shadow-[0_3px_8px_rgba(76,175,125,0.25)]"
                        : "border-[#C2D1C8] bg-white group-hover:border-primary"
                    }`}>
                      {rememberMe && <Check className="h-3 w-3" strokeWidth={3.5} />}
                    </span>
                    <span className="text-[11px] sm:text-xs font-semibold text-[#4F6356] group-hover:text-main-text transition-colors duration-200">
                      Ghi nhớ đăng nhập
                    </span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    className="text-[11px] sm:text-xs font-bold text-primary-dark hover:text-primary transition-colors duration-200"
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                {/* Nút Submit */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="h-11 w-full rounded-xl bg-gradient-to-r from-[#33A35E] via-[#3CB665] to-[#42C65D] text-xs font-bold text-white shadow-[0_8px_20px_rgba(51,163,94,0.18)] transition-all duration-300 hover:brightness-105 hover:shadow-[0_12px_24px_rgba(51,163,94,0.26)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-primary/20 flex items-center justify-center gap-2 disabled:opacity-90 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      <span>{isRegisterMode ? "Đang đăng ký..." : "Đang đăng nhập..."}</span>
                    </>
                  ) : (
                    <span>{isRegisterMode ? "Đăng ký" : "Đăng nhập"}</span>
                  )}
                </button>
              </form>

              {/* Phân tách xã hội */}
              <div className="my-5 flex items-center gap-3 text-[10px] font-bold text-secondary-text uppercase tracking-wider">
                <span className="h-[1px] flex-1 bg-[#E2ECE5]" />
                <span>{isRegisterMode ? "Hoặc đăng ký bằng" : "Hoặc đăng nhập bằng"}</span>
                <span className="h-[1px] flex-1 bg-[#E2ECE5]" />
              </div>

              {/* Đăng nhập với Google */}
              <a
                href="/api/auth/google"
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#DCE5DF] bg-white/70 text-xs font-bold text-[#1F2D27] shadow-[0_2px_6px_rgba(0,0,0,0.01)] transition-all duration-300 hover:bg-[#F9FBF9] hover:border-[#C9D9CF] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-primary/10"
              >
                <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{isRegisterMode ? "Đăng ký với Google" : "Đăng nhập với Google"}</span>
              </a>

              {/* Đăng ký ngay */}
              <p className="mt-6 text-center text-xs font-semibold text-secondary-text">
                {isRegisterMode ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
                <button
                  type="button"
                  onClick={toggleAuthMode}
                  className="font-bold text-[#278A57] hover:text-[#4CAF7D] transition-colors duration-200"
                >
                  {isRegisterMode ? "Đăng nhập" : "Đăng ký ngay"}
                </button>
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
