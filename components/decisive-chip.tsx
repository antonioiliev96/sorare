import { statLabel } from "@/lib/sorare/stats";

type IconProps = { className?: string };

function Ball({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5l3.8 2.8-1.5 4.5H9.7l-1.5-4.5z" fill="currentColor" stroke="none" />
      <path d="M12 7.5V3.2M15.8 10.3l4-1.3M14.3 14.8l2.5 3.5M9.7 14.8l-2.5 3.5M8.2 10.3l-4-1.3" />
    </svg>
  );
}

function PassArrow({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5" cy="18" r="2.2" fill="currentColor" stroke="none" />
      <path d="M7.5 16.5C11 9 15 6.5 20 6" />
      <path d="M16 3.5L20 6l-2.8 3.6" />
    </svg>
  );
}

function PenaltySpot({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="4" width="18" height="11" rx="1" />
      <circle cx="12" cy="19.5" r="1.8" fill="currentColor" stroke="none" />
      <path d="M9 13V7h2.5a1.8 1.8 0 010 3.6H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GoalLine({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M3 19V6h18v13" />
      <path d="M3 19h18" strokeDasharray="2 2" />
      <circle cx="12" cy="13" r="3" fill="currentColor" stroke="none" />
      <path d="M12 9V3.5M10 5.5l2-2 2 2" strokeLinejoin="round" />
    </svg>
  );
}

function Shield({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" strokeLinecap="round" />
    </svg>
  );
}

function Glove({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 21v-3.5L4.5 13a1.6 1.6 0 012.7-1.7L9 13.5V5a1.5 1.5 0 013 0v5V4a1.5 1.5 0 013 0v6V5.5a1.5 1.5 0 013 0V15c0 3-1.8 6-5 6z" />
    </svg>
  );
}

function Card({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <rect x="6.5" y="3" width="11" height="18" rx="1.8" transform="rotate(10 12 12)" fill="currentColor" />
    </svg>
  );
}

function Warning({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 3.5L21.5 20h-19z" />
      <path d="M12 10v4.5" strokeLinecap="round" />
      <circle cx="12" cy="17.3" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const ICONS: Record<string, (props: IconProps) => React.ReactElement> = {
  goals: Ball,
  goal_assist: PassArrow,
  assist_penalty_won: PenaltySpot,
  clearance_off_line: GoalLine,
  last_man_tackle: Shield,
  penalty_save: Glove,
  red_card: Card,
  own_goals: Ball,
  penalty_conceded: PenaltySpot,
  error_lead_to_goal: Warning,
};

export function DecisiveChip({
  stat,
  count,
  positive,
  size = "sm",
}: {
  stat: string;
  count: number;
  positive: boolean;
  size?: "sm" | "md";
}) {
  const Icon = ICONS[stat];
  const tone = positive
    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
    : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200";
  const iconTone = positive
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-red-600 dark:text-red-400";
  const sizing = size === "md" ? "gap-1.5 px-3 py-1 text-sm" : "gap-1 px-2 py-0.5 text-xs";
  const iconSize = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full font-medium ${sizing} ${tone}`}>
      {Icon && (
        <span aria-hidden className="contents">
          <Icon className={`shrink-0 ${iconSize} ${iconTone}`} />
        </span>
      )}
      {count} &times; {statLabel(stat)}
    </span>
  );
}
