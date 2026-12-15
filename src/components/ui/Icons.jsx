const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };

function Svg({ size = 20, children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...base} {...rest}>
      {children}
    </svg>
  );
}

export const DesktopIcon = (p) => <Svg {...p}><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M9 20h6M12 16v4" /></Svg>;
export const MonitorIcon = (p) => <Svg {...p}><rect x="2.5" y="4" width="19" height="13" rx="1.5" /><path d="M8 21h8M12 17v4" /></Svg>;
export const WorkstationIcon = (p) => <Svg {...p}><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h6M9 11h6M9 15h3" /></Svg>;
export const PrinterIcon = (p) => <Svg {...p}><path d="M7 8V3h10v5" /><rect x="3" y="8" width="18" height="8" rx="1.5" /><rect x="7" y="13" width="10" height="8" /></Svg>;
export const ShieldIcon = (p) => <Svg {...p}><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" /><path d="M9.5 12l2 2 3.5-4" /></Svg>;
export const LockIcon = (p) => <Svg {...p}><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></Svg>;
export const UserIcon = (p) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>;
export const SupportIcon = (p) => <Svg {...p}><path d="M4 13a8 8 0 0 1 16 0" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /><path d="M19 19a3 3 0 0 1-3 3h-3" /></Svg>;
export const GamepadIcon = (p) => <Svg {...p}><rect x="2.5" y="7" width="19" height="11" rx="5" /><path d="M7 11v4M5 13h4M16 11.5v.01M18.5 14v.01" /></Svg>;
export const BlueprintIcon = (p) => <Svg {...p}><rect x="3" y="3" width="18" height="18" rx="1.5" /><path d="M3 9h18M9 9v12" /><path d="m13 15 2 2 4-4" /></Svg>;
export const BuildingIcon = (p) => <Svg {...p}><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3" /></Svg>;
export const GradCapIcon = (p) => <Svg {...p}><path d="m2 9 10-5 10 5-10 5-10-5z" /><path d="M6 11.5V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" /><path d="M22 9v6" /></Svg>;
export const PhoneIcon = (p) => <Svg {...p}><path d="M22 16.9v2a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 4.2 2 2 0 0 1 5.1 2h2a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" /></Svg>;
export const MailIcon = (p) => <Svg {...p}><rect x="2.5" y="4.5" width="19" height="15" rx="2" /><path d="m3 7 9 6 9-6" /></Svg>;
export const PinIcon = (p) => <Svg {...p}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></Svg>;
export const MenuIcon = (p) => <Svg {...p}><path d="M3 7h18M3 12h18M3 17h18" /></Svg>;
export const CloseIcon = (p) => <Svg {...p}><path d="M18 6 6 18M6 6l12 12" /></Svg>;
export const PaperclipIcon = (p) => <Svg {...p}><path d="m21 12-8.5 8.5a5 5 0 0 1-7-7L14 5a3.5 3.5 0 0 1 5 5L10.5 18.5a2 2 0 0 1-3-3L15 8" /></Svg>;
export const CheckIcon = (p) => <Svg {...p}><path d="M20 6 9 17l-5-5" /></Svg>;
export const ClockIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
export const ArrowRightIcon = (p) => <Svg {...p}><path d="M4 12h15M13 6l6 6-6 6" /></Svg>;
export const CompassIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m15 9-2 5-5 2 2-5 5-2z" /></Svg>;
export const SearchIcon = (p) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" /></Svg>;
export const AlertIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></Svg>;
export const PlusIcon = (p) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const TrashIcon = (p) => <Svg {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>;
export const CalendarIcon = (p) => <Svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Svg>;
export const CpuIcon = (p) => <Svg {...p}><rect x="6" y="6" width="12" height="12" rx="1.5" /><rect x="9.5" y="9.5" width="5" height="5" /><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" /></Svg>;
export const BoardIcon = (p) => <Svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="1.5" /><rect x="7" y="7" width="5" height="5" /><path d="M15 7h2M15 11h2M7 16h10" /></Svg>;
export const MemoryIcon = (p) => <Svg {...p}><rect x="2.5" y="8" width="19" height="8" rx="1" /><path d="M6 11v2M10 11v2M14 11v2M18 11v2M5 16v2M9 16v2M13 16v2M17 16v2" /></Svg>;
export const DriveIcon = (p) => <Svg {...p}><rect x="4" y="3.5" width="16" height="17" rx="2" /><circle cx="12" cy="13" r="3.5" /><path d="M8 7h.01" /></Svg>;
export const SsdIcon = (p) => <Svg {...p}><rect x="3" y="6.5" width="18" height="11" rx="1.5" /><path d="M7 10.5h3M7 13.5h6" /></Svg>;
export const WifiIcon = (p) => <Svg {...p}><path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0" /><path d="M12 19.5v.01" /></Svg>;
export const GpuIcon = (p) => <Svg {...p}><rect x="2.5" y="6.5" width="19" height="9" rx="1.5" /><circle cx="9" cy="11" r="2.5" /><path d="M14 9h4M14 13h4M5 15.5V18" /></Svg>;
export const DiscIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /></Svg>;
export const CaseIcon = (p) => <Svg {...p}><rect x="6" y="2.5" width="12" height="19" rx="1.5" /><path d="M9 6.5h6M9 10h6M12 18v.01" /></Svg>;
export const PowerIcon = (p) => <Svg {...p}><rect x="3" y="6" width="18" height="12" rx="1.5" /><path d="M12 9v6M9.5 12H14.5" /></Svg>;
export const DotsIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></Svg>;

export const DownloadIcon = (p) => <Svg {...p}><path d="M12 4v11M7.5 11 12 15.5 16.5 11M4 20h16" /></Svg>;
