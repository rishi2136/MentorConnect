import { isValidObjectId, type Types } from "mongoose";
import { MentorProfileModel } from "../models/mentor.model.js";
import { AudioMeetSessionModel } from "../models/audio-meet-session.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "./api-error.service.js";
import { DEFAULT_TIME_ZONE } from "../utils/timezone.js";
import {
  createEmbedding,
  embeddingModel,
  isEmbeddingConfigured,
} from "./embedding.service.js";

const publicMentorFields =
  "userId yearsOfExperience aboutMe expertise languages skills availability timezone charges isCharged sessionCount isAvailable isFreeSessionEnabled rating ratingCount";

function validateProfileTimezone(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    throw new ApiError("timezone must be a valid IANA timezone", 400);
  }
  const timezone = value.trim();
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new ApiError("timezone must be a valid IANA timezone", 400);
    }
    throw error;
  }
  return timezone;
}

export async function getMentorProfile(userId: string) {
  const profile = await MentorProfileModel.findOne({ userId });
  if (!profile) throw new ApiError("Mentor profile was not found", 404);
  return profile;
}

export async function createMentorProfile(
  userId: string,
  profileData: Record<string, unknown>
) {
  if (await MentorProfileModel.exists({ userId })) {
    throw new ApiError("A mentor profile already exists", 409);
  }

  const timezone =
    profileData.timezone === undefined
      ? DEFAULT_TIME_ZONE
      : validateProfileTimezone(profileData.timezone);
  const profile = await MentorProfileModel.create({
    userId,
    ...profileData,
    timezone,
  });
  await refreshMentorSearchData(profile);
  return profile;
}

function buildMentorSearchText(
  profile: {
    aboutMe?: string | null;
    expertise?: string[];
    skills?: string[];
    languages?: string[];
    yearsOfExperience?: number;
  },
  fullName?: string,
) {
  return [
    fullName,
    profile.aboutMe,
    profile.expertise?.join(", "),
    profile.skills?.join(", "),
    profile.languages?.join(", "),
    profile.yearsOfExperience === undefined
      ? undefined
      : `${profile.yearsOfExperience} years of experience`,
  ]
    .filter((value): value is string => Boolean(value?.trim()))
    .join("\n");
}

export async function refreshMentorSearchData(
  profile: Awaited<ReturnType<typeof getMentorProfile>>,
) {
  const user = await UserModel.findById(profile.userId).select("fullName").lean();
  const searchText = buildMentorSearchText(profile, user?.fullName);
  profile.searchText = searchText;

  const embedding = await createEmbedding(searchText);
  profile.searchEmbedding = embedding ?? null;
  profile.embeddingModel = embedding ? embeddingModel : null;
  await profile.save();
}

function defaultMentorProfile(
  userId: string | Types.ObjectId
) {
  return {
    userId,
    yearsOfExperience: 0,
    timezone: DEFAULT_TIME_ZONE,
    isFreeSessionEnabled: false,
    isAvailable: false,
  };
}

export async function createDefaultMentorProfile(
  userId: string
) {
  return MentorProfileModel.create(defaultMentorProfile(userId));
}

export async function backfillMissingMentorProfiles() {
  const mentorUsers = await UserModel.find({ access: "mentor" })
    .select("_id")
    .lean();
  if (mentorUsers.length === 0) return 0;

  const existingUserIds = new Set(
    (
      await MentorProfileModel.distinct("userId", {
        userId: { $in: mentorUsers.map((user) => user._id) },
      })
    ).map(String)
  );
  const missingProfiles = mentorUsers
    .filter((user) => !existingUserIds.has(String(user._id)))
    .map((user) => defaultMentorProfile(user._id));

  if (missingProfiles.length > 0) {
    await MentorProfileModel.insertMany(missingProfiles);
  }
  return missingProfiles.length;
}

export async function updateMentorProfile(
  userId: string,
  profileData: Record<string, unknown>
) {
  if (Object.keys(profileData).length === 0) {
    throw new ApiError("At least one profile field is required", 400);
  }

  const profile = await getMentorProfile(userId);
  const updateData = { ...profileData };
  if (updateData.timezone !== undefined) {
    updateData.timezone = validateProfileTimezone(updateData.timezone);
  }
  profile.set(updateData);
  await profile.save();
  await refreshMentorSearchData(profile);
  return profile;
}

export async function deleteMentorProfile(userId: string) {
  const profile = await getMentorProfile(userId);
  if (await AudioMeetSessionModel.exists({ mentorId: profile._id })) {
    throw new ApiError("Mentor profile cannot be deleted while sessions reference it", 409);
  }
  await profile.deleteOne();
}

export async function setFreeSessionEnabled(userId: string, enabled: boolean) {
  const profile = await getMentorProfile(userId);
  profile.isFreeSessionEnabled = enabled;
  await profile.save();
  return profile;
}

export type MentorSearchFilters = {
  query?: string | undefined;
  availableOnly: boolean;
  languages: string[];
  domains: string[];
  minExperience?: number | undefined;
  maxExperience?: number | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  minRating?: number | undefined;
  dayOfWeek?: number | undefined;
  availableFrom?: string | undefined;
  availableTo?: string | undefined;
  sort: "recommended" | "sessions" | "name";
  page: number;
  limit: number;
};

function buildMentorFilterClauses(
  filters: MentorSearchFilters,
  useVectorFilter: boolean,
) {
  const clauses: Record<string, unknown>[] = filters.availableOnly
    ? [{ isAvailable: true }]
    : [];

  if (filters.minExperience !== undefined || filters.maxExperience !== undefined) {
    const range: Record<string, number> = {};
    if (filters.minExperience !== undefined) range.$gte = filters.minExperience;
    if (filters.maxExperience !== undefined) range.$lte = filters.maxExperience;
    clauses.push({ yearsOfExperience: range });
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const range: Record<string, number> = {};
    if (filters.minPrice !== undefined) range.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) range.$lte = filters.maxPrice;
    clauses.push({ charges: range });
  }

  if (filters.minRating !== undefined) {
    clauses.push({ rating: { $gte: filters.minRating } });
  }

  if (filters.languages.length > 0) {
    clauses.push({
      languages: {
        $in: useVectorFilter
          ? filters.languages
          : filters.languages.map(
              (value) => new RegExp(`^${escapeRegExp(value)}$`, "i"),
            ),
      },
    });
  }

  if (filters.domains.length > 0) {
    clauses.push({
      expertise: {
        $in: useVectorFilter
          ? filters.domains
          : filters.domains.map((value) => new RegExp(escapeRegExp(value), "i")),
      },
    });
  }

  if (
    filters.dayOfWeek !== undefined ||
    filters.availableFrom !== undefined ||
    filters.availableTo !== undefined
  ) {
    const availability: Record<string, unknown> = {};
    if (filters.dayOfWeek !== undefined) availability.dayOfWeek = filters.dayOfWeek;
    if (filters.availableFrom) availability.startTime = { $lte: filters.availableFrom };
    if (filters.availableTo) availability.endTime = { $gte: filters.availableTo };
    clauses.push({ availability: { $elemMatch: availability } });
  }

  return clauses;
}

function asMongoFilter(clauses: Record<string, unknown>[]) {
  if (clauses.length === 0) return {};
  return clauses.length === 1 ? clauses[0] : { $and: clauses };
}

async function buildKeywordFilter(filters: MentorSearchFilters) {
  const clauses = buildMentorFilterClauses(filters, false);
  if (filters.query) {
    const queryPattern = new RegExp(escapeRegExp(filters.query), "i");
    const matchingUsers = await UserModel.find({ fullName: queryPattern })
      .select("_id")
      .lean();
    clauses.push({
      $or: [
        { userId: { $in: matchingUsers.map((user) => user._id) } },
        { aboutMe: queryPattern },
        { expertise: queryPattern },
        { skills: queryPattern },
        { languages: queryPattern },
      ],
    });
  }
  return asMongoFilter(clauses);
}

async function searchMentorsWithKeywordFilter(filters: MentorSearchFilters) {
  const filter = await buildKeywordFilter(filters);
  const skip = (filters.page - 1) * filters.limit;
  const sort =
    filters.sort === "sessions"
      ? { sessionCount: -1 as const }
      : { rating: -1 as const, ratingCount: -1 as const, yearsOfExperience: -1 as const };
  let profiles = await MentorProfileModel.find(filter)
    .select(publicMentorFields)
    .populate("userId", "fullName username profilePic")
    .sort(sort)
    .skip(skip)
    .limit(filters.limit)
    .lean();

  if (filters.sort === "name") {
    profiles = [...profiles].sort((left, right) =>
      String((left.userId as { fullName?: string } | null)?.fullName ?? "")
        .localeCompare(
          String((right.userId as { fullName?: string } | null)?.fullName ?? ""),
        ),
    );
  }

  const total = await MentorProfileModel.countDocuments(filter);

  return {
    profiles,
    page: filters.page,
    limit: filters.limit,
    total,
  };
}

async function searchMentorsWithVector(
  filters: MentorSearchFilters,
  queryVector: number[],
) {
  const hardFilter = asMongoFilter(buildMentorFilterClauses(filters, true));
  const skip = (filters.page - 1) * filters.limit;
  const candidateLimit = Math.max(filters.page * filters.limit, filters.limit);
  const vectorResults = (await MentorProfileModel.aggregate([
    {
      $vectorSearch: {
        index: process.env.VECTOR_SEARCH_INDEX ?? "mentor_vector_index",
        path: "searchEmbedding",
        queryVector,
        numCandidates: Math.max(candidateLimit * 20, 100),
        limit: candidateLimit,
        filter: hardFilter,
      },
    },
    {
      $project: {
        _id: 1,
        score: { $meta: "vectorSearchScore" },
      },
    },
  ])) as Array<{ _id: Types.ObjectId; score: number }>;

  if (vectorResults.length === 0) {
    return searchMentorsWithKeywordFilter(filters);
  }

  const exactFilter = await buildKeywordFilter(filters);
  const exactMatches = await MentorProfileModel.find(exactFilter).select("_id").lean();
  const exactIds = new Set(exactMatches.map((profile) => String(profile._id)));
  const relevanceResults = [...vectorResults].sort(
    (left, right) =>
      right.score + (exactIds.has(String(right._id)) ? 0.15 : 0) -
      (left.score + (exactIds.has(String(left._id)) ? 0.15 : 0)),
  );
  const candidateProfiles = await MentorProfileModel.find({
    _id: { $in: relevanceResults.map((result) => result._id) },
  })
    .select(publicMentorFields)
    .populate("userId", "fullName username profilePic")
    .lean();
  const profileById = new Map(candidateProfiles.map((profile) => [String(profile._id), profile]));
  const orderedResults =
    filters.sort === "name"
      ? [...relevanceResults].sort((left, right) =>
          String((profileById.get(String(left._id))?.userId as { fullName?: string } | null)?.fullName ?? "")
            .localeCompare(
              String((profileById.get(String(right._id))?.userId as { fullName?: string } | null)?.fullName ?? ""),
            ),
        )
      : filters.sort === "sessions"
        ? [...relevanceResults].sort(
            (left, right) =>
              (profileById.get(String(right._id))?.sessionCount ?? 0) -
              (profileById.get(String(left._id))?.sessionCount ?? 0),
          )
        : relevanceResults;
  const pageResults = orderedResults.slice(skip, skip + filters.limit);

  return {
    profiles: pageResults
      .map((result) => profileById.get(String(result._id)))
      .filter((profile): profile is (typeof candidateProfiles)[number] => Boolean(profile)),
    page: filters.page,
    limit: filters.limit,
    total: await MentorProfileModel.countDocuments(hardFilter),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function searchMentors(filters: MentorSearchFilters) {
  if (
    filters.query?.trim() &&
    process.env.VECTOR_SEARCH_ENABLED === "true" &&
    isEmbeddingConfigured()
  ) {
    try {
      const queryVector = await createEmbedding(filters.query.trim());
      if (queryVector) return await searchMentorsWithVector(filters, queryVector);
    } catch (error) {
      console.warn(
        "Vector mentor search failed; using keyword search instead:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  return searchMentorsWithKeywordFilter(filters);
}

export async function getPublicMentorProfile(profileId: string) {
  if (!isValidObjectId(profileId)) {
    throw new ApiError("Mentor profile ID is invalid", 400);
  }

  const profile = await MentorProfileModel.findById(profileId)
    .select(publicMentorFields)
    .populate("userId", "fullName username profilePic")
    .lean();
  if (!profile) throw new ApiError("Mentor profile was not found", 404);
  return profile;
}
