export async function allowCmsNavigation(target: EventTarget = window) {
  const checks: Promise<boolean>[] = [];
  target.dispatchEvent(
    new CustomEvent("cms-before-navigate", { detail: checks }),
  );
  try {
    return (await Promise.all(checks)).every(Boolean);
  } catch {
    return false;
  }
}
export function isAdminAccessShortcut(
  event: Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "altKey" | "code">,
) {
  return (
    (event.ctrlKey || event.metaKey) && event.altKey && event.code === "KeyA"
  );
}
