const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type:    { type: String, enum: ['request', 'story'], default: 'request' },
    content: { type: String, required: true, trim: true, maxlength: 1000 },

    // extra info for blood requests (optional for stories)
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''], default: '' },
    location:   { type: String, default: '' },
    urgent:     { type: Boolean, default: false },

    // like system: list of user IDs who liked
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);