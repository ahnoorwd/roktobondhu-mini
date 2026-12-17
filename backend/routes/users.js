const express = require('express');
const { isValidObjectId } = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const auth = require('../middleware/auth');

const router = express.Router();

// make user text safe to use inside a search pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ===== GET /api/users  (find donors) =====
router.get('/', async (req, res) => {
  try {
    const { bloodGroup, district, available } = req.query;
    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (district) filter.district = new RegExp(escapeRegex(district), 'i');
    if (available === 'true') filter.available = true;

    const users = await User.find(filter)
      .select('-followers -following')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== PUT /api/users/me  (edit my profile) =====
router.put('/me', auth, async (req, res) => {
  try {
    const allowed = ['name', 'bloodGroup', 'district', 'phone', 'bio', 'lastDonation', 'available'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.userId, updates, {
      new: true,
      runValidators: true,
    });
    res.json(user);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== PUT /api/users/me/avatar  (upload / change profile photo) =====
router.put('/me/avatar', auth, async (req, res) => {
  try {
    const { avatar } = req.body;
    const isImage = /^data:image\/(png|jpe?g|webp);base64,/.test(avatar || '');

    if (avatar !== '' && !isImage) {
      return res.status(400).json({ message: 'Please upload a JPG, PNG or WEBP image' });
    }
    if (avatar.length > 400 * 1024) {
      return res.status(400).json({ message: 'Image is too large' });
    }

    const user = await User.findByIdAndUpdate(req.userId, { avatar }, { new: true });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});


// ===== GET /api/users/:id  (view a profile) =====
router.get('/:id', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const postsCount = await Post.countDocuments({ author: user._id });

    res.json({
      ...user.toJSON(),
      followersCount: user.followers.length,
      followingCount: user.following.length,
      postsCount,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== PUT /api/users/:id/follow  (follow / unfollow) =====
router.put('/:id/follow', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (!isValidObjectId(targetId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    if (targetId === req.userId) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }

    const target = await User.findById(targetId);
    const me = await User.findById(req.userId);
    if (!target || !me) return res.status(404).json({ message: 'User not found' });

    const alreadyFollowing = target.followers.some((id) => id.toString() === req.userId);

    if (alreadyFollowing) {
      target.followers.pull(me._id);
      me.following.pull(target._id);
    } else {
      target.followers.push(me._id);
      me.following.push(target._id);
    }

    await target.save();
    await me.save();

    res.json({
      following: !alreadyFollowing,
      followersCount: target.followers.length,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;