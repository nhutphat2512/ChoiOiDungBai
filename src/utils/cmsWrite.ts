/** The editor must keep its current state until the server acknowledges this existing CMS API. */
export async function writeCmsContent(
  content: object,
  fetcher: typeof fetch = fetch,
) {
  const response = await fetcher("/api/site-content", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  const result = await response.json().catch(() => null);
  if (
    !response.ok ||
    result?.success !== true ||
    !result.data ||
    typeof result.data !== "object" ||
    Array.isArray(result.data)
  )
    throw Error(
      "Chưa khôi phục được nội dung trên máy chủ. Dữ liệu hiện tại được giữ nguyên.",
    );
  return result.data;
}
