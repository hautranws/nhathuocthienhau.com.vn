import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { khongCoQuyen, laAdmin } from "@/lib/nguoi-dung";
import { parsePrice } from "@/lib/format-price";
import { GIA_TOI_DA, docQuyCach } from "@/lib/gia-sapo";

export const dynamic = "force-dynamic";

// Cập nhật giá theo file Sapo, luôn lưu giá cũ TRƯỚC khi đổi để hoàn tác được.
// Lịch sử nằm trong kho riêng tư "lich-su-gia", mỗi lần cập nhật là một file.
// Trình duyệt gọi: "luu" một lần, rồi "ghi" (hoặc "hoan-tac") nhiều lượt tới khi xong.

const KHO = "lich-su-gia";
const MOI_LUOT = 150; // số sản phẩm mỗi lượt, để không quá giờ của máy chủ

interface Gia {
  chiSo: number | null;
  sku: string;
  donVi: string;
  cu: number;
  moi: number;
}
interface LanCapNhat {
  luc: string;
  tenFile: string;
  trangThai: "dang-ghi" | "xong" | "da-hoan-tac";
  sanPham: { id: number; ten: string; gia: Gia[] }[];
}

const loi = (tin: string, status = 400) =>
  NextResponse.json({ error: tin }, { status });

const kho = () => supabaseAdmin.storage.from(KHO);

async function luuLan(ma: string, lan: LanCapNhat) {
  const noiDung = JSON.stringify(lan);
  const gui = () =>
    kho().upload(`${ma}.json`, noiDung, {
      contentType: "application/json",
      cacheControl: "0",
      upsert: true,
    });
  let { error } = await gui();
  if (error) {
    // Lần đầu dùng thì chưa có kho
    await supabaseAdmin.storage.createBucket(KHO, { public: false });
    ({ error } = await gui());
  }
  if (error) throw new Error(`Không lưu được giá cũ: ${error.message}`);
}

async function docLan(ma: string): Promise<LanCapNhat | null> {
  const { data } = await kho().download(`${ma}.json`);
  return data ? JSON.parse(await data.text()) : null;
}

export async function GET() {
  if (!(await laAdmin())) return khongCoQuyen();
  const { data } = await kho().list("", {
    limit: 8,
    sortBy: { column: "name", order: "desc" },
  });
  const ds = await Promise.all(
    (data || [])
      .filter((f) => f.name.endsWith(".json"))
      .map(async (f) => {
        const ma = f.name.slice(0, -5);
        const lan = await docLan(ma);
        return (
          lan && {
            ma,
            luc: lan.luc,
            tenFile: lan.tenFile,
            trangThai: lan.trangThai,
            so: lan.sanPham.reduce((t, s) => t + s.gia.length, 0),
          }
        );
      }),
  );
  return NextResponse.json({ ds: ds.filter(Boolean) });
}

// Đổi giá một sản phẩm. nguoc = true là trả về giá cũ.
// Chỉ trả lại giá nào vẫn đúng bằng giá của lần cập nhật đó, để không đè giá sửa sau.
async function doiMot(sp: LanCapNhat["sanPham"][number], nguoc: boolean) {
  const { data: p, error } = await supabaseAdmin
    .from("products")
    .select("id, price, conversion_units")
    .eq("id", sp.id)
    .maybeSingle();
  if (error || !p) return { duoc: 0, hong: sp.gia.length, boQua: 0 };

  const thay: Record<string, unknown> = {};
  const quyCach = docQuyCach(p.conversion_units);
  let duoc = 0;
  let boQua = 0;
  for (const g of sp.gia) {
    const [tu, den] = nguoc ? [g.moi, g.cu] : [g.cu, g.moi];
    const dv =
      g.chiSo === null
        ? null
        : quyCach.find((q) => String(q?.sku ?? "").trim() === g.sku);
    const dangCo =
      g.chiSo === null
        ? parsePrice(p.price)
        : parsePrice(dv?.price as string | undefined);
    if ((g.chiSo !== null && !dv) || dangCo !== tu) {
      boQua++;
      continue;
    }
    if (dv) {
      dv.price = den;
      thay.conversion_units =
        typeof p.conversion_units === "string"
          ? JSON.stringify(quyCach)
          : quyCach;
    } else {
      thay.price = den;
    }
    duoc++;
  }
  if (!duoc) return { duoc, hong: 0, boQua };
  const { data: xong, error: loiGhi } = await supabaseAdmin
    .from("products")
    .update(thay)
    .eq("id", sp.id)
    .select("id");
  return loiGhi || !xong?.length
    ? { duoc: 0, hong: duoc, boQua }
    : { duoc, hong: 0, boQua };
}

export async function POST(request: NextRequest) {
  if (!(await laAdmin())) return khongCoQuyen();
  try {
    const body = await request.json();

    if (body.viec === "luu") {
      const dong = Array.isArray(body.dong) ? body.dong : [];
      if (!dong.length || dong.length > 6000)
        return loi("Không có giá nào để cập nhật.");
      const theoId = new Map<
        number,
        { chiSo: number | null; moi: number }[]
      >();
      for (const d of dong) {
        const id = Number(d?.id);
        const moi = Number(d?.moi);
        const chiSo = d?.chiSo === null ? null : Number(d?.chiSo);
        if (
          !Number.isInteger(id) ||
          !Number.isInteger(moi) ||
          moi <= 0 ||
          moi > GIA_TOI_DA ||
          (chiSo !== null && !Number.isInteger(chiSo))
        )
          return loi("Có dòng giá không hợp lệ, chưa cập nhật gì cả.");
        theoId.set(id, [...(theoId.get(id) || []), { chiSo, moi }]);
      }

      // Giá cũ đọc thẳng từ kho dữ liệu, không lấy số trình duyệt gửi lên
      const ids = [...theoId.keys()];
      const sanPham: LanCapNhat["sanPham"] = [];
      for (let i = 0; i < ids.length; i += 300) {
        const { data, error } = await supabaseAdmin
          .from("products")
          .select("id, title, sku, price, conversion_units")
          .in("id", ids.slice(i, i + 300));
        if (error) throw error;
        for (const p of data || []) {
          const quyCach = docQuyCach(p.conversion_units);
          const gia = (theoId.get(Number(p.id)) || []).flatMap((d): Gia[] => {
            if (d.chiSo === null)
              return [
                {
                  chiSo: null,
                  sku: String(p.sku ?? "").trim(),
                  donVi: "",
                  cu: parsePrice(p.price),
                  moi: d.moi,
                },
              ];
            const dv = quyCach[d.chiSo];
            const sku = String(dv?.sku ?? "").trim();
            return sku
              ? [
                  {
                    chiSo: d.chiSo,
                    sku,
                    donVi: String(dv.unit_name ?? ""),
                    cu: parsePrice(dv.price as string),
                    moi: d.moi,
                  },
                ]
              : [];
          });
          if (gia.length)
            sanPham.push({ id: Number(p.id), ten: p.title, gia });
        }
      }
      const luc = new Date().toISOString();
      const ma = luc.replace(/[:.]/g, "-");
      await luuLan(ma, {
        luc,
        tenFile: String(body.tenFile ?? "").slice(0, 120),
        trangThai: "dang-ghi",
        sanPham,
      });
      return NextResponse.json({ ma, tong: sanPham.length });
    }

    if (body.viec === "ghi" || body.viec === "hoan-tac") {
      const ma = String(body.ma ?? "");
      const tu = Number(body.tu);
      if (!/^[\dTZ-]{20,30}$/.test(ma) || !Number.isInteger(tu) || tu < 0)
        return loi("Yêu cầu không hợp lệ.");
      const lan = await docLan(ma);
      if (!lan) return loi("Không tìm thấy lần cập nhật này.", 404);
      const nguoc = body.viec === "hoan-tac";
      if (nguoc ? lan.trangThai === "da-hoan-tac" : lan.trangThai !== "dang-ghi")
        return loi("Lần cập nhật này đã xử lý xong rồi.", 409);

      const luot = lan.sanPham.slice(tu, tu + MOI_LUOT);
      const kq = { duoc: 0, hong: 0, boQua: 0 };
      for (let i = 0; i < luot.length; i += 15) {
        const nhom = await Promise.all(
          luot.slice(i, i + 15).map((sp) => doiMot(sp, nguoc)),
        );
        for (const k of nhom) {
          kq.duoc += k.duoc;
          kq.hong += k.hong;
          kq.boQua += k.boQua;
        }
      }
      const tiep = tu + luot.length;
      const xong = tiep >= lan.sanPham.length;
      // Hoàn tác còn món lỗi thì để mở, cho bấm lại
      if (xong && !(nguoc && (kq.hong || body.coHong)))
        await luuLan(ma, {
          ...lan,
          trangThai: nguoc ? "da-hoan-tac" : "xong",
        });
      return NextResponse.json({
        ...kq,
        tiep,
        tong: lan.sanPham.length,
        xong,
      });
    }

    return loi("Yêu cầu không hợp lệ.");
  } catch (e) {
    console.error("Lỗi cập nhật giá:", e);
    return loi(
      e instanceof Error ? e.message : "Có lỗi khi cập nhật giá.",
      500,
    );
  }
}
