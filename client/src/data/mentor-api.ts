import type { Mentor } from "./mentors";

export type ApiMentorProfile = {
  _id: string;
  userId?: {
    _id: string;
    fullName: string;
    username: string;
    profilePic?: { url: string };
  };
  yearsOfExperience: number;
  aboutMe?: string;
  expertise?: string[];
  languages?: string[];
  skills?: string[];
  charges?: number;
  isCharged?: string;
  isFreeSessionEnabled?: boolean;
  isAvailable?: boolean;
  rating?: number;
  ratingCount?: number;
  sessionCount?: number;
  timezone?: string;
  availability?: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
};

export function mapMentorProfile(profile: ApiMentorProfile): Mentor {
  const expertise = profile.expertise ?? [];

  return {
    id: profile._id,
    profileId: profile._id,
    name: profile.userId?.fullName ?? "Registered Mentor",
    specialty: expertise[0],
    experience: `${profile.yearsOfExperience} years`,
    rating: profile.rating ?? 0,
    ratingCount: profile.ratingCount ?? 0,
    sessions: profile.sessionCount ?? 0,
    image: profile.userId?.profilePic?.url,
    available:
      (profile.isAvailable ?? false) && Boolean(profile.availability?.length),
    charges: profile.charges,
    isFreeSessionEnabled: profile.isFreeSessionEnabled,
    aboutMe: profile.aboutMe,
    timezone: profile.timezone,
    availability: profile.availability ?? [],
    expertise,
    skills: profile.skills ?? [],
  };
}
