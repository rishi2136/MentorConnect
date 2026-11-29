import { useEffect, useMemo, useState } from "react";
import type { AuthMode } from "../App";
import { MentorCard } from "../components/MentorCard";
import type { Mentor } from "../data/mentors";
import {
  mapMentorProfile,
  type ApiMentorProfile,
} from "../data/mentor-api";
import { useMentorSessionStats } from "../contexts/useMentorSessionStats";
import "./MentorsPage.css";
import { apiUrl } from "../config/api";

type MentorsPageProps = {
  onAuthOpen: (mode: AuthMode) => void;
  onMentorSelect: (mentor: Mentor) => void;
};

export const MentorsPage = ({
  onAuthOpen,
  onMentorSelect,
}: MentorsPageProps) => {
  const { mentorSessionCounts, setMentorSessionCounts } =
    useMentorSessionStats();
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All specialties");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState("recommended");
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [minExperience, setMinExperience] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("");
  const [draftMinExperience, setDraftMinExperience] = useState("");
  const [draftMaxPrice, setDraftMaxPrice] = useState("");
  const [draftMinRating, setDraftMinRating] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("");
  const [availableFrom, setAvailableFrom] = useState("");
  const [availableTo, setAvailableTo] = useState("");
  const [draftAvailableFrom, setDraftAvailableFrom] = useState("");
  const [draftAvailableTo, setDraftAvailableTo] = useState("");
  const [apiMentors, setApiMentors] = useState<Mentor[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(timeout);
  }, [query]);

  /**
   * Fetch mentors from the backend API: GET /api/mentors/search
   * Uses search query (q) and domain filter if specified.
   */
  useEffect(() => {
    let isActive = true;
    const fetchApiMentors = async () => {
      setIsLoading(true);
      setSearchError("");
      try {
        const params = new URLSearchParams();
        if (debouncedQuery) params.append("q", debouncedQuery);
        params.append("availableOnly", String(availableOnly));
        if (specialty !== "All specialties") params.append("domain", specialty);
        if (minExperience) params.append("minExperience", minExperience);
        if (maxPrice) params.append("maxPrice", maxPrice);
        if (minRating) params.append("minRating", minRating);
        if (dayOfWeek) params.append("dayOfWeek", dayOfWeek);
        if (availableFrom) params.append("availableFrom", availableFrom);
        if (availableTo) params.append("availableTo", availableTo);
        params.append("sort", sortBy);

        const response = await fetch(apiUrl(`/api/mentors/search?${params.toString()}`));
        if (!response.ok) throw new Error("Search request failed");

        const data = (await response.json()) as {
          profiles: ApiMentorProfile[];
          total: number;
        };

        if (isActive) {
          const mapped: Mentor[] = (data.profiles || []).map(mapMentorProfile);

          setMentorSessionCounts(
            Object.fromEntries(
              mapped.flatMap((mentor) =>
                mentor.profileId
                  ? [[mentor.profileId, mentor.sessions] as const]
                  : []
              )
            )
          );
          setApiMentors(mapped);
        }
      } catch (error) {
        if (isActive) {
          setApiMentors([]);
          setSearchError(
            error instanceof Error ? error.message : "Could not load mentors."
          );
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    void fetchApiMentors();

    return () => {
      isActive = false;
    };
  }, [
    debouncedQuery,
    specialty,
    minExperience,
    maxPrice,
    minRating,
    dayOfWeek,
    availableFrom,
    availableTo,
    availableOnly,
    sortBy,
    retryCount,
    setMentorSessionCounts,
  ]);

  // Compute specialties from real database mentors only
  const availableSpecialties = useMemo(() => {
    const list = new Set<string>();
    apiMentors.forEach((m) => {
      if (m.specialty) list.add(m.specialty);
    });
    return ["All specialties", ...list];
  }, [apiMentors]);

  const displayedMentors = useMemo(
    () =>
      apiMentors.map((mentor) => ({
        ...mentor,
        sessions: mentor.profileId
          ? mentorSessionCounts[mentor.profileId] ?? mentor.sessions
          : mentor.sessions,
      })),
    [apiMentors, mentorSessionCounts],
  );

  const hasActiveFilters = Boolean(
    query ||
      specialty !== "All specialties" ||
      availableOnly ||
      sortBy !== "recommended" ||
      minExperience ||
      maxPrice ||
      minRating ||
      dayOfWeek ||
      availableFrom ||
      availableTo,
  );

  const clearAllFilters = () => {
    setQuery("");
    setSpecialty("All specialties");
    setAvailableOnly(false);
    setSortBy("recommended");
    setMinExperience("");
    setMaxPrice("");
    setMinRating("");
    setDraftMinExperience("");
    setDraftMaxPrice("");
    setDraftMinRating("");
    setDayOfWeek("");
    setAvailableFrom("");
    setAvailableTo("");
    setDraftAvailableFrom("");
    setDraftAvailableTo("");
    setIsFilterPanelOpen(false);
  };

  const timingRangeReady =
    (!draftAvailableFrom && !draftAvailableTo) ||
    (Boolean(draftAvailableFrom) &&
      Boolean(draftAvailableTo) &&
      draftAvailableFrom < draftAvailableTo);

  return (
    <section className="directory-section">
      <div className="directory-heading">
        <div>
          <span className="eyebrow">The right perspective</span>
          <h1>
            Meet your <em>mentor.</em>
          </h1>
          <p>People who have solved the problems you are facing now.</p>
        </div>
        <button
          className="button small"
          type="button"
          onClick={() => onAuthOpen("signup")}
        >
          Join the community <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="filter-bar">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, role, or skill"
            aria-label="Search mentors"
          />
        </label>
        <select
          value={specialty}
          onChange={(event) => setSpecialty(event.target.value)}
          aria-label="Filter by specialty"
        >
          {availableSpecialties.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
          aria-label="Sort mentors"
        >
          <option value="recommended">Sort: Recommended</option>
          <option value="sessions">Sort: Most sessions</option>
          <option value="name">Sort: Name A–Z</option>
        </select>
        <label className="availability-filter">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(event) => setAvailableOnly(event.target.checked)}
          />{" "}
          Available now
        </label>
        <select
          className="mentor-inline-filter"
          value={dayOfWeek}
          onChange={(event) => setDayOfWeek(event.target.value)}
          aria-label="Available day"
        >
          <option value="">Any day</option>
          <option value="0">Sunday</option>
          <option value="1">Monday</option>
          <option value="2">Tuesday</option>
          <option value="3">Wednesday</option>
          <option value="4">Thursday</option>
          <option value="5">Friday</option>
          <option value="6">Saturday</option>
        </select>
        <label className="mentor-inline-filter">
          From
          <input
            type="time"
            aria-label="Available from"
            value={draftAvailableFrom}
            onChange={(event) => setDraftAvailableFrom(event.target.value)}
          />
        </label>
        <label className="mentor-inline-filter">
          Until
          <input
            type="time"
            aria-label="Available until"
            value={draftAvailableTo}
            onChange={(event) => setDraftAvailableTo(event.target.value)}
          />
        </label>
        <button
          className="mentor-time-apply"
          type="button"
          onClick={() => {
            setAvailableFrom(draftAvailableFrom);
            setAvailableTo(draftAvailableTo);
          }}
          disabled={!timingRangeReady}
        >
          Apply time
        </button>
        <button
          className="mentor-filter-toggle"
          type="button"
          aria-expanded={isFilterPanelOpen}
          aria-controls="mentor-filter-panel"
          onClick={() => {
            setDraftMinExperience(minExperience);
            setDraftMaxPrice(maxPrice);
            setDraftMinRating(minRating);
            setDraftAvailableFrom(availableFrom);
            setDraftAvailableTo(availableTo);
            setIsFilterPanelOpen((isOpen) => !isOpen);
          }}
        >
          Filters <span aria-hidden="true">⌄</span>
        </button>
      </div>
      {hasActiveFilters && (
        <button
          className="mentor-filter-clear mentor-filter-clear-header"
          type="button"
          onClick={clearAllFilters}
        >
          Clear filters
        </button>
      )}
      {isFilterPanelOpen && (
        <div className="mentor-filter-panel" id="mentor-filter-panel">
          <div className="mentor-range-group">
            <div className="mentor-range-heading">
              <span>Experience</span>
              <output>{draftMinExperience || "0"}+ years</output>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              value={draftMinExperience || "0"}
              aria-label="Minimum years of experience"
              onChange={(event) => setDraftMinExperience(event.target.value === "0" ? "" : event.target.value)}
            />
          </div>
          <div className="mentor-range-group">
            <div className="mentor-range-heading">
              <span>Session price</span>
              <output>{draftMaxPrice ? `Up to $${draftMaxPrice}` : "Any price"}</output>
            </div>
            <input
              type="range"
              min="0"
              max="500"
              step="5"
              value={draftMaxPrice || "500"}
              aria-label="Maximum session price"
              onChange={(event) => setDraftMaxPrice(event.target.value === "500" ? "" : event.target.value)}
            />
          </div>
          <label className="mentor-rating-filter">
            <span>Minimum rating</span>
            <output>{draftMinRating ? `${draftMinRating}+` : "Any rating"}</output>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={draftMinRating || "0"}
              aria-label="Minimum rating"
              onChange={(event) => setDraftMinRating(event.target.value === "0" ? "" : event.target.value)}
            />
          </label>
          <div className="mentor-filter-panel-actions">
            <button
              className="mentor-filter-clear"
              type="button"
              onClick={() => {
                setQuery("");
                setSpecialty("All specialties");
                setAvailableOnly(false);
                setSortBy("recommended");
                setMinExperience("");
                setMaxPrice("");
                setMinRating("");
                setDraftMinExperience("");
                setDraftMaxPrice("");
                setDraftMinRating("");
                setDayOfWeek("");
                setAvailableFrom("");
                setAvailableTo("");
                setDraftAvailableFrom("");
                setDraftAvailableTo("");
                setIsFilterPanelOpen(false);
              }}
            >
              Clear filters
            </button>
            <button
              className="mentor-filter-apply"
              type="button"
              onClick={() => {
                setMinExperience(draftMinExperience);
                setMaxPrice(draftMaxPrice);
                setMinRating(draftMinRating);
                setIsFilterPanelOpen(false);
              }}
            >
              Apply filters
            </button>
          </div>
        </div>
      )}
      <div className="results-meta">
        <span>
          <strong>{displayedMentors.length}</strong> mentors found
          {isLoading && " (searching...)"}
        </span>
        <span className="mentor-sort-label">
          Sorted by <strong>{sortBy === "sessions" ? "Most sessions" : sortBy === "name" ? "Name A–Z" : "Recommended"}</strong>
        </span>
        <span className="mentor-sort-legacy" aria-hidden="true">
          Sorted by <strong>Recommended</strong>⌄
        </span>
      </div>
      {searchError ? (
        <div className="empty-state" role="alert">
          <span>!</span>
          <h2>Unable to load mentors</h2>
          <p>{searchError}</p>
          <button
            className="button outline"
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try again
          </button>
        </div>
      ) : displayedMentors.length > 0 ? (
        <div className="mentor-grid">
          {displayedMentors.map((mentor) => (
            <MentorCard
              key={mentor.id}
              mentor={mentor}
              onConnect={onMentorSelect}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span>⌕</span>
          <h2>No mentors found</h2>
          <p>
            {query || specialty !== "All specialties" || availableOnly || minExperience || maxPrice || minRating || dayOfWeek || availableFrom || availableTo
              ? "Try a different search or clear your filters."
              : "No mentors are registered on the platform yet."}
          </p>
          {(query || specialty !== "All specialties" || availableOnly || minExperience || maxPrice || minRating || dayOfWeek || availableFrom || availableTo) && (
            <button
              className="button outline"
              type="button"
              onClick={() => {
                setQuery("");
                setSpecialty("All specialties");
                setAvailableOnly(false);
                setMinExperience("");
                setMaxPrice("");
                setMinRating("");
                setDraftMinExperience("");
                setDraftMaxPrice("");
                setDraftMinRating("");
                setDayOfWeek("");
                setAvailableFrom("");
                setAvailableTo("");
                setDraftAvailableFrom("");
                setDraftAvailableTo("");
                setSortBy("recommended");
                setIsFilterPanelOpen(false);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
};
