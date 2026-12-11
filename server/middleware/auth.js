import jwt from 'jsonwebtoken';

const ALLOWED_ROLES = new Set(['cook', 'receptionist', 'admin']);

export function verifyStaffToken(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !ALLOWED_ROLES.has(decoded.role)) {
      return null;
    }
    return {
      id: decoded.id,
      username: decoded.username,
      fullName: decoded.fullName,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function authenticateStaff(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ error: 'Unauthorized: Bearer token is required.' });
  }

  const token = authHeader.slice(7).trim();
  const staff = verifyStaffToken(token);
  if (!staff) {
    return res
      .status(401)
      .json({ error: 'Unauthorized: Invalid or expired staff token.' });
  }

  req.staff = staff;
  return next();
}
