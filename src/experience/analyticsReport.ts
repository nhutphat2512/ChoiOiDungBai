import { eventNames, eventLabels, type ExperienceEvent } from "./types.ts";
export interface ReportRange {
  from: string;
  to: string;
}
export interface AnalyticsData {
  enabled?: boolean;
  method?: string;
  days: { date: string; counts: Record<string, number> }[];
  sessions: number | null;
  uniqueBrowsers: number | null;
}
export interface ReportRow {
  date: string;
  event: ExperienceEvent;
  map: string;
  mode: string;
  count: number;
}
const maps: Record<string, string> = {
  hoi_an: "Hội An",
  binh_dinh: "Bình Định",
  none: "Không phân loại",
};
const modes: Record<string, string> = {
  single: "Solo",
  multiplayer: "Multiplayer",
  none: "Không phân loại",
};
export function reportRows(
  data: AnalyticsData,
  range: ReportRange,
): ReportRow[] {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(range.from) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(range.to) ||
    range.from > range.to
  )
    throw Error("Khoảng ngày không hợp lệ.");
  return data.days
    .filter(
      (d) =>
        /^\d{4}-\d{2}-\d{2}$/.test(d.date) &&
        Number.isFinite(Date.parse(d.date)) &&
        d.date >= range.from &&
        d.date <= range.to,
    )
    .flatMap((d) =>
      Object.entries(d.counts).flatMap(([key, count]) => {
        const [event, map, mode, ...rest] = key.split("|");
        return !rest.length &&
          eventNames.includes(event as ExperienceEvent) &&
          Object.hasOwn(maps, map) &&
          Object.hasOwn(modes, mode) &&
          Number.isSafeInteger(count) &&
          count > 0
          ? [
              {
                date: d.date,
                event: event as ExperienceEvent,
                map,
                mode,
                count,
              },
            ]
          : [];
      }),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.event.localeCompare(b.event) ||
        a.map.localeCompare(b.map) ||
        a.mode.localeCompare(b.mode),
    );
}
export function canExportReport(
  data: AnalyticsData | null,
  loaded: ReportRange,
  current: ReportRange,
  busy = false,
) {
  return (
    !busy &&
    !!data &&
    loaded.from === current.from &&
    loaded.to === current.to &&
    reportRows(data, loaded).length > 0
  );
}
export const reportFilename = (range: ReportRange, extension: "xlsx" | "csv") =>
  `ChoiOiDungBai_ThongKe_${range.from}_${range.to}.${extension}`;
export function csvReport(data: AnalyticsData, range: ReportRange) {
  const rows = reportRows(data, range);
  if (!rows.length) throw Error("Chưa có dữ liệu thống kê.");
  const safe = (v: unknown) => {
    let s = String(v);
    if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return (
    "\ufeff" +
    [
      ["Ngày", "Sự kiện", "Bản đồ", "Chế độ", "Số lượt"],
      ...rows.map((r) => [
        r.date,
        eventLabels[r.event],
        maps[r.map],
        modes[r.mode],
        r.count,
      ]),
    ]
      .map((r) => r.map(safe).join(","))
      .join("\r\n")
  );
}
export async function createAnalyticsWorkbook(
  data: AnalyticsData,
  range: ReportRange,
) {
  const rows = reportRows(data, range);
  if (!rows.length) throw Error("Chưa có dữ liệu thống kê.");
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  book.creator = "CHÒI OI ĐÚNG BÀI";
  const overview = book.addWorksheet("Tổng quan"),
    daily = book.addWorksheet("Thống kê theo ngày"),
    experience = book.addWorksheet("Thống kê theo trải nghiệm");
  overview.addRow(["BÁO CÁO THỐNG KÊ TRẢI NGHIỆM", ""]);
  overview.addRow(["Từ ngày", new Date(range.from + "T00:00:00Z")]);
  overview.addRow(["Đến ngày", new Date(range.to + "T00:00:00Z")]);
  overview.addRow(["Chỉ số", "Số lượt"]);
  for (const event of eventNames)
    overview.addRow([
      eventLabels[event],
      rows.filter((r) => r.event === event).reduce((n, r) => n + r.count, 0),
    ]);
  overview.addRow([
    "Số lượt chơi solo",
    rows
      .filter((r) => r.event === "game_start" && r.mode === "single")
      .reduce((n, r) => n + r.count, 0),
  ]);
  for (const [label, value] of [
    ["Phiên trong khoảng ngày", data.sessions],
    ["Trình duyệt ước tính", data.uniqueBrowsers],
  ] as const)
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
      overview.addRow([label, value]);
  daily.addRow([
    "Ngày",
    "Loại sự kiện",
    "Bản đồ",
    "Chế độ",
    "Số lượt ghi nhận",
  ]);
  for (const r of rows)
    daily.addRow([
      new Date(r.date + "T00:00:00Z"),
      eventLabels[r.event],
      maps[r.map],
      modes[r.mode],
      r.count,
    ]);
  experience.addRow([
    "Loại hoạt động",
    "Bản đồ",
    "Chế độ",
    "Số lượt",
    "Tỷ trọng sự kiện",
  ]);
  const grouped = new Map<string, number>();
  for (const r of rows) {
    const key = [r.event, r.map, r.mode].join("|");
    grouped.set(key, (grouped.get(key) || 0) + r.count);
  }
  const sum = rows.reduce((n, r) => n + r.count, 0);
  for (const [key, count] of grouped) {
    const [event, map, mode] = key.split("|");
    experience.addRow([
      eventLabels[event as ExperienceEvent],
      maps[map],
      modes[mode],
      count,
      count / sum,
    ]);
  }
  for (const sheet of book.worksheets) {
    sheet.views = [{ state: "frozen", ySplit: sheet === overview ? 4 : 1 }];
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF143F32" },
    };
    sheet.getRow(1).height = 30;
    sheet.columns.forEach((c, i) => {
      c.width = sheet === overview ? (i === 0 ? 46 : 23) : i === 0 ? 32 : 23;
    });
    sheet.eachRow((row) =>
      row.eachCell((cell) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        if (cell.value instanceof Date) cell.numFmt = "dd/mm/yyyy";
        else if (typeof cell.value === "number") cell.numFmt = "#,##0";
      }),
    );
  }
  experience.getColumn(5).numFmt = "0.0%";
  overview.getRow(4).font = { bold: true };
  daily.autoFilter = "A1:E1";
  experience.autoFilter = "A1:E1";
  const buffer = await book.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b)
    throw Error("Không tạo được báo cáo Excel hợp lệ.");
  return bytes;
}
