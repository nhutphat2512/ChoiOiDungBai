import React, { useEffect, useState } from "react";
import {
  roles,
  roleLabels,
  moduleLabels,
  modules,
  actions,
  roleGrants,
  type AdminIdentity,
  type AdminRole,
  type Grants,
} from "../../utils/permissions.ts";
import { useConfirmation } from "./ConfirmDialog.tsx";
export async function accessRequest(path: string, init: RequestInit = {}) {
  const r = await fetch("/api/admin/" + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const d = await r.json();
  if (!r.ok) throw Error(d.message || "Không thực hiện được yêu cầu.");
  return d;
}
export function AccessManagement({
  audit = false,
  identity,
}: {
  audit?: boolean;
  identity?: AdminIdentity | null;
}) {
  const [users, setUsers] = useState<AdminIdentity[]>([]),
    [events, setEvents] = useState<any[]>([]),
    [selected, setSelected] = useState<AdminIdentity | null>(null),
    [query, setQuery] = useState(""),
    [roleFilter, setRoleFilter] = useState(""),
    [statusFilter, setStatusFilter] = useState(""),
    [sort, setSort] = useState("name"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(false);
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [newRole, setNewRole] = useState<AdminRole>("viewer"),
    [draftRole, setDraftRole] = useState<AdminRole>("viewer"),
    [grants, setGrants] = useState<Grants>({}),
    [actor, setActor] = useState(""),
    [action, setAction] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const { confirm, dialog } = useConfirmation();
  async function refresh() {
    const d = await accessRequest("users");
    setUsers(d.users);
    if (audit) {
      const params = new URLSearchParams({
        actor,
        action,
        ...(from ? { from: from + "T00:00:00.000Z" } : {}),
        ...(to ? { to: to + "T23:59:59.999Z" } : {}),
      });
      setEvents((await accessRequest("audit?" + params)).events);
    }
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await fn();
      setMessage("Đã được máy chủ xác nhận.");
    } catch (e) {
      setFailed(true);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run(refresh);
  }, [audit]);
  function select(u: AdminIdentity) {
    setSelected(u);
    setDraftRole(u.role);
    setGrants(structuredClone(u.grants));
  }
  async function update(u: AdminIdentity, patch: object) {
    if (
      !(await confirm(
        "Thay đổi này thu hồi toàn bộ phiên hiện tại của tài khoản. Tiếp tục?",
      ))
    )
      return;
    await run(async () => {
      await accessRequest("users/" + u.id, {
        method: "PATCH",
        body: JSON.stringify({ ...patch, version: u.version }),
      });
      setSelected(null);
      await refresh();
    });
  }
  const visible = users
    .filter(
      (u) =>
        u.username.toLowerCase().includes(query.toLowerCase()) &&
        (!roleFilter || u.role === roleFilter) &&
        (!statusFilter || u.status === statusFilter),
    )
    .sort((a, b) =>
      sort === "created"
        ? (b.createdAt || "").localeCompare(a.createdAt || "")
        : sort === "login"
          ? (b.lastLoginAt || "").localeCompare(a.lastLoginAt || "")
          : a.username.localeCompare(b.username),
    );
  const date = (s?: string) =>
    s ? new Date(s).toLocaleString("vi-VN") : "Chưa có dữ liệu";
  return (
    <section className="cms-access">
      <h1>{audit ? "Nhật ký hoạt động" : "Người dùng & Phân quyền"}</h1>
      <p>
        {audit
          ? "Chỉ ghi nhận từ khi triển khai. Giữ 5.000 sự kiện gần nhất; mỗi lần lọc tối đa 500 bản ghi."
          : "Quyền được kiểm tra lại tại server. Thay đổi quyền, khóa hoặc thu hồi truy cập sẽ vô hiệu phiên cũ."}
      </p>
      {dialog}
      {message && (
        <p
          role={failed ? "alert" : "status"}
          className="cms-access-notice"
          data-error={failed}
        >
          {message}
        </p>
      )}
      <fieldset disabled={busy}>
        {audit ? (
          <>
            <div className="cms-access-filters">
              <select
                aria-label="Tài khoản thực hiện"
                value={actor}
                onChange={(e) => setActor(e.target.value)}
              >
                <option value="">Mọi tài khoản</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username}
                  </option>
                ))}
              </select>
              <input
                aria-label="Loại thao tác"
                placeholder="Loại thao tác…"
                value={action}
                onChange={(e) => setAction(e.target.value)}
              />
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
              <button onClick={() => void run(refresh)}>Lọc nhật ký</button>
            </div>
            <div className="cms-access-table">
              <table>
                <thead>
                  <tr>
                    {[
                      "Thời gian",
                      "Tài khoản",
                      "Thao tác",
                      "Đối tượng",
                      "Kết quả",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => (
                    <tr key={e.id}>
                      <td>{date(e.time)}</td>
                      <td>{e.actor}</td>
                      <td>{e.action}</td>
                      <td>{e.target}</td>
                      <td>{e.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!events.length && <p>Không có sự kiện phù hợp.</p>}
            </div>
          </>
        ) : (
          <>
            <div className="cms-access-filters">
              <input
                aria-label="Tìm tài khoản"
                placeholder="Tìm tài khoản…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label="Lọc vai trò"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">Mọi vai trò</option>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {roleLabels[r]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Lọc trạng thái"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Mọi trạng thái</option>
                <option value="active">Hoạt động</option>
                <option value="locked">Đã khóa</option>
              </select>
              <select
                aria-label="Sắp xếp"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="name">Tên A–Z</option>
                <option value="created">Mới tạo</option>
                <option value="login">Đăng nhập gần nhất</option>
              </select>
              <button onClick={() => void run(refresh)}>Tải lại</button>
            </div>
            <div className="cms-access-table">
              <table>
                <thead>
                  <tr>
                    {[
                      "Tài khoản",
                      "Vai trò",
                      "Trạng thái",
                      "Ngày tạo",
                      "Đăng nhập gần nhất",
                      "",
                    ].map((t, i) => (
                      <th key={i}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => (
                    <tr key={u.id}>
                      <td>
                        {u.username}
                        {u.legacy && <small> Chủ gốc được bảo vệ</small>}
                      </td>
                      <td>
                        <span className="cms-access-badge">
                          {roleLabels[u.role]}
                        </span>
                      </td>
                      <td>{u.status === "active" ? "Hoạt động" : "Đã khóa"}</td>
                      <td>{date(u.createdAt)}</td>
                      <td>{date(u.lastLoginAt)}</td>
                      <td>
                        <button onClick={() => select(u)}>
                          Chi tiết / quyền
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visible.length && <p>Không có tài khoản phù hợp.</p>}
            </div>
            <form
              className="cms-access-card"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  await accessRequest("users", {
                    method: "POST",
                    body: JSON.stringify({ username, password, role: newRole }),
                  });
                  setPassword("");
                  setUsername("");
                  await refresh();
                });
              }}
            >
              <h2>Tạo tài khoản quản trị</h2>
              <p>
                Mật khẩu riêng 12–256 ký tự. Chuyển thông tin đăng nhập qua kênh
                riêng cho người nhận.
              </p>
              <label>
                Tài khoản
                <input
                  autoComplete="off"
                  required
                  minLength={3}
                  maxLength={80}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
              <label>
                Mật khẩu
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={256}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label>
                Vai trò
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {roleLabels[r]}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">
                {busy ? "Đang lưu…" : "Tạo tài khoản"}
              </button>
            </form>
            {selected && (
              <div className="cms-access-card">
                <h2>Quyền của {selected.username}</h2>
                <label>
                  Vai trò
                  <select
                    disabled={selected.legacy || selected.id === identity?.id}
                    value={draftRole}
                    onChange={(e) => {
                      const r = e.target.value as AdminRole;
                      setDraftRole(r);
                      setGrants(structuredClone(roleGrants[r]));
                    }}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {roleLabels[r]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="cms-access-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Module</th>
                        {actions.map((a) => (
                          <th key={a}>
                            {
                              {
                                view: "Xem",
                                create: "Tạo",
                                edit: "Sửa",
                                delete: "Xóa",
                                publish: "Duyệt / công bố",
                                manage: "Quản lý",
                              }[a]
                            }
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {modules.map((m) => (
                        <tr key={m}>
                          <th>{moduleLabels[m]}</th>
                          {actions.map((a) => (
                            <td key={a}>
                              <input
                                type="checkbox"
                                aria-label={moduleLabels[m] + " " + a}
                                disabled={
                                  selected.legacy ||
                                  selected.id === identity?.id ||
                                  draftRole === "super_admin" ||
                                  ["users", "security", "audit"].includes(m)
                                }
                                checked={
                                  draftRole === "super_admin" ||
                                  !!grants[m]?.includes(a)
                                }
                                onChange={(e) =>
                                  setGrants({
                                    ...grants,
                                    [m]: e.target.checked
                                      ? [...(grants[m] || []), a]
                                      : (grants[m] || []).filter(
                                          (v) => v !== a,
                                        ),
                                  })
                                }
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="cms-access-filters">
                  {!selected.legacy && selected.id !== identity?.id && (
                    <>
                      <button
                        onClick={() =>
                          void update(selected, {
                            role: draftRole,
                            ...(draftRole !== "super_admin" ? { grants } : {}),
                          })
                        }
                      >
                        Lưu vai trò & quyền
                      </button>
                      <button
                        onClick={() =>
                          void update(selected, {
                            status:
                              selected.status === "active"
                                ? "locked"
                                : "active",
                          })
                        }
                      >
                        {selected.status === "active"
                          ? "Khóa tài khoản"
                          : "Mở khóa"}
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            await confirm("Xóa tài khoản và thu hồi mọi phiên?")
                          )
                            await run(async () => {
                              await accessRequest(
                                "users/" +
                                  selected.id +
                                  "?version=" +
                                  selected.version,
                                { method: "DELETE" },
                              );
                              setSelected(null);
                              await refresh();
                            });
                        }}
                      >
                        Xóa tài khoản
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => void update(selected, { revoke: true })}
                  >
                    Thu hồi mọi phiên
                  </button>
                  <button onClick={() => setSelected(null)}>
                    Đóng chi tiết
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
