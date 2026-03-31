export function uploadFile(req, res) {
  if (!req.file) {
    return res.json({ uploaded: false, message: "No file received" });
  }

  return res.json({
    uploaded: true,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    storageKey: req.file.path,
  });
}
