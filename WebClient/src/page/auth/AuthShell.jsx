import { Link } from "react-router-dom";
import Icon from "../../components/common/Icon";
import background from "../../../assets/lambor.webp";

export default function AuthShell({ title, subtitle, children, login }) {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white dark:bg-[#0a0b0e] md:grid-cols-5">
      <aside className="relative hidden overflow-hidden md:col-span-2 md:block lg:col-span-3">
        <img
          src={background}
          alt="Không gian trưng bày Auto Car"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/10" />
      </aside>

      <section className="col-span-1 flex items-center justify-center px-6 py-14 sm:px-10 md:col-span-3 md:px-14 lg:col-span-2 lg:px-16">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-10 inline-flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-600 text-white">
              <Icon name="car" className="h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-black tracking-wide text-slate-900 dark:text-white">
                AUTO CAR
              </span>
              <span className="font-tech block text-[10px] font-bold uppercase tracking-[0.25em] text-red-600 dark:text-red-400">
                Showroom Deluxe
              </span>
            </span>
          </Link>

          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}

          <div className="mt-8">{children}</div>

          <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
            {login ? "Chưa có tài khoản thành viên?" : "Đã có tài khoản trước đó?"}{" "}
            <Link
              className="font-bold text-red-600 transition-colors hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              to={login ? "/register" : "/login"}
            >
              {login ? "Đăng ký ngay" : "Đăng nhập tại đây"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
