import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { requireUser } from './middleware/auth';
import { handleErrors, notFound } from './middleware/errors';
import { requireSameOrigin } from './middleware/origin';
import { authRouter } from './routes/auth';
import { documentsRouter } from './routes/documents';
import { leasesRouter } from './routes/leases';
import { ledgerEntriesRouter } from './routes/ledger-entries';
import { ownersRouter } from './routes/owners';
import { propertiesRouter } from './routes/properties';
import { rentRouter } from './routes/rent';
import { tenantsRouter } from './routes/tenants';
import { usersRouter } from './routes/users';

export const app = express();

// Heroku's router is the one proxy directly in front of the API.
app.set('trust proxy', 1);
app.use(helmet());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(requireSameOrigin, express.json(), cookieParser());
app.use('/api/auth', authRouter);

// Everything below needs a signed-in user.
app.use('/api', requireUser);
app.use('/api/users', usersRouter);
app.use('/api/owners', ownersRouter);
app.use('/api/properties', propertiesRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/tenants', tenantsRouter);
app.use('/api/leases', leasesRouter);
app.use('/api/ledger-entries', ledgerEntriesRouter);
app.use('/api/rent', rentRouter);

app.use(notFound);
app.use(handleErrors);
