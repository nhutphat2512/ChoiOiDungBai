import React, { useEffect, useState } from "react";
import {
  eventNames,
  eventLabels,
  type ExperienceEvent,
} from "../../experience/types.ts";
const iso = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
export function ExperienceAnalytics() {
  const [from, setFrom] = useState(iso(new Date(Date.now() - 6 * 86400000))),
    [to, setTo] = useState(iso(new Date())),
    [data, setData] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [loadedRange, setLoadedRange] = useState({ from, to });
  async function load() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        "/api/admin/analytics?" + new URLSearchParams({ from, to }),
        { cache: "no-store" },
      );
      const d = await r.json();
      if (!r.ok) throw Error(d.message);
      setData(d);
      setLoadedRange({ from, to });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const total = (event: ExperienceEvent, map?: string, mode?: string) =>
    data?.days.reduce(
      (sum: number, d: any) =>
        sum +
        Object.entries(d.counts).reduce((n: number, [key, value]) => {
          const [e, m, p] = key.split("|");
          return (
            n +
            (e === event && (!map || map === m) && (!mode || mode === p)
              ? Number(value)
              : 0)
          );
        }, 0),
      0,
    ) || 0;
  const pageMax = Math.max(
    1,
    ...(data?.days.map((d: any) =>
      Object.entries(d.counts).reduce(
        (n, [k, v]) => n + (k.startsWith("page_view|") ? Number(v) : 0),
        0,
      ),
    ) || [1]),
  );
  function csv() {
    const rows = [
      ["Ngày", "Sự kiện", "Bản đồ", "Chế độ", "Số lượt"],
      ...data.days.flatMap((d: any) =>
        Object.entries(d.counts).map(([key, count]) => [
          d.date,
          ...key.split("|"),
          count,
        ]),
      ),
    ];
    const blob = new Blob(
      [
        "\ufeff" +
          rows
            .map((r) =>
              r
                .map((v: any) => '"' + String(v).replaceAll('"', '""') + '"')
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "thong-ke-trai-nghiem-" + from + "-" + to + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="cms-access">
      <h1>Thống kê trải nghiệm</h1>
      <p>
        Chỉ dữ liệu được gửi sau khi người dùng đồng ý. Phiên 30 phút không hoạt
        động; trình duyệt duy nhất là ước tính theo mã ngẫu nhiên, không phải số
        người tuyệt đối.
      </p>
      <div className="cms-access-filters">
        <label>
          Từ ngày
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Đến ngày
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        {[1, 7, 30].map((n) => (
          <button
            key={n}
            onClick={() => {
              setFrom(iso(new Date(Date.now() - (n - 1) * 86400000)));
              setTo(iso(new Date()));
            }}
          >
            {n === 1 ? "Hôm nay" : n + " ngày"}
          </button>
        ))}
        <button disabled={busy} onClick={() => void load()}>
          {busy ? "Đang tải…" : "Áp dụng"}
        </button>
        <button
          disabled={
            busy ||
            !data?.days.length ||
            loadedRange.from !== from ||
            loadedRange.to !== to
          }
          onClick={csv}
        >
          Xuất CSV dữ liệu thật
        </button>
      </div>
      {data && (
        <p>
          Đang xem {loadedRange.from} – {loadedRange.to}
          {loadedRange.from !== from || loadedRange.to !== to
            ? " · Bấm Áp dụng để đổi khoảng ngày."
            : ""}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {data && !data.enabled && (
        <p role="status">
          Tracking đang tắt/chưa có ANALYTICS_ENABLED và ANALYTICS_SALT. Không
          bịa dữ liệu để lấp dashboard.
        </p>
      )}
      {data?.days.length ? (
        <>
          <div className="cms-analytics-kpis">
            {eventNames.map((event) => (
              <article key={event}>
                <span>{eventLabels[event]}</span>
                <strong>{total(event)}</strong>
              </article>
            ))}
            <article>
              <span>Phiên trong khoảng ngày</span>
              <strong>{data.sessions}</strong>
            </article>
            <article>
              <span>Trình duyệt ước tính</span>
              <strong>{data.uniqueBrowsers}</strong>
            </article>
          </div>
          <h2>Lượt xem theo ngày · giờ Việt Nam</h2>
          {data.days.map((d: any) => {
            const count = Object.entries(d.counts).reduce(
              (n, [k, v]) => n + (k.startsWith("page_view|") ? Number(v) : 0),
              0,
            );
            return (
              <div className="cms-analytics-bar" key={d.date}>
                <span>{d.date}</span>
                <meter min="0" max={pageMax} value={count} />
                <strong>{count}</strong>
              </div>
            );
          })}
          <h2>Trải nghiệm theo map</h2>
          {["hoi_an", "binh_dinh"].map((map) => (
            <div key={map}>
              <div className="cms-analytics-bar">
                <span>{map === "hoi_an" ? "Hội An" : "Bình Định"}</span>
                <meter
                  min="0"
                  max={Math.max(
                    1,
                    total("map_selected", "hoi_an"),
                    total("map_selected", "binh_dinh"),
                  )}
                  value={total("map_selected", map)}
                />
                <strong>{total("map_selected", map)}</strong>
              </div>
              <p>
                {map === "hoi_an" ? "Hội An" : "Bình Định"}:{" "}
                {total("map_selected", map)} lượt chọn ·{" "}
                {total("game_start", map)} ván bắt đầu ·{" "}
                {total("game_complete", map)} ván hoàn thành
              </p>
            </div>
          ))}
          <h2>Phễu sự kiện</h2>
          {(
            [
              "page_view",
              "experience_start",
              "game_start",
              "game_complete",
            ] as ExperienceEvent[]
          ).map((e) => (
            <div className="cms-analytics-bar" key={e}>
              <span>{eventLabels[e]}</span>
              <meter
                min="0"
                max={Math.max(
                  1,
                  ...(
                    [
                      "page_view",
                      "experience_start",
                      "game_start",
                      "game_complete",
                    ] as ExperienceEvent[]
                  ).map((name) => total(name)),
                )}
                value={total(e)}
              />
              <strong>{total(e)}</strong>
            </div>
          ))}
          <h2>Chơi đơn và multiplayer</h2>
          <div className="cms-access-table">
            <table>
              <thead>
                <tr>
                  <th>Chế độ</th>
                  <th>Bắt đầu</th>
                  <th>Hoàn thành</th>
                </tr>
              </thead>
              <tbody>
                {["single", "multiplayer"].map((m) => (
                  <tr key={m}>
                    <td>{m === "single" ? "Chơi đơn" : "Multiplayer"}</td>
                    <td>{total("game_start", undefined, m)}</td>
                    <td>{total("game_complete", undefined, m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Số lượt là sự kiện, không phải tỷ lệ chuyển đổi theo cùng một nhóm
            người. Dữ liệu là mẫu người đồng ý, có thể thiếu do chặn mạng/không
            đồng ý và có giới hạn chống spam. Không đo voice hoặc tài khoản CMS.
          </p>
        </>
      ) : (
        data && (
          <p>
            Chưa có dữ liệu trong khoảng ngày này. Không có lịch sử trước khi
            bật tracking.
          </p>
        )
      )}
    </section>
  );
}
