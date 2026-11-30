import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { config } from '../config/config.js';

export const protect = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route, missing token',
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Find user by ID or username
    const user = await User.findById(decoded.id || decoded.userId).select('-password');
    if (!user) {
      // Fallback search by username if ID not in token
      const userByUsername = await User.findOne({ username: decoded.sub || decoded.username }).select('-password');
      if (!userByUsername) {
        return res.status(401).json({
          success: false,
          message: 'User belonging to token no longer exists',
        });
      }
      req.user = userByUsername;
      return next();
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('JWT Auth Error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user?.role}' is not authorized to access this resource`,
      });
    }
    next();
  };
};
