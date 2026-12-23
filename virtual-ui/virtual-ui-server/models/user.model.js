import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
      select: false
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
    aiCredits: {
      type: Number,
      default: 150
    },
    creditedPayments: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
      select: false
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
