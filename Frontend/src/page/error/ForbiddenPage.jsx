import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { getAdminLandingPath } from "../../utils/adminAccess";

export default function ForbiddenPage() {
  const user = useSelector((state) => state.auth.user);

  return (
    <section className="grid min-h-[60vh] place-items-center">
      <div className="max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-6xl font-black text-rose-600">403</p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          Không có quyền truy cập
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Tài khoản của bạn không được phép sử dụng chức năng này.
        </p>
        <Link
          to={getAdminLandingPath(user)}
          replace
          className="mt-7 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Quay về trang được phép
        </Link>
      </div>
    </section>
  );
}
