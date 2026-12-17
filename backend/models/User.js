const mongoose = require('mongoose');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const userSchema = new mongoose.Schema(
  {
    name:       { type: String, required: true, trim: true },
    email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:   { type: String, required: true, minlength: 6 },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    district:   { type: String, required: true, trim: true },
    phone:      { type: String, default: '' },
    bio:        { type: String, default: '', maxlength: 200 },
    lastDonation: { type: Date, default: null },
    available:  { type: Boolean, default: true },


        available:  { type: Boolean, default: true },
    avatar:     { type: String, default: '' }, // profile photo (small image as text)


    // follow system: lists of user IDs
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// never send the password back in any response
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);