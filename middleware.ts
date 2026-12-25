import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Chặn mọi trang /admin ngay ở máy chủ: phải đăng nhập bằng email và có trong
// bảng admin_users. Có lỗi gì cũng chặn, không cho qua.
export async function middleware(request: NextRequest) {
  const veDangNhap = () =>
    NextResponse.redirect(new URL("/login?redirect=/admin", request.url));

  try {
    const response = NextResponse.next();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
          },
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return veDangNhap();

    const { data: admin } = await supabase
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();
    if (!admin) return NextResponse.redirect(new URL("/", request.url));

    return response;
  } catch (error) {
    console.error("Middleware error:", error);
    return veDangNhap();
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
