import { notFound } from "next/navigation";
import { ADMIN_TABLES, type AdminTable } from "@/lib/admin/spec";
import { TableView } from "../../components/table-view";

export function generateStaticParams() {
  return ADMIN_TABLES.map((table) => ({ table }));
}

export default async function Page(props: PageProps<"/admin/data/[table]">) {
  const { table } = await props.params;
  if (!ADMIN_TABLES.includes(table as AdminTable)) notFound();

  return <TableView table={table as AdminTable} />;
}
