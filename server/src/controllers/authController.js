import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Patient } from '../models/Patient.js';
import { Doctor } from '../models/Doctor.js';
import { config } from '../config/config.js';

const generateTokens = async (user) => {
  const accessToken = jwt.sign(
    {
      id: user._id,
      userId: user._id,
      username: user.username,
      role: user.role,
      sub: user.username,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  const refreshTokenString = uuidv4();
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 7);

  await RefreshToken.create({
    token: refreshTokenString,
    user: user._id,
    expiryDate,
  });

  return { accessToken, refreshToken: refreshTokenString };
};

export const register = async (req, res) => {
  try {
    const { username, password, email, role = 'PATIENT' } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({ message: 'Username, password, and email are required' });
    }

    const existingUser = await User.findOne({
      $or: [{ username }, { email: email.toLowerCase() }],
    });

    if (existingUser) {
      return res.status(400).json({
        message: existingUser.username === username ? 'Username already taken' : 'Email already registered',
      });
    }

    const user = await User.create({
      username,
      password,
      email,
      role: role.toUpperCase(),
    });

    // Create linked profile according to role
    if (user.role === 'PATIENT') {
      await Patient.create({
        user: user._id,
        name: username,
      });
    } else if (user.role === 'DOCTOR') {
      await Doctor.create({
        user: user._id,
        name: `Dr. ${username}`,
        specialization: 'General Medicine',
      });
    }

    const { accessToken, refreshToken } = await generateTokens(user);

    return res.status(200).json({
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      username: user.username,
      email: user.email,
      role: user.role,
      userId: user._id,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: error.message || 'Server error during registration' });
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const { accessToken, refreshToken } = await generateTokens(user);

    return res.status(200).json({
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      username: user.username,
      email: user.email,
      role: user.role,
      userId: user._id,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: error.message || 'Server error during login' });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: requestToken } = req.body;

    if (!requestToken) {
      return res.status(400).json({ message: 'Refresh token is required' });
    }

    const tokenDoc = await RefreshToken.findOne({ token: requestToken, revoked: false }).populate('user');

    if (!tokenDoc) {
      return res.status(403).json({ message: 'Invalid refresh token' });
    }

    if (new Date() >= tokenDoc.expiryDate) {
      await RefreshToken.deleteOne({ _id: tokenDoc._id });
      return res.status(403).json({ message: 'Refresh token has expired. Please log in again.' });
    }

    const user = tokenDoc.user;
    const newAccessToken = jwt.sign(
      {
        id: user._id,
        userId: user._id,
        username: user.username,
        role: user.role,
        sub: user.username,
      },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: requestToken,
      tokenType: 'Bearer',
      username: user.username,
      email: user.email,
      role: user.role,
      userId: user._id,
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({ message: error.message || 'Server error' });
  }
};

export const logout = async (req, res) => {
  try {
    if (req.user) {
      await RefreshToken.deleteMany({ user: req.user._id });
    }
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Logout failed' });
  }
};
