import { redirect } from "next/navigation";

interface GroupReportPageProps {
  params: Promise<{ id: string }>;
}

export default async function IndividualGroupReportPage({
  params,
}: GroupReportPageProps) {
  const { id } = await params;
  redirect(`/groups/${id}`);
}
