import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        clinical: {
          ink: "#17202a",
          muted: "#617085",
          line: "#dbe4ea",
          soft: "#f5f8fb",
          blue: "#0f75bc",
          teal: "#0e9f9a",
          red: "#d92d20",
          amber: "#d97706",
          green: "#16803c"
        }
      },
      boxShadow: {
        command: "0 20px 60px rgba(15, 36, 59, 0.08)",
        lift: "0 12px 32px rgba(15, 36, 59, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
