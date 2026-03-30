const authMiddleware = (req, res, next) => {
  try {
    // Dummy user for now
    req.user = { id: "69ca62c46636950be35c7949" };

    next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
  }
};

export default authMiddleware;