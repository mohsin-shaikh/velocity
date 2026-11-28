import * as stylex from '@stylexjs/stylex';
import { useSuspenseQuery } from '@tanstack/react-query';
import { activityOptions } from '../lib/queries';
import { s } from './styles';

export function ActivityFeed({ limit = 12 }: { limit?: number }) {
  const { data } = useSuspenseQuery(activityOptions);
  return (
    <div>
      {data.slice(0, limit).map((item) => (
        <div key={item.id} {...stylex.props(s.activityRow)}>
          <span {...stylex.props(s.avatar)}>
            {item.person
              .split(' ')
              .map((part) => part[0])
              .join('')}
          </span>
          <div>
            <span {...stylex.props(s.activityName)}>{item.person}</span> {item.action}
            <br />
            <span {...stylex.props(s.activityName)}>{item.project}</span>
            <p {...stylex.props(s.small)}>{item.time} · Demo activity</p>
          </div>
        </div>
      ))}
    </div>
  );
}
