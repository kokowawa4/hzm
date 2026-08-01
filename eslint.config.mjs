import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  /*
   * The CMS boundary, enforced.
   *
   * `lib/motion` holds every duration, easing, stagger and depth in the site.
   * If it could read `lib/content`, an editor would be one field away from
   * changing how the site moves. It cannot import it — and the content schema
   * carries no numeric fields, so there is nothing to hand over even manually.
   * Two independent locks, because a convention is not a boundary.
   */
  {
    files: ["lib/motion/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/content", "@/lib/content/*", "../content", "../content/*"],
              message:
                "Motion tokens must never depend on CMS content. Animation timing is hard-coded by design.",
            },
          ],
        },
      ],
    },
  },

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
