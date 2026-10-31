"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import type { PersonItem } from "./person-details-dialog";

export interface DesignationOption {
  id: string;
  nameBn: string;
  category: string;
  badgeTypeLabel: string;
}

interface PersonSheetFormProps {
  person: PersonItem | null;
  designations: DesignationOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PersonSheetForm({
  person,
  designations,
  open,
  onOpenChange,
  onSuccess,
}: PersonSheetFormProps) {
  const isEditing = Boolean(person);

  const [fullName, setFullName] = useState("");
  const [ansarId, setAnsarId] = useState("");
  const [codeNo, setCodeNo] = useState("");
  const [phone, setPhone] = useState("");
  const [badgeNoOriginal, setBadgeNoOriginal] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [designationId, setDesignationId] = useState<string>("none");

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Non-blocking duplicate warnings state
  const [warnings, setWarnings] = useState<{
    phone?: boolean;
    codeNo?: boolean;
    badgeNo?: boolean;
  }>({});

  useEffect(() => {
    if (person) {
      setFullName(person.fullName ?? "");
      setAnsarId(person.ansarId ?? "");
      setCodeNo(person.codeNo ?? "");
      setPhone(person.phone ?? "");
      setBadgeNoOriginal(person.badgeNoOriginal ?? "");
      setFatherName(person.fatherName ?? "");
      setMotherName(person.motherName ?? "");
      setDesignationId(person.designationId ?? "none");
    } else {
      setFullName("");
      setAnsarId("");
      setCodeNo("");
      setPhone("");
      setBadgeNoOriginal("");
      setFatherName("");
      setMotherName("");
      setDesignationId("none");
    }
    setServerError(null);
    setWarnings({});
  }, [person, open]);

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
      } else {
        await createPersonAction(payload);
      }

      onSuccess();
      onOpenChange(false);
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg overflow-y-auto px-6 py-6"
      >
        <SheetHeader className="mb-4">
          <SheetTitle className="text-xl font-bold text-foreground">
            {isEditing ? "ব্যক্তির তথ্য সম্পাদনা" : "নতুন ব্যক্তি যোগ করুন"}
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            সকল ফিল্ড বাংলায় অথবা ইংরেজিতে পূরণ করতে পারেন। আনসার আইডি অনন্য (Unique) হতে হবে।
          </SheetDescription>
        </SheetHeader>

        {serverError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
              onValueChange={(val) => setDesignationId(val ?? "none")}
              disabled={loading}
            >
              <SelectTrigger id="designation" className="w-full">
                <SelectValue placeholder="পদবি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">সাধারণ সদস্য (পদবি নেই)</SelectItem>
                {designations.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.nameBn} ({d.badgeTypeLabel})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Badge Number */}
          <div className="space-y-1.5">
            <Label htmlFor="badgeNo" className="text-sm font-medium">
              ব্যাজ নম্বর (ম্যানুয়াল এন্ট্রি)
            </Label>
            <Input
              id="badgeNo"
              value={badgeNoOriginal}
              onChange={(e) => setBadgeNoOriginal(e.target.value)}
              onBlur={triggerWarningCheck}
              placeholder="যেমন: ১৬/২ বা 16/2"
              disabled={loading}
            />
            {warnings.badgeNo && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                ⚠️ এই ব্যাজ নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।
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
              onChange={(e) => setAnsarId(e.target.value)}
              placeholder="যেমন: 0012345"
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
              onChange={(e) => setCodeNo(e.target.value)}
              onBlur={triggerWarningCheck}
              placeholder="যেমন: 0987"
              disabled={loading}
            />
            {warnings.codeNo && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                ⚠️ এই কোড নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।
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
              onChange={(e) => setPhone(e.target.value)}
              onBlur={triggerWarningCheck}
              placeholder="যেমন: 01700000000"
              disabled={loading}
            />
            {warnings.phone && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                ⚠️ এই মোবাইল নম্বরে ইতিমধ্যে অন্য সক্রিয় সদস্য বিদ্যমান।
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

          <SheetFooter className="mt-6 flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              বাতিল
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "সংরক্ষণ হচ্ছে..." : isEditing ? "আপডেট করুন" : "যোগ করুন"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
