import library from "@mc/config/eslint/library";

const config = [{ ignores: ["migrations/snapshots/**"] }, ...library];

export default config;
