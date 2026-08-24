/** @type {import('next').NextConfig} */
const isGithubPages = process.env.GITHUB_ACTIONS === "true";

const nextConfig = {
  output: "export",
  basePath: isGithubPages ? "/TriageGuard-AI" : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
