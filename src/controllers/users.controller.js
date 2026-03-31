export function getCurrentUser(req, res) {
  res.json(req.ctx.sanitizeUser(req.authUser));
}
