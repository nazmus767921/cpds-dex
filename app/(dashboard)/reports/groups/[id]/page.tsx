import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

interface GroupReportPageProps {
  params: Promise<{ id: string }>;
}

async function GroupReportRedirect({ params }: GroupReportPageProps) {
  await connection();
  const { id } = await params;
  redirect(`/groups/${id}`);
  return null;
}

export default function IndividualGroupReportPage(props: GroupReportPageProps) {
  return (
    <Suspense fallback={null}>
      <GroupReportRedirect {...props} />
    </Suspense>
  );
}
