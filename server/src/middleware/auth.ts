import { Request, Response, NextFunction } from 'express';
import { isPostgresEnabled, readDb, refreshDbFromPostgres, toSafeUser } from '../config/store';
import { SafeUser } from '../types/index';
import { extractBearerToken, verifySessionToken } from '../utils/security';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication required. Please sign in.' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ success: false, error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (user) {
    req.user = toSafeUser(user);
    next();
    return;
  }

  if (!isPostgresEnabled()) {
    res.status(401).json({ success: false, error: 'Account not found. Please sign in again.' });
    return;
  }

  refreshDbFromPostgres()
    .then((fresh) => {
      const found = fresh.users.find((u) => u.id === payload.sub);
      if (!found) {
        res.status(401).json({ success: false, error: 'Account not found. Please sign in again.' });
        return;
      }
      req.user = toSafeUser(found);
      next();
    })
    .catch(next);
}
