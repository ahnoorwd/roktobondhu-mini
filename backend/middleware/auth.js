const jwt = require('jsonwebtoken');

// checks the token before allowing protected actions
module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in first' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id; // the logged-in user's ID, used in later routes
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token, please log in again' });
  }
};