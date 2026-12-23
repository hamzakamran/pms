import { Fragment } from 'react';
import { formatPhone } from './format';

/** An email address or phone number that opens the matching app. */
export const contactLink = (scheme: 'mailto' | 'tel', value: string | undefined) =>
  value && (
    <a href={`${scheme}:${value}`} className="text-link wrap-anywhere">
      {/* A long email breaks before the @, not in the middle of a word. */}
      {(scheme === 'tel' ? formatPhone(value) : value).split('@').map((part, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <>
              <wbr />@
            </>
          )}
          {part}
        </Fragment>
      ))}
    </a>
  );
