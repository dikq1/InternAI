/**
 * Fictional demo students. Names and data are synthetic and do not
 * describe real people.
 */
import type { StudentProfile } from "../types";

const base = { email: "", resumeFileName: null, onboardingCompleted: true, isSynthetic: true, updatedAt: "2026-11-01T09:00:00.000Z" } as const;

export const DEMO_STUDENTS: StudentProfile[] = [
  {
    ...base,
    id: "demo-aidana",
    fullName: "Айдана Серікқызы",
    university: "Astana IT University",
    degree: "bachelor",
    major: "Computer Science",
    studyYear: 3,
    graduationYear: 2028,
    city: "Астана",
    technicalSkills: ["Python", "SQL", "Git", "Pandas"],
    softSkills: ["Teamwork", "Communication"],
    languages: [
      { language: "Kazakh", level: "native" },
      { language: "Russian", level: "native" },
      { language: "English", level: "B2" },
    ],
    careerInterests: ["Backend-разработка", "Аналитика данных"],
    preferredCategories: ["backend", "data"],
    preferredFormats: ["onsite", "hybrid"],
    weeklyStudyHours: 8,
    experienceLevel: "projects",
  },
  {
    ...base,
    id: "demo-arman",
    fullName: "Арман Жумабеков",
    university: "Kazakh-British Technical University (KBTU)",
    degree: "bachelor",
    major: "Software Engineering",
    studyYear: 2,
    graduationYear: 2029,
    city: "Алматы",
    technicalSkills: ["JavaScript", "TypeScript", "React", "HTML", "CSS", "Figma", "Git"],
    softSkills: ["Problem Solving", "Time Management"],
    languages: [
      { language: "Russian", level: "native" },
      { language: "Kazakh", level: "B2" },
      { language: "English", level: "B1" },
    ],
    careerInterests: ["Frontend", "UI/UX"],
    preferredCategories: ["frontend", "design"],
    preferredFormats: ["remote", "hybrid"],
    weeklyStudyHours: 10,
    experienceLevel: "projects",
  },
  {
    ...base,
    id: "demo-dana",
    fullName: "Дана Ким",
    university: "Narxoz University",
    degree: "bachelor",
    major: "Finance",
    studyYear: 4,
    graduationYear: 2027,
    city: "Шымкент",
    technicalSkills: ["Excel", "SQL", "Power BI", "Financial Analysis"],
    softSkills: ["Presentation", "Communication"],
    languages: [
      { language: "Russian", level: "native" },
      { language: "English", level: "C1" },
    ],
    careerInterests: ["Финансы", "Бизнес-анализ"],
    preferredCategories: ["finance", "business_analysis", "data"],
    preferredFormats: ["hybrid", "remote", "onsite"],
    weeklyStudyHours: 6,
    experienceLevel: "some",
  },
];

/** A synthetic resume used to demo the analyzer without uploading a real CV. */
export const DEMO_RESUME_TEXT = `Айдана Серікқызы
Студентка 3 курса, Computer Science

Образование
Astana IT University — Computer Science, бакалавриат, 2024–2028

Навыки
Python, SQL, Pandas, Git, базовый Linux

Проекты
Телеграм-бот для расписания группы на Python (aiogram), 120 пользователей
Анализ открытых данных о ценах на жильё в Pandas с визуализацией

Языки
Казахский — родной, Русский — родной, English — B2

Достижения
Финалист университетского хакатона 2025`;
