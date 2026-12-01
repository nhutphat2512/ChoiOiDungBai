import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ExcelJS from "exceljs";
import {
  createAnalyticsWorkbook,
  reportRows,
  canExportReport,
  csvReport,
  reportFilename,
  type AnalyticsData,
} from "../experience/analyticsReport.ts";
const range = { from: "2026-11-01", to: "2026-11-02" };
const data: AnalyticsData = {
  days: [
    { date: "2026-10-31", counts: { "page_view|none|none": 99 } },
    {
      date: "2026-11-01",
      counts: {
        "page_view|none|none": 12,
        "game_start|hoi_an|single": 3,
        "room_created|binh_dinh|multiplayer": 2,
        '=WEBSERVICE("bad")|none|none': 50,
      },
    },
    {
      date: "2026-11-02",
      counts: {
        "game_complete|hoi_an|single": 2,
        "room_joined|binh_dinh|multiplayer": 4,
      },
    },
  ],
  sessions: 5,
  uniqueBrowsers: 4,
};
test("xlsx is a genuine readable three-sheet workbook with numeric API counts and dates", async () => {
  const bytes = await createAnalyticsWorkbook(
    {
      ...data,
      token: "secret-do-not-export",
      sessionId: "private-session",
    } as any,
    range,
  );
  assert.equal(bytes[0], 80);
  assert.equal(bytes[1], 75);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes as any);
  assert.deepEqual(
    book.worksheets.map((s) => s.name),
    ["Tổng quan", "Thống kê theo ngày", "Thống kê theo trải nghiệm"],
  );
  const daily = book.getWorksheet(2)!;
  assert.equal(daily.rowCount, 6);
  assert.ok(daily.getCell("A2").value instanceof Date);
  assert.equal(typeof daily.getCell("E2").value, "number");
  assert.equal(daily.getColumn(1).width, 32);
  assert.equal(daily.getRow(1).font.bold, true);
  const rows = reportRows(data, range);
  assert.equal(
    rows.reduce((n, r) => n + r.count, 0),
    23,
  );
  const contents = JSON.stringify(book.model);
  assert.doesNotMatch(
    contents,
    /secret-do-not-export|private-session|WEBSERVICE|2026-10-31/,
  );
  for (const sheet of book.worksheets)
    sheet.eachRow((row) =>
      row.eachCell((cell) => {
        assert.equal(cell.type === ExcelJS.ValueType.Formula, false);
      }),
    );
  const overview = book.getWorksheet(1)!;
  const values = overview
    .getSheetValues()
    .flatMap((r: any) => (Array.isArray(r) ? [r] : []));
  assert.ok(
    values.some((r: any) => r[1] === "Số lượt chơi solo" && r[2] === 3),
  );
});
test("exports reject empty data, stale filters, busy requests and use exact loaded range filenames", async () => {
  assert.equal(canExportReport(data, range, range), true);
  assert.equal(
    canExportReport(data, range, { ...range, to: "2026-11-03" }),
    false,
  );
  assert.equal(canExportReport(data, range, range, true), false);
  assert.equal(canExportReport({ ...data, days: [] }, range, range), false);
  await assert.rejects(
    () => createAnalyticsWorkbook({ ...data, days: [] }, range),
    /Chưa có dữ liệu/,
  );
  assert.equal(
    reportFilename(range, "xlsx"),
    "ChoiOiDungBai_ThongKe_2026-11-01_2026-11-02.xlsx",
  );
  const csv = csvReport(data, range);
  assert.match(csv, /2026-11-01/);
  assert.doesNotMatch(csv, /2026-10-31|WEBSERVICE/);
  assert.match(csv, /"12"/);
});
test("dashboard contains concise empty state, no removed technical text, and keeps tracking untouched", () => {
  const source = fs.readFileSync(
    new URL("../components/views/ExperienceAnalytics.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /Chưa có dữ liệu thống kê/);
  assert.doesNotMatch(
    source,
    /ANALYTICS_ENABLED|ANALYTICS_SALT|Không bịa dữ liệu|Không có lịch sử|Phiên 30 phút/,
  );
  assert.match(source, /Xuất Excel/);
  assert.match(source, /Xuất CSV/);
  assert.doesNotMatch(
    source,
    /trackExperience|chooseAnalytics|analyticsEnabled/,
  );
});

test('aggregate reports export real counters without inventing browser or session totals',async()=>{
 const aggregate:AnalyticsData={...data,method:'aggregate-counters-v1',sessions:null,uniqueBrowsers:null};
 const bytes=await createAnalyticsWorkbook(aggregate,range);const book=new ExcelJS.Workbook();await book.xlsx.load(bytes as any);assert.equal(book.worksheets.length,3);const content=JSON.stringify(book.model);assert.doesNotMatch(content,/Phiên trong khoảng ngày|Trình duyệt ước tính/);assert.ok(csvReport(aggregate,range).includes('12'));assert.equal(reportRows(aggregate,range).filter(r=>r.event==='page_view')[0].count,12);
});
