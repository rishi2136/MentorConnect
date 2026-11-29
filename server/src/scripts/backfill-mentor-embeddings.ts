import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { MentorProfileModel } from "../models/mentor.model.js";
import { refreshMentorSearchData } from "../services/mentor-profile.service.js";

await connectDB();

try {
  const profiles = await MentorProfileModel.find();
  for (const profile of profiles) {
    await refreshMentorSearchData(profile);
    console.info(`Updated mentor search data for ${String(profile._id)}`);
  }
  console.info(`Backfilled ${profiles.length} mentor profile(s)`);
} finally {
  await mongoose.disconnect();
}
