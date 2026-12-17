const express = require('express');
const { isValidObjectId } = require('mongoose');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const auth = require('../middleware/auth');

const router = express.Router();

// const AUTHOR_FIELDS = 'name bloodGroup district';
const AUTHOR_FIELDS = 'name bloodGroup district avatar';

// ===== GET /api/posts  (feed) =====
router.get('/', async (req, res) => {
  try {
    const { bloodGroup, type, author } = req.query;
    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (type) filter.type = type;
    if (author && isValidObjectId(author)) filter.author = author;

    const posts = await Post.find(filter)
      .populate('author', AUTHOR_FIELDS)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // add a comment count to each post
    const withCounts = await Promise.all(
      posts.map(async (post) => ({
        ...post,
        commentCount: await Comment.countDocuments({ post: post._id }),
      }))
    );

    res.json(withCounts);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== POST /api/posts  (create) =====
router.post('/', auth, async (req, res) => {
  try {
    const { type, content, bloodGroup, location, urgent } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const post = await Post.create({
      author: req.userId, type, content, bloodGroup, location, urgent,
    });
    await post.populate('author', AUTHOR_FIELDS);

    res.status(201).json(post);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== DELETE /api/posts/:id  (only the owner) =====
router.delete('/:id', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'You can only delete your own posts' });
    }

    await Comment.deleteMany({ post: post._id }); // remove its comments too
    await post.deleteOne();

    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== PUT /api/posts/:id/like  (like / unlike) =====
router.put('/:id/like', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const alreadyLiked = post.likes.some((id) => id.toString() === req.userId);
    if (alreadyLiked) post.likes.pull(req.userId);
    else post.likes.push(req.userId);

    await post.save();
    res.json({ liked: !alreadyLiked, likesCount: post.likes.length });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== GET /api/posts/:id/comments =====
router.get('/:id/comments', async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    const comments = await Comment.find({ post: req.params.id })
      .populate('author', 'name bloodGroup avatar')
      .sort({ createdAt: 1 }); // oldest first, like a conversation

    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== POST /api/posts/:id/comments =====
router.post('/:id/comments', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = await Comment.create({
      post: post._id, author: req.userId, text,
    });
    await comment.populate('author', 'name bloodGroup avatar');

    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ===== DELETE /api/posts/:id/comments/:commentId  (only the owner) =====
router.delete('/:id/comments/:commentId', auth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.commentId)) {
      return res.status(400).json({ message: 'Invalid comment ID' });
    }
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'You can only delete your own comments' });
    }

    await comment.deleteOne();
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;