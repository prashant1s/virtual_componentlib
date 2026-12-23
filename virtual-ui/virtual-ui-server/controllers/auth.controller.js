import { genToken } from "../configs/token.js";
import { env } from "../configs/env.js";
import User from "../models/user.model.js";
import { verifyFirebaseIdToken } from "../utils/firebase.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: env.nodeEnv === "production" ? "none" : "lax",
  path: "/",
});

export const googleSignup = async (req, res) => {
  let identity;

  try {
    identity = await verifyFirebaseIdToken(req.body?.idToken);
  } catch (error) {
    return res.status(401).json({ message: error.message });
  }

  try {
    const email = identity.email?.trim().toLowerCase();
    if (!email) {
      return res.status(401).json({ message: "Google did not provide a verified email." });
    }

    let user = await User.findOne({
      $or: [{ firebaseUid: identity.sub }, { email }],
    }).select("+firebaseUid");

    if (!user) {
      user = await User.create({
        name: identity.name?.trim() || email.split("@")[0],
        email,
        firebaseUid: identity.sub,
      });
    } else {
      user.firebaseUid = identity.sub;
      user.name = identity.name?.trim() || user.name;
      await user.save();
    }

    const token = await genToken(user._id);
    res.cookie("token", token, {
      ...cookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const safeUser = await User.findById(user._id);
    return res.status(200).json(safeUser);
  } catch (error) {
    console.error("Google sign-in error:", error);
    return res.status(500).json({ message: "Google sign-in could not be completed." });
  }
};

export const logOut = (req, res) => {
  res.clearCookie("token", cookieOptions());
  return res.status(200).json({ message: "Logged out successfully." });
};
