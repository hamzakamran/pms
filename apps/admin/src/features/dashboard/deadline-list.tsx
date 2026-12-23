import { type Deadline, describeDeadline } from '@pms/shared';
import { Link } from 'react-router';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { formatDate, plural } from '@/lib/format';

function describeTime(daysLeft: number): { tone: Tone; text: string } {
  if (daysLeft < 0) return { tone: 'bad', text: `${plural(-daysLeft, 'day')} ago` };
  if (daysLeft === 0) return { tone: 'bad', text: 'Today' };
  return { tone: daysLeft <= 30 ? 'warning' : 'neutral', text: `${plural(daysLeft, 'day')} left` };
}

export function DeadlineList({ deadlines }: { deadlines: Deadline[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {deadlines.map((deadline) => {
        const { tone, text } = describeTime(deadline.daysLeft);
        return (
          <li key={`${deadline.kind}-${deadline.recordId}`}>
            <Link
              to={deadline.path}
              className="flex items-center justify-between gap-4 p-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <span className="min-w-0">
                <span className="block font-medium">
                  {describeDeadline(deadline)} {formatDate(deadline.date)}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {deadline.name}: {deadline.detail}
                </span>
              </span>
              <StatusBadge tone={tone}>{text}</StatusBadge>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
