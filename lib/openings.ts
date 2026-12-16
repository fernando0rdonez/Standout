import "server-only";
import data from "@/data/jobs.json";

export type Job = {
  id: string;
  title: string;
  seniority: string;
  countries: string[];
  skillsRequired: string[];
  skillsNiceToHave: string[];
  acceptingApplications: boolean;
  /** The full posting, in markdown. */
  description: string;
};

export type JobSummary = Omit<Job, "description">;

const jobs: Job[] = data;
const openJobs = jobs.filter((job) => job.acceptingApplications);

export function listOpenings(): JobSummary[] {
  return openJobs.map((job) => ({
    id: job.id,
    title: job.title,
    seniority: job.seniority,
    countries: job.countries,
    skillsRequired: job.skillsRequired,
    skillsNiceToHave: job.skillsNiceToHave,
    acceptingApplications: job.acceptingApplications,
  }));
}

export function getOpening(id: string): Job | null {
  return openJobs.find((job) => job.id === id) ?? null;
}
