import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { getAccessories, getVehicles } from "../../api/catalog.api";
import ProductCard from "../../components/common/ProductCard";
import { ErrorState, LoadingState } from "../../components/common/States";
import Icon from "../../components/common/Icon";
import { formatVND, imageOf } from "../../utils/format";

export default function HomePage() {
  const user = useSelector((s) => s.auth.user);
  const [data, setData] = useState({ vehicles: [], accessories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([getVehicles(), getAccessories().catch(() => [])])
      .then(([vehicles, accessories]) => setData({ vehicles, accessories }))
      .catch(() => setError("Không thể tải dữ liệu showroom."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const all = useMemo(
    () => [
      ...data.vehicles.map((x) => ({
        ...x,
        type: "vehicle",
        text: `${x.brand} ${x.model}`,
      })),
      ...data.accessories.map((x) => ({
        ...x,
        type: "accessory",
        text: x.name,
      })),
    ],
    [data],
  );

  const submit = (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    const found = all.find((x) =>
      x.text?.toLowerCase().includes(search.trim().toLowerCase()),
    );
    if (found) {
      navigate(
        `/${found.type === "vehicle" ? "vehicles" : "accessories"}/${found.id}`,
      );
    } else {
      setError("Không tìm thấy xe hoặc phụ kiện phù hợp.");
    }
  };

  const isAvailable = (x) =>
    String(x.status || "available").toLowerCase() === "available";
  const featured = data.vehicles.find(isAvailable);
  const availableVehicles = data.vehicles.filter(isAvailable).length;

  return (
    <>
      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-white py-10 transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#0a0b0e] sm:py-14">
        <div className="container-page">
          <div className="grid items-center gap-10 lg:grid-cols-12">

            {/* Left Column: Greeting, Slogan & Search */}
            <div className="lg:col-span-7 space-y-6">

              {/* Greeting Capsule */}
              <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-600 dark:bg-red-500/10 dark:text-red-400">
                Xin chào, {user?.full_name || "Quý khách"}
              </div>

              {/* Slogan */}
              <h1 className="max-w-xl text-3xl sm:text-5xl font-black leading-[1.1] tracking-tight text-slate-950 dark:text-white">
                Khám phá <span className="text-red-600 dark:text-red-500">chuẩn mực mới</span> của chuyển động.
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Trải nghiệm hệ thống showroom số toàn diện với tuyển tập xe sang cao cấp, phụ kiện chính hãng và quản lý hợp đồng bảo chứng trực tuyến.
              </p>

              {/* Search Form */}
              <form onSubmit={submit} className="flex max-w-xl items-center gap-2">
                <div className="relative flex-1">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Icon name="search" className="h-4 w-4" />
                  </div>
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      if (error) setError("");
                    }}
                    className="field pl-10"
                    placeholder="Tìm thương hiệu, mẫu xe, phụ kiện..."
                  />
                </div>
                <button type="submit" className="btn-primary px-6" aria-label="Tìm kiếm">
                  Tìm kiếm
                </button>
              </form>

              {/* Error Banner if not found */}
              {error && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              {/* Live Showcase Metrics */}
              {!loading && (data.vehicles.length > 0 || data.accessories.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>
                      <strong className="font-tech text-sm font-black text-slate-900 dark:text-white">
                        {availableVehicles}
                      </strong>{" "}
                      mẫu xe sẵn có
                    </span>
                  </div>
                  <span className="h-3.5 w-px bg-slate-200 dark:bg-white/15" />
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    <span>
                      <strong className="font-tech text-sm font-black text-slate-900 dark:text-white">
                        {data.accessories.length}
                      </strong>{" "}
                      phụ kiện
                    </span>
                  </div>
                  <span className="h-3.5 w-px bg-slate-200 dark:bg-white/15" />
                  <div className="flex items-center gap-2">
                    <Icon name="shield" className="h-4 w-4 text-amber-500" />
                    <span>Bảo hành chính hãng 12 tháng</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Featured Vehicle Showcase Card */}
            <div className="relative hidden h-80 lg:block lg:col-span-5">
              {featured ? (
                <Link
                  to={`/vehicles/${featured.id}`}
                  className="group relative block h-full overflow-hidden rounded-2xl border border-slate-200/80 shadow-xl transition-all duration-500 hover:shadow-2xl dark:border-white/10"
                >
                  {imageOf(featured) ? (
                    <img
                      src={imageOf(featured)}
                      alt={`${featured.brand} ${featured.model}`}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-slate-100 dark:bg-slate-900">
                      <Icon name="car" className="h-20 w-20 text-slate-300 dark:text-slate-700" />
                    </div>
                  )}

                  {/* Gradient overlay for text readability over the photo */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                  {/* Top featured chip */}
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Tiêu điểm
                  </div>

                  {/* Bottom Info */}
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-red-400">
                      Premium Collection
                    </p>
                    <h3 className="mt-1 text-xl font-black capitalize text-white truncate">
                      {featured.brand} {featured.model}
                    </h3>
                    <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-2.5">
                      <span className="font-tech text-xl font-black text-white">
                        {formatVND(featured.price)}
                      </span>
                      <span className="text-xs font-bold text-white group-hover:text-red-400 flex items-center gap-1 transition">
                        Xem chi tiết &rarr;
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50 p-6 dark:border-white/10 dark:bg-slate-900/50">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-red-600 dark:text-red-500">
                    Premium Collection
                  </span>
                  <Icon
                    name="car"
                    className="mx-auto h-24 w-24 text-slate-300 dark:text-slate-700"
                  />
                  <div className="text-sm font-bold text-slate-500 dark:text-slate-400">
                    Showroom số Auto Car
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </section>

      {/* Product Sections */}
      <div className="container-page pb-16">
        {loading ? (
          <LoadingState />
        ) : error && !data.vehicles.length ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <div className="space-y-16">
            <Section
              preTitle="Bộ sưu tập tuyển chọn"
              title="Xe mới nổi bật"
              to="/vehicles"
            >
              {data.vehicles.slice(0, 4).map((x) => (
                <ProductCard key={x.id} item={x} type="vehicle" />
              ))}
            </Section>

            <Section
              preTitle="Nâng tầm trải nghiệm"
              title="Phụ kiện dành cho bạn"
              to="/accessories"
            >
              {data.accessories.slice(0, 4).map((x) => (
                <ProductCard key={x.id} item={x} type="accessory" />
              ))}
            </Section>
          </div>
        )}
      </div>
    </>
  );
}

function Section({ preTitle, title, to, children }) {
  return (
    <section>
      <div className="mb-7 flex items-end justify-between border-b border-slate-200/80 pb-4 dark:border-white/[0.08]">
        <div>
          {preTitle && (
            <span className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-red-600 dark:text-red-500">
              {preTitle}
            </span>
          )}
          <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link
          to={to}
          className="group flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-600 transition hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
        >
          <span>Xem tất cả</span>
          <span className="transition-transform duration-300 group-hover:translate-x-1">
            &rarr;
          </span>
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </section>
  );
}
