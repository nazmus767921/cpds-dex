
import { EmptyState } from "@/components/ui/empty-state"
import { FileQuestionIcon, DashboardIcon, LayersIcon } from "@/lib/icons";

export default function DashboardNotFound() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh] p-4">
      <EmptyState
        icon={FileQuestionIcon}
        title="কাঙ্ক্ষিত তথ্য বা পৃষ্ঠাটি খুঁজে পাওয়া যায়নি (৪০৪)"
        description="আপনি যে গ্রুপ, আনসার, ফাইল বা রিপোর্ট রেকর্ডটিতে প্রবেশের চেষ্টা করছেন তা বিদ্যমান নেই অথবা অপসারিত হয়েছে।"
        action={{
          label: "মূল ড্যাশবোর্ডে যান",
          href: "/dashboard",
          icon: DashboardIcon,
        }}
        secondaryAction={{
          label: "গ্রুপ তালিকায় যান",
          href: "/groups",
        }}
        className="max-w-lg border border-border bg-card shadow-xs"
      />
    </div>
  )
}
