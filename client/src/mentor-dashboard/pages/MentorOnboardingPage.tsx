import { useState, type FormEvent } from "react";
import {
  getBrowserTimeZone,
  isValidTimeZone,
} from "../../utils/timezone";
import { apiUrl } from "../../config/api";
import { ProfileImageUpload } from "../../components/ProfileImageUpload";
import "./MentorOnboardingPage.css";

type MentorOnboardingPageProps = {
  onComplete: () => void;
};

type AvailabilitySlot = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const MentorOnboardingPage = ({
  onComplete,
}: MentorOnboardingPageProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [error, setError] = useState("");
  const [timezone, setTimezone] = useState(getBrowserTimeZone);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);

  const updateAvailabilitySlot = (
    index: number,
    field: keyof AvailabilitySlot,
    value: string,
  ) => {
    setAvailability((current) =>
      current.map((slot, slotIndex) =>
        slotIndex === index
          ? {
              ...slot,
              [field]: field === "dayOfWeek" ? Number(value) : value,
            }
          : slot,
      ),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!isValidTimeZone(timezone.trim())) {
      setError("Enter a valid IANA timezone, such as Asia/Kolkata.");
      return;
    }
    if (availability.some((slot) => slot.endTime <= slot.startTime)) {
      setError("Each availability end time must be later than its start time.");
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const splitList = (name: string) =>
      String(formData.get(name) ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    const aboutMe = String(formData.get("aboutMe") ?? "").trim();

    const profile = {
      yearsOfExperience: Number(formData.get("yearsOfExperience")),
      aboutMe,
      expertise: splitList("expertise"),
      languages: splitList("languages"),
      skills: splitList("skills"),
      availability,
      timezone: timezone.trim(),
      charges: Number(formData.get("charges")),
      isAvailable: true,
    };

    try {
      const response = await fetch(apiUrl("/api/mentors/me"), {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "Could not save your mentor profile.");
      }
      setProfileSaved(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save your mentor profile.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (profileSaved) {
    return (
      <main className="mentor-onboarding">
        <section className="mentor-onboarding-card">
          <div className="mentor-onboarding-intro">
            <span className="eyebrow">Profile created successfully</span>
            <h1>Add a profile <em>image.</em></h1>
            <p>
              This is optional. Add one now or continue with the generic
              profile placeholder and update it later.
            </p>
          </div>
          <ProfileImageUpload name="Mentor" />
          <div className="mentor-onboarding-footer">
            <p>Your profile image can be changed or removed later.</p>
            <button className="button" type="button" onClick={onComplete}>
              Continue to dashboard <span aria-hidden="true">â†’</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mentor-onboarding">
      <section className="mentor-onboarding-card">
        <div className="mentor-onboarding-intro">
          <span className="eyebrow">A few details before you begin</span>
          <h1>
            Build your mentor <em>profile.</em>
          </h1>
          <p>
            Add the details students use to understand your experience and
            find the right time to meet with you.
          </p>
          <div className="mentor-onboarding-progress" aria-label="Step 1 of 1">
            <span />
            <small>Mentor profile · required once</small>
          </div>
        </div>

        <form className="mentor-onboarding-form" onSubmit={handleSubmit}>
          <div className="mentor-onboarding-fields">
            <label>
              Years of experience
              <input
                name="yearsOfExperience"
                type="number"
                min={0}
                required
                defaultValue={0}
              />
            </label>

            <label>
              Session rate ($)
              <input name="charges" type="number" min={0} required />
            </label>

            <label>
              Expertise / domains <span>Comma-separated</span>
              <input
                name="expertise"
                type="text"
                placeholder="e.g. Web Development, System Design"
                required
              />
            </label>

            <label>
              Languages <span>Comma-separated</span>
              <input
                name="languages"
                type="text"
                placeholder="e.g. English, Hindi"
                required
              />
            </label>

            <label className="mentor-onboarding-full-width">
              Key skills <span>Comma-separated</span>
              <input
                name="skills"
                type="text"
                placeholder="e.g. React, Node.js, TypeScript"
                required
              />
            </label>

            <label className="mentor-onboarding-full-width">
              About me
              <textarea
                name="aboutMe"
                rows={4}
                maxLength={1000}
                placeholder="Share your mentoring background and what students can learn from you."
                required
              />
            </label>

            <label className="mentor-onboarding-full-width">
              Mentor timezone (IANA)
              <input
                name="timezone"
                type="text"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                placeholder="e.g. Asia/Kolkata"
                required
              />
              <small>Browser detected: {getBrowserTimeZone()}.</small>
            </label>

            <fieldset className="mentor-onboarding-availability">
              <legend>Weekly booking availability</legend>
              <p>
                Availability is entered in {timezone || getBrowserTimeZone()}.
              </p>
              {availability.map((slot, index) => (
                <div className="mentor-onboarding-availability-row" key={index}>
                  <label>
                    Day
                    <select
                      value={slot.dayOfWeek}
                      onChange={(event) =>
                        updateAvailabilitySlot(
                          index,
                          "dayOfWeek",
                          event.target.value,
                        )
                      }
                    >
                      {weekdays.map((day, dayIndex) => (
                        <option key={day} value={dayIndex}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    From
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(event) =>
                        updateAvailabilitySlot(
                          index,
                          "startTime",
                          event.target.value,
                        )
                      }
                      required
                    />
                  </label>
                  <label>
                    Until
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(event) =>
                        updateAvailabilitySlot(
                          index,
                          "endTime",
                          event.target.value,
                        )
                      }
                      required
                    />
                  </label>
                  <button
                    className="button outline small"
                    type="button"
                    onClick={() =>
                      setAvailability((current) =>
                        current.filter((_, slotIndex) => slotIndex !== index),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                className="button outline small"
                type="button"
                onClick={() =>
                  setAvailability((current) => [
                    ...current,
                    { dayOfWeek: 1, startTime: "09:00", endTime: "17:00" },
                  ])
                }
              >
                Add availability
              </button>
            </fieldset>
          </div>

          {error && (
            <p className="mentor-onboarding-error" role="alert">
              {error}
            </p>
          )}

          <div className="mentor-onboarding-footer">
            <p>Your profile can be updated later from the mentor dashboard.</p>
            <button className="button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving profile..." : "Save and continue"}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};
