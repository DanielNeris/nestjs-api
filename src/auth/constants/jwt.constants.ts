export const JWT_SECRET = {
  secret: process.env.JWT_SECRET,
  expiresIn: '1h',
} as const;
