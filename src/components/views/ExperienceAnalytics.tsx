import React, { useEffect, useState, useRef } from "react";
import {
  eventNames,
  eventLabels,
  type ExperienceEvent,
} from "../../experience/types.ts";
import {
  canExportReport,
  csvReport,
  createAnalyticsWorkbook,
  reportFilename,
  reportRows,
  type AnalyticsData,
} from "../../experience/analyticsReport.ts";
const iso = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
export function ExperienceAnalytics() {
  const [from, setFrom] = useState(iso(new Date(Date.now() - 6 * 86400000))),
    [to, setTo] = useState(iso(new Date())),
    [data, setData] = useState<AnalyticsData | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [loadedRange, setLoadedRange] = useState({ from, to });
  const request = useRef(0);
  const [exporting, setExporting] = useState(false),
    [notice, setNotice] = useState("");
  async function load() {
    const seq = ++request.current;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        "/api/admin/analytics?scope=aggregate&" + new URLSearchParams({ from, to }),
        { cache: "no-store" },
      );
      const d = await r.json();
      if (!r.ok) throw Error(d.message);
      if (seq !== request.current) return;
      setData(d);
      setLoadedRange({ from, to });
    } catch (e) {
      if (seq === request.current) {
        setData(null);
        setError((e as Error).message);
      }
    } finally {
      if (seq === request.current) setBusy(false);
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
  const exportAllowed = canExportReport(
    data,
    loadedRange,
    { from, to },
    busy || exporting,
  );
  async function download(format: "xlsx" | "csv") {
    if (!exportAllowed || !data) return;
    setExporting(true);
    setNotice("");
    setError("");
    try {
      const content =
        format === "xlsx"
          ? await createAnalyticsWorkbook(data, loadedRange)
          : csvReport(data, loadedRange);
      const blob = new Blob(
        [
          typeof content === "string"
            ? content
            : new Uint8Array(content).buffer,
        ],
        {
          type:
            format === "xlsx"
              ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              : "text/csv;charset=utf-8",
        },
      );
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = reportFilename(loadedRange, format);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice("Đã tạo báo cáo.");
    } catch (e) {
      setError(
        (e as Error).message || "Không thể tạo báo cáo. Vui lòng thử lại.",
      );
    } finally {
      setExporting(false);
    }
  }
  return (
    <section className="cms-access">
      <h1>Thống kê trải nghiệm</h1>
      <p>Số lượt ghi nhận tổng hợp · Giờ Việt Nam. Không đo số người duy nhất.</p>
      {data && <p role="status">{data.enabled ? "Đang tiếp nhận lượt truy cập và hoạt động." : "Chưa mở tiếp nhận thống kê mới."}</p>}
      <fieldset disabled={exporting} className="cms-access-filters">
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
        <div className="cms-analytics-exports">
          <button
            className="cms-export-primary"
            disabled={!exportAllowed}
            onClick={() => void download("xlsx")}
          >
            {exporting ? "Đang tạo báo cáo…" : "Xuất Excel"}
          </button>
          <button
            disabled={!exportAllowed}
            onClick={() => void download("csv")}
          >
            Xuất CSV
          </button>
        </div>
      </fieldset>
      {notice && <p role="status">{notice}</p>}

      {data && (
        <p>
          Đang xem {loadedRange.from} – {loadedRange.to}
          {loadedRange.from !== from || loadedRange.to !== to
            ? " · Bấm Áp dụng để đổi khoảng ngày."
            : ""}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {data && reportRows(data, loadedRange).length ? (
        <>
          <div className="cms-analytics-kpis">
            {eventNames.map((event) => (
              <article key={event}>
                <span>{eventLabels[event]}</span>
                <strong>{total(event)}</strong>
              </article>
            ))}
            {data.sessions!==null&&<article>
              <span>Phiên trong khoảng ngày</span>
              <strong>{data.sessions}</strong>
            </article>}
            {data.uniqueBrowsers!==null&&<article>
              <span>Trình duyệt ước tính</span>
              <strong>{data.uniqueBrowsers}</strong>
            </article>}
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
        </>
      ) : (
        data && <p role="status">Chưa có dữ liệu thống kê.</p>
      )}
    </section>
  );
}
