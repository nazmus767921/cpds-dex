"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createPersonAction,
  getDuplicateWarningsAction,
  updatePersonAction,
} from "../actions/people-actions";
import { toast } from "sonner";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { PrefixedBadgeInput } from "@/components/shared/prefixed-badge-input";
import type { PersonItem, GroupOptionSummary } from "./person-panel";

export interface DesignationOption {
  id: string;
  nameBn: string;
  category: string;
  badgeTypeLabel: string;
}

interface PersonSheetFormProps {
  person: PersonItem | null;
  designations: DesignationOption[];
  activeGroups?: GroupOptionSummary[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  departmentPrefix?: string;
}

interface FormInnerProps {
  person: PersonItem | null;
  designations: DesignationOption[];
  activeGroups?: GroupOptionSummary[];
  onCancel: () => void;
  onSuccess: () => void;
  departmentPrefix?: string;
}

function PersonFormInner({
  person,
  designations,
  activeGroups = [],
  onCancel,
  onSuccess,
  departmentPrefix = "১৬/",
}: FormInnerProps) {
  const isEditing = Boolean(person);

  const [fullName, setFullName] = useState(person?.fullName ?? "");
  const [ansarId, setAnsarId] = useState(person?.ansarId ?? "");
  const [codeNo, setCodeNo] = useState(person?.codeNo ?? "");
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [badgeNoOriginal, setBadgeNoOriginal] = useState(person?.badgeNoOriginal ?? "");
  const [fatherName, setFatherName] = useState(person?.fatherName ?? "");
  const [motherName, setMotherName] = useState(person?.motherName ?? "");
  const [designationId, setDesignationId] = useState<string>(person?.designationId ?? "none");
  const [groupId, setGroupId] = useState<string>("none");

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Non-blocking duplicate warnings state
  const [warnings, setWarnings] = useState<{
    phone?: boolean;
    codeNo?: boolean;
    badgeNo?: boolean;
  }>({});

  const selectedDesignation = designations.find((d) => d.id === designationId);
  const isTopRole =
    selectedDesignation?.category === "deputy_head" ||
    selectedDesignation?.category === "assistant_deputy_head";

  const handleDesignationChange = (val: string | null) => {
    const nextDesId = val ?? "none";
    setDesignationId(nextDesId);
    const chosen = designations.find((d) => d.id === nextDesId);
    if (
      chosen?.category === "deputy_head" ||
      chosen?.category === "assistant_deputy_head"
    ) {
      setGroupId("none");
    }
  };

  // Live duplicate warning check on blur
  async function triggerWarningCheck() {
    try {
      const res = await getDuplicateWarningsAction({
        phone: phone.trim() || undefined,
        codeNo: codeNo.trim() || undefined,
        badgeNo: badgeNoOriginal.trim() || undefined,
        excludePersonId: person?.id,
      });
      setWarnings({
        phone: res.hasDuplicatePhone,
        codeNo: res.hasDuplicateCodeNo,
        badgeNo: res.hasDuplicateBadgeNo,
      });
    } catch {
      // Ignore background warning check failure
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setServerError("নাম আবশ্যক এবং কমপক্ষে ২ অক্ষরের হতে হবে।");
      return;
    }

    if (!ansarId.trim()) {
      setServerError("আনসার আইডি আবশ্যক।");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        fullName: fullName.trim(),
        ansarId: ansarId.trim(),
        codeNo: codeNo.trim() || null,
        phone: phone.trim() || null,
        badgeNoOriginal: badgeNoOriginal.trim() || null,
        fatherName: fatherName.trim() || null,
        motherName: motherName.trim() || null,
        designationId: designationId === "none" ? null : designationId,
      };

      if (isEditing && person) {
        await updatePersonAction({
          ...payload,
          id: person.id,
        });
        toast.success("সদস্যের তথ্য সফলভাবে আপডেট করা হয়েছে");
      } else {
        await createPersonAction({
          ...payload,
          groupId: isTopRole || groupId === "none" ? null : groupId,
        });
        toast.success("নতুন সদস্য সফলভাবে নিবন্ধিত হয়েছে");
      }

      onSuccess();
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
        {serverError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        {/* Full Name */}
        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="text-sm font-medium">
            নাম <span className="text-destructive">*</span>
          </Label>
          <Input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="যেমন: মোঃ রফিকুল ইসলাম"
            required
            disabled={loading}
          />
        </div>

        {/* Designation */}
        <div className="space-y-1.5">
          <Label htmlFor="designation" className="text-sm font-medium">
            পদবি (ঐচ্ছিক)
          </Label>
          <Select
            value={designationId}
            onValueChange={handleDesignationChange}
            disabled={loading}
          >
            <SelectTrigger id="designation" className="w-full">
              <SelectValue placeholder="পদবি নির্বাচন করুন" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">আনসার (পদবি নেই)</SelectItem>
              {designations.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.nameBn} ({d.badgeTypeLabel})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Optional Group Assignment on Creation */}
        {!isEditing && !isTopRole && activeGroups && activeGroups.length > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="groupId" className="text-sm font-medium">
              গ্রুপ নির্ধারণ (ঐচ্ছিক)
            </Label>
            <Select
              value={groupId}
              onValueChange={(val) => setGroupId(val ?? "none")}
              disabled={loading}
            >
              <SelectTrigger id="groupId" className="w-full">
                <SelectValue placeholder="গ্রুপ নির্বাচন করুন (ঐচ্ছিক)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">কোনো গ্রুপ নয় (পরে বণ্টন করা যাবে)</SelectItem>
                {activeGroups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    লিডার: {g.leaderName} {g.leaderBadge ? `(${g.leaderBadge})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              সদস্যকে তৈরি করার সাথে সাথেই একটি গ্রুপে অন্তর্ভুক্ত করতে পারেন।
            </p>
          </div>
        )}

        {/* Badge Number */}
        <div className="space-y-1.5">
          <Label htmlFor="badgeNo" className="text-sm font-medium">
            ব্যাজ নম্বর (ম্যানুয়াল এন্ট্রি)
          </Label>
          <PrefixedBadgeInput
            id="badgeNo"
            value={badgeNoOriginal}
            onChange={setBadgeNoOriginal}
            prefix={departmentPrefix}
            onBlur={triggerWarningCheck}
            placeholder="১"
            disabled={loading}
          />
          {warnings.badgeNo && (
            <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>এই ব্যাজ নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।</span>
            </p>
          )}
        </div>

        {/* Ansar ID */}
        <div className="space-y-1.5">
          <Label htmlFor="ansarId" className="text-sm font-medium">
            আনসার আইডি / আইডি নং <span className="text-destructive">*</span>
          </Label>
          <Input
            id="ansarId"
            value={ansarId}
            onChange={(e) => setAnsarId(e.target.value.toUpperCase())}
            placeholder="যেমন: 0012345"
            className="uppercase tabular-nums"
            required
            disabled={loading}
          />
        </div>

        {/* Code No / Card No */}
        <div className="space-y-1.5">
          <Label htmlFor="codeNo" className="text-sm font-medium">
            কার্ড নং / কোড নং
          </Label>
          <Input
            id="codeNo"
            value={codeNo}
            onChange={(e) => setCodeNo(e.target.value.toUpperCase())}
            onBlur={triggerWarningCheck}
            placeholder="যেমন: 0987"
            className="uppercase tabular-nums"
            disabled={loading}
          />
          {warnings.codeNo && (
            <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>এই কোড নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।</span>
            </p>
          )}
        </div>

        {/* Phone */}
        <div className="space-y-1.5">
          <Label htmlFor="phone" className="text-sm font-medium">
            মোবাইল নম্বর
          </Label>
          <Input
            id="phone"
            value={phone}
            onChange={(e) => setPhone(formatBangladeshiPhone(e.target.value))}
            onBlur={triggerWarningCheck}
            placeholder="যেমন: 01794-799 114"
            className="tabular-nums"
            disabled={loading}
          />
          {warnings.phone && (
            <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>এই মোবাইল নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।</span>
            </p>
          )}
        </div>

        {/* Father Name */}
        <div className="space-y-1.5">
          <Label htmlFor="fatherName" className="text-sm font-medium">
            পিতার নাম
          </Label>
          <Input
            id="fatherName"
            value={fatherName}
            onChange={(e) => setFatherName(e.target.value)}
            placeholder="পিতার নাম"
            disabled={loading}
          />
        </div>

        {/* Mother Name */}
        <div className="space-y-1.5">
          <Label htmlFor="motherName" className="text-sm font-medium">
            মাতার নাম
          </Label>
          <Input
            id="motherName"
            value={motherName}
            onChange={(e) => setMotherName(e.target.value)}
            placeholder="মাতার নাম"
            disabled={loading}
          />
        </div>
      </div>

      {/* Fixed Sticky Footer with Equally Spanned Action Buttons */}
      <div className="shrink-0 p-6 pt-3 bg-muted/25">
        <div className="grid grid-cols-2 gap-3 w-full">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="w-full"
          >
            বাতিল
          </Button>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "সংরক্ষণ হচ্ছে..." : isEditing ? "আপডেট করুন" : "যোগ করুন"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function PersonSheetForm({
  person,
  designations,
  activeGroups,
  open,
  onOpenChange,
  onSuccess,
  departmentPrefix = "১৬/",
}: PersonSheetFormProps) {
  const isEditing = Boolean(person);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-lg p-0 flex flex-col h-full overflow-hidden"
      >
        <div className="px-6 pt-6 pb-2 shrink-0">
          <SheetHeader className="p-0 text-left">
            <SheetTitle className="text-xl font-bold text-foreground normal-case tracking-normal font-heading">
              {isEditing ? "ব্যক্তির তথ্য সম্পাদনা" : "নতুন সদস্য নিবন্ধন"}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground mt-1">
              সকল ফিল্ড বাংলায় অথবা ইংরেজিতে পূরণ করতে পারেন। আনসার আইডি অনন্য (Unique) হতে হবে।
            </SheetDescription>
          </SheetHeader>
        </div>

        {open && (
          <PersonFormInner
            key={person?.id ?? "new"}
            person={person}
            designations={designations}
            activeGroups={activeGroups}
            departmentPrefix={departmentPrefix}
            onCancel={() => onOpenChange(false)}
            onSuccess={() => {
              onSuccess();
              onOpenChange(false);
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
