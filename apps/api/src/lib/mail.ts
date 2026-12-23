import { createTransport } from 'nodemailer';
import { env } from '../env';

export type Email = { to: string[]; subject: string; text: string };
export type Mailer = {
  /** Throws when the account can't sign in. */
  check: () => Promise<unknown>;
  send: (email: Email) => Promise<unknown>;
};

export function connectGmail(): Mailer {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    throw new Error("Email isn't set up. Add GMAIL_USER and GMAIL_APP_PASSWORD to the API.");
  }
  const transport = createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
  });
  return {
    check: () => transport.verify(),
    send: (email) =>
      transport.sendMail({ from: { name: 'Property manager', address: GMAIL_USER }, ...email }),
  };
}
