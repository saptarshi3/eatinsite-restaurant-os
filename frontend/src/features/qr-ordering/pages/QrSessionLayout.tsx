import { useEffect, useMemo } from "react";
import { Outlet, useParams, useSearchParams } from "react-router-dom";
import { useStore } from "@/store/useStore";
import { resolveSession } from "../lib/session";
import QrShell from "../components/QrShell";
import SessionStatePage from "./SessionStatePage";

export default function QrSessionLayout() {
  const { restaurantSlug = "", tableToken = "" } = useParams();
  const [search] = useSearchParams();
  const tables = useStore((s) => s.tables);
  const users = useStore((s) => s.users);
  const createTableSession = useStore((s) => s.createTableSession);

  const resolution = useMemo(
    () =>
      resolveSession({
        restaurantSlug,
        tableToken,
        tables,
        users,
        state: search.get("state"),
        preview: search.get("preview") === "1",
        demo: search.get("demo") === "1",
      }),
    [restaurantSlug, tableToken, tables, users, search]
  );

  const session = resolution.session;

  useEffect(() => {
    if (!session || session.demo) return;
    if (!session.isOpen || !session.canOrder) return;
    if (session.table.status === "FREE") {
      createTableSession(session.table.id);
    }
  }, [session, createTableSession]);

  if (!session) {
    return (
      <SessionStatePage
        issue={resolution.issue ?? "invalid"}
        restaurantSlug={restaurantSlug}
        tableToken={tableToken}
        preview={search.get("preview") === "1"}
      />
    );
  }

  return (
    <QrShell session={session}>
      <Outlet context={session} />
    </QrShell>
  );
}
