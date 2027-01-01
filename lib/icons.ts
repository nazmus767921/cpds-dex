import * as React from "react";
import {
  Add,
  AddCircle,
  AddressCard,
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowSwapHorizontal,
  ArrowUp,
  ArrowUpRightSquare,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle,
  CheckSquare,
  ChevronDown,
  ChevronExpandY,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  CloudDownload,
  CloudUpload,
  Copy,
  Crown,
  Database,
  Download,
  Edit2,
  Element3,
  Eye,
  FileCheck,
  FileContent,
  FileDown,
  FileError,
  FilePdf,
  FileText,
  FolderOpen,
  Gear,
  Globe,
  Grid3,
  Group,
  Hashtag,
  History,
  Home,
  InfoCircle,
  Keyboard,
  Layers,
  List,
  Loader,
  Lock,
  Menu,
  Moon,
  MoreH,
  Phone,
  Power,
  Printer,
  Profile2user,
  Refresh,
  Repeat,
  RotateLeft,
  RotateRight,
  Save,
  Scan,
  Search,
  SecurityUser,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  SidebarLeft,
  SidebarRight,
  SliderHorizontal,
  SortDownUp,
  Sun,
  Tag,
  Trash2,
  Upload,
  User,
  User2,
  UserAdd,
  UserCheck,
  UserMinus,
  Users,
  UserX,
  X,
  XCircle,
  type IconComponent,
} from "reicon-react";

/**
 * Unified, library-agnostic icon props used across the application.
 * Translates `filled` to the underlying icon library's weight/variant.
 */
export interface AppIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "color"> {
  size?: number | string;
  color?: string;
  filled?: boolean;
  strokeWidth?: number | string;
}

export type AppIcon = React.ComponentType<AppIconProps>;

function wrapReicon(
  Component: IconComponent,
  displayName: string,
  defaultFilled = false,
): AppIcon {
  const Wrapped = React.forwardRef<SVGSVGElement, AppIconProps>(
    ({ filled = defaultFilled, children: _children, dangerouslySetInnerHTML: _html, ...props }, ref) =>
      React.createElement(Component, {
        ref,
        weight: filled ? "Filled" : "Outline",
        ...props,
      }),
  );
  Wrapped.displayName = displayName;
  return Wrapped;
}

/** Minimal 6-dot drag handle (no 1:1 Reicon equivalent). */
export const GripVerticalIcon: AppIcon = React.forwardRef<
  SVGSVGElement,
  AppIconProps
>(({ size = 24, color = "currentColor", filled: _filled, strokeWidth: _sw, ...props }, ref) =>
  React.createElement(
    "svg",
    {
      ref,
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: color,
      "aria-hidden": true,
      ...props,
    },
    React.createElement("circle", { cx: 9, cy: 6, r: 1.5 }),
    React.createElement("circle", { cx: 15, cy: 6, r: 1.5 }),
    React.createElement("circle", { cx: 9, cy: 12, r: 1.5 }),
    React.createElement("circle", { cx: 15, cy: 12, r: 1.5 }),
    React.createElement("circle", { cx: 9, cy: 18, r: 1.5 }),
    React.createElement("circle", { cx: 15, cy: 18, r: 1.5 }),
  ),
);
GripVerticalIcon.displayName = "GripVerticalIcon";

/** Minimal status/indicator circle supporting Outline and Filled weights. */
export const CircleIcon: AppIcon = React.forwardRef<
  SVGSVGElement,
  AppIconProps
>(({ size = 24, color = "currentColor", filled = false, strokeWidth = 1.75, ...props }, ref) =>
  React.createElement(
    "svg",
    {
      ref,
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: filled ? color : "none",
      stroke: color,
      strokeWidth,
      "aria-hidden": true,
      ...props,
    },
    React.createElement("circle", { cx: 12, cy: 12, r: 9 }),
  ),
);
CircleIcon.displayName = "CircleIcon";

// Navigation & Layout
export const DashboardIcon = wrapReicon(Element3, "DashboardIcon");
export const HomeIcon = wrapReicon(Home, "HomeIcon");
export const MenuIcon = wrapReicon(Menu, "MenuIcon");
export const SidebarCloseIcon = wrapReicon(SidebarLeft, "SidebarCloseIcon");
export const SidebarOpenIcon = wrapReicon(SidebarRight, "SidebarOpenIcon");
export const ExternalLinkIcon = wrapReicon(ArrowUpRightSquare, "ExternalLinkIcon");
export const MoreHorizontalIcon = wrapReicon(MoreH, "MoreHorizontalIcon");
export const GlobeIcon = wrapReicon(Globe, "GlobeIcon");
export const KeyboardIcon = wrapReicon(Keyboard, "KeyboardIcon");
export const SunIcon = wrapReicon(Sun, "SunIcon");
export const MoonIcon = wrapReicon(Moon, "MoonIcon");

// Chevrons & Arrows
export const ChevronDownIcon = wrapReicon(ChevronDown, "ChevronDownIcon");
export const ChevronUpIcon = wrapReicon(ChevronUp, "ChevronUpIcon");
export const ChevronLeftIcon = wrapReicon(ChevronLeft, "ChevronLeftIcon");
export const ChevronRightIcon = wrapReicon(ChevronRight, "ChevronRightIcon");
export const ChevronsUpDownIcon = wrapReicon(ChevronExpandY, "ChevronsUpDownIcon");
export const ArrowDownIcon = wrapReicon(ArrowDown, "ArrowDownIcon");
export const ArrowUpIcon = wrapReicon(ArrowUp, "ArrowUpIcon");
export const ArrowLeftIcon = wrapReicon(ArrowLeft, "ArrowLeftIcon");
export const ArrowRightIcon = wrapReicon(ArrowRight, "ArrowRightIcon");
export const SwapIcon = wrapReicon(ArrowSwapHorizontal, "SwapIcon");
export const SortIcon = wrapReicon(SortDownUp, "SortIcon");

// Actions & Controls
export const AddIcon = wrapReicon(Add, "AddIcon");
export const AddCircleIcon = wrapReicon(AddCircle, "AddCircleIcon");
export const CloseIcon = wrapReicon(X, "CloseIcon");
export const CheckIcon = wrapReicon(Check, "CheckIcon");
export const CheckSquareIcon = wrapReicon(CheckSquare, "CheckSquareIcon");
export const EditIcon = wrapReicon(Edit2, "EditIcon");
export const DeleteIcon = wrapReicon(Trash2, "DeleteIcon");
export const SearchIcon = wrapReicon(Search, "SearchIcon");
export const FilterSlidersIcon = wrapReicon(SliderHorizontal, "FilterSlidersIcon");
export const SettingsIcon = wrapReicon(Gear, "SettingsIcon");
export const CopyIcon = wrapReicon(Copy, "CopyIcon");
export const SaveIcon = wrapReicon(Save, "SaveIcon");
export const DownloadIcon = wrapReicon(Download, "DownloadIcon");
export const UploadIcon = wrapReicon(Upload, "UploadIcon");
export const UploadCloudIcon = wrapReicon(CloudUpload, "UploadCloudIcon");
export const RefreshIcon = wrapReicon(Refresh, "RefreshIcon");
export const RepeatIcon = wrapReicon(Repeat, "RepeatIcon");
export const UndoIcon = wrapReicon(RotateLeft, "UndoIcon");
export const RedoIcon = wrapReicon(RotateRight, "RedoIcon");
export const PrinterIcon = wrapReicon(Printer, "PrinterIcon");
export const EyeIcon = wrapReicon(Eye, "EyeIcon");
export const ScanIcon = wrapReicon(Scan, "ScanIcon");
export const SpinnerIcon = wrapReicon(Loader, "SpinnerIcon");
export const PowerIcon = wrapReicon(Power, "PowerIcon");
export const LockIcon = wrapReicon(Lock, "LockIcon");

// Status & Alerts
export const ErrorCircleIcon = wrapReicon(AlertCircle, "ErrorCircleIcon");
export const WarningIcon = wrapReicon(AlertTriangle, "WarningIcon");
export const CheckCircleIcon = wrapReicon(CheckCircle, "CheckCircleIcon");
export const CloseCircleIcon = wrapReicon(XCircle, "CloseCircleIcon");
export const ErrorOctagonIcon = wrapReicon(XCircle, "ErrorOctagonIcon");
export const InfoIcon = wrapReicon(InfoCircle, "InfoIcon");

// People, Roles & Security
export const UserIcon = wrapReicon(User, "UserIcon");
export const MembersIcon = wrapReicon(User2, "MembersIcon");
export const GroupsIcon = wrapReicon(Profile2user, "GroupsIcon");
export const UserAddIcon = wrapReicon(UserAdd, "UserAddIcon");
export const UserRemoveIcon = wrapReicon(UserMinus, "UserRemoveIcon");
export const UserCheckIcon = wrapReicon(UserCheck, "UserCheckIcon");
export const UserInactiveIcon = wrapReicon(UserX, "UserInactiveIcon");
export const UserSettingsIcon = wrapReicon(SecurityUser, "UserSettingsIcon");
export const ShieldIcon = wrapReicon(Shield, "ShieldIcon");
export const ShieldAlertIcon = wrapReicon(ShieldAlert, "ShieldAlertIcon");
export const ShieldCheckIcon = wrapReicon(ShieldCheck, "ShieldCheckIcon");
export const ShieldOffIcon = wrapReicon(ShieldOff, "ShieldOffIcon");
export const CrownIcon = wrapReicon(Crown, "CrownIcon");
export const AwardIcon = wrapReicon(Award, "AwardIcon");
export const IdCardIcon = wrapReicon(AddressCard, "IdCardIcon");
export const PhoneIcon = wrapReicon(Phone, "PhoneIcon");

// Domain, Files & Data
export const BuildingIcon = wrapReicon(Building2, "BuildingIcon");
export const CalendarIcon = wrapReicon(Calendar, "CalendarIcon");
export const ClockIcon = wrapReicon(Clock, "ClockIcon");
export const HistoryIcon = wrapReicon(History, "HistoryIcon");
export const ArchiveIcon = wrapReicon(Archive, "ArchiveIcon");
export const DatabaseIcon = wrapReicon(Database, "DatabaseIcon");
export const BackupRestoreIcon = wrapReicon(CloudDownload, "BackupRestoreIcon");
export const LayersIcon = wrapReicon(Layers, "LayersIcon");
export const ColumnsIcon = wrapReicon(Grid3, "ColumnsIcon");
export const ClipboardListIcon = wrapReicon(ClipboardList, "ClipboardListIcon");
export const ListOrderedIcon = wrapReicon(List, "ListOrderedIcon");
export const HashIcon = wrapReicon(Hashtag, "HashIcon");
export const TagIcon = wrapReicon(Tag, "TagIcon");
export const FileTextIcon = wrapReicon(FileText, "FileTextIcon");
export const FilePdfIcon = wrapReicon(FilePdf, "FilePdfIcon");
export const FileCheckIcon = wrapReicon(FileCheck, "FileCheckIcon");
export const FileDownloadIcon = wrapReicon(FileDown, "FileDownloadIcon");
export const FileQuestionIcon = wrapReicon(FileError, "FileQuestionIcon");
export const SpreadsheetIcon = wrapReicon(FileContent, "SpreadsheetIcon");
export const FolderOpenIcon = wrapReicon(FolderOpen, "FolderOpenIcon");
