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
    <ul className="surface divide-y">
      {deadlines.map((deadline) => {
        const { tone, text } = describeTime(deadline.daysLeft);
        return (
          <li key={`${deadline.kind}-${deadline.recordId}`}>
            <Link
              to={deadline.path}
              className="focus-ring flex items-start justify-between gap-3 px-4 py-2.5 transition-colors duration-120 hover:bg-background focus-visible:-outline-offset-2"
            >
              <span className="min-w-0">
                <span className="block font-medium">{describeDeadline(deadline)}</span>
                <span className="type-meta block text-muted-foreground">{deadline.name}</span>
                <span className="type-meta block text-muted-foreground">{deadline.detail}</span>
              </span>
              <span className="grid shrink-0 justify-items-end gap-0.5">
                <StatusBadge tone={tone}>{text}</StatusBadge>
                <span className="type-meta text-muted-foreground">{formatDate(deadline.date)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
